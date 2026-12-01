package main

import (
	"bytes"
	"context"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func TestReportMeasuresOwnerActivationAndReturn(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL no definida")
	}
	ctx := context.Background()
	conn, err := pgx.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close(ctx)
	tx, err := conn.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback(ctx)
	exec := func(sql string, args ...any) {
		t.Helper()
		if _, err := tx.Exec(ctx, sql, args...); err != nil {
			t.Fatal(err)
		}
	}
	until := time.Date(2090, 6, 1, 0, 0, 0, 0, time.UTC)
	at := func(days float64) time.Time { return until.Add(time.Duration(days * 24 * float64(time.Hour))) }
	user := func(email string, created time.Time, verified bool) uuid.UUID {
		t.Helper()
		id := uuid.New()
		var verifiedAt *time.Time
		if verified {
			verifiedAt = &created
		}
		exec(`INSERT INTO app_user (id, email, password_hash, full_name, email_verified_at, created_at) VALUES ($1, $2, 'x', 'Prueba', $3, $4)`, id, email, verifiedAt, created)
		return id
	}
	audit := func(actor uuid.UUID, action string, when time.Time) {
		t.Helper()
		exec(`INSERT INTO audit_event (actor_user_id, entity, entity_id, action, created_at) VALUES ($1, 'x', $2, $3, $4)`, actor, uuid.New(), action, when)
	}
	event := func(actor uuid.UUID, name, properties string, when time.Time) {
		t.Helper()
		exec(`INSERT INTO product_event (user_id, name, properties, created_at) VALUES ($1, $2, $3::jsonb, $4)`, actor, name, properties, when)
	}
	suffix := uuid.NewString()

	returning := user("returning-"+suffix+"@example.com", at(-80), true)
	audit(returning, "vehicle.create", at(-80))
	event(returning, "service_dialog.opened", `{"entry":"empty_state"}`, at(-80))
	audit(returning, "history.manual", at(-80+0.5))
	audit(returning, "history.manual", at(-80+0.6))
	audit(returning, "history.manual", at(-40))

	backfillOnly := user("backfill-"+suffix+"@example.com", at(-70), true)
	audit(backfillOnly, "vehicle.create", at(-70))
	event(backfillOnly, "service_dialog.opened", `{"entry":"header"}`, at(-68))
	event(backfillOnly, "service_dialog.abandoned", `{"has_receipt":true,"has_summary":false}`, at(-68))
	event(backfillOnly, "receipt_scan", `{"ok":false,"file":false}`, at(-68))
	event(backfillOnly, "receipt_scan", `{"ok":true,"file":false}`, at(-67))
	audit(backfillOnly, "history.manual", at(-67))
	audit(backfillOnly, "history.manual", at(-66))

	recent := user("recent-"+suffix+"@example.com", at(-10), false)
	audit(recent, "vehicle.create", at(-10))
	event(recent, "service_dialog.opened", `{"entry":"header"}`, at(-9.6))
	audit(recent, "history.manual", at(-9.5))

	user("idle-"+suffix+"@example.com", at(-5), true)
	demo := user("demo-"+suffix+"@demo.kilora.app", at(-5), true)
	audit(demo, "history.manual", at(-5))
	user("old-"+suffix+"@example.com", at(-200), true)

	r, err := load(ctx, tx, until, 90, 30, 7)
	if err != nil {
		t.Fatal(err)
	}
	a := r.Activation
	if a.Registered != 4 || a.Verified != 3 || a.WithVehicle != 3 || a.FirstService != 3 || a.FirstServiceInDay != 2 || a.WithoutAbandoning != 2 {
		t.Fatalf("activation: %+v", a)
	}
	if r.Retention.Eligible != 2 || r.Retention.Returned != 1 {
		t.Fatalf("retention: %+v", r.Retention)
	}
	f := r.Form
	if f.Opened != 3 || f.Abandoned != 1 || f.Saved != 6 || f.Scans != 2 || f.ScansOK != 1 {
		t.Fatalf("form: %+v", f)
	}
	if len(f.OpenedEntry) != 2 || f.OpenedEntry[0] != (entryCount{"header", 2}) {
		t.Fatalf("entries: %+v", f.OpenedEntry)
	}
	var out bytes.Buffer
	write(&out, r)
	if !strings.Contains(out.String(), row("Guardaron su primer servicio", 3, "75%")) {
		t.Fatal(out.String())
	}
}
