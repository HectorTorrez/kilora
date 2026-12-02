package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"log"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"kilora/api/internal/config"
	"kilora/api/internal/database"
)

type querier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

type activation struct {
	Registered        int
	Verified          int
	WithVehicle       int
	FirstService      int
	FirstServiceInDay int
	WithoutAbandoning int
	MedianHours       *float64
}

type retention struct {
	Eligible int
	Returned int
}

type entryCount struct {
	Entry string
	Count int
}

type serviceForm struct {
	Opened      int
	Abandoned   int
	Saved       int
	Scans       int
	ScansOK     int
	OpenedEntry []entryCount
}

type report struct {
	Since      time.Time
	Until      time.Time
	ReturnDays int
	ReturnGap  int
	Activation activation
	Retention  retention
	Form       serviceForm
}

const ownerCohort = `
WITH cohort AS (
  SELECT u.id, u.created_at, u.email_verified_at
  FROM app_user u
  WHERE u.created_at >= $1 AND u.created_at < $2
    AND lower(u.email::text) NOT LIKE '%@demo.kilora.app'
    AND NOT EXISTS (SELECT 1 FROM membership m WHERE m.user_id = u.id)
),
saves AS (
  SELECT a.actor_user_id AS user_id, a.created_at
  FROM audit_event a JOIN cohort c ON c.id = a.actor_user_id
  WHERE a.action = 'history.manual'
),
first_save AS (
  SELECT user_id, min(created_at) AS at FROM saves GROUP BY user_id
)`

func load(ctx context.Context, db querier, until time.Time, days, returnDays, returnGap int) (report, error) {
	out := report{Since: until.AddDate(0, 0, -days), Until: until, ReturnDays: returnDays, ReturnGap: returnGap}
	a := &out.Activation
	err := db.QueryRow(ctx, ownerCohort+`
SELECT
  count(*),
  count(*) FILTER (WHERE c.email_verified_at IS NOT NULL),
  count(*) FILTER (WHERE EXISTS (
    SELECT 1 FROM audit_event a WHERE a.actor_user_id = c.id AND a.action IN ('vehicle.create', 'invitation.accept')
  )),
  count(f.user_id),
  count(f.user_id) FILTER (WHERE f.at < c.created_at + interval '1 day'),
  count(f.user_id) FILTER (WHERE NOT EXISTS (
    SELECT 1 FROM product_event e WHERE e.user_id = c.id AND e.name = 'service_dialog.abandoned' AND e.created_at < f.at
  )),
  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM f.at - c.created_at) / 3600)
FROM cohort c LEFT JOIN first_save f ON f.user_id = c.id`, out.Since, until).Scan(
		&a.Registered, &a.Verified, &a.WithVehicle, &a.FirstService, &a.FirstServiceInDay, &a.WithoutAbandoning, &a.MedianHours)
	if err != nil {
		return out, err
	}
	err = db.QueryRow(ctx, ownerCohort+`
SELECT
  count(*),
  count(*) FILTER (WHERE EXISTS (
    SELECT 1 FROM saves s WHERE s.user_id = f.user_id AND s.created_at >= f.at + make_interval(days => $4)
  ))
FROM first_save f
WHERE f.at <= $2 - make_interval(days => $3)`, out.Since, until, returnDays, returnGap).Scan(&out.Retention.Eligible, &out.Retention.Returned)
	if err != nil {
		return out, err
	}
	f := &out.Form
	err = db.QueryRow(ctx, `
SELECT
  count(*) FILTER (WHERE name = 'service_dialog.opened'),
  count(*) FILTER (WHERE name = 'service_dialog.abandoned'),
  count(*) FILTER (WHERE name = 'receipt_scan'),
  count(*) FILTER (WHERE name = 'receipt_scan' AND (properties->>'ok')::boolean)
FROM product_event
WHERE created_at >= $1 AND created_at < $2`, out.Since, until).Scan(&f.Opened, &f.Abandoned, &f.Scans, &f.ScansOK)
	if err != nil {
		return out, err
	}
	err = db.QueryRow(ctx, `
SELECT count(*)
FROM audit_event a JOIN app_user u ON u.id = a.actor_user_id
WHERE a.action = 'history.manual' AND a.created_at >= $1 AND a.created_at < $2
  AND lower(u.email::text) NOT LIKE '%@demo.kilora.app'`, out.Since, until).Scan(&f.Saved)
	if err != nil {
		return out, err
	}
	rows, err := db.Query(ctx, `
SELECT properties->>'entry', count(*)
FROM product_event
WHERE name = 'service_dialog.opened' AND created_at >= $1 AND created_at < $2
GROUP BY 1
ORDER BY 2 DESC, 1`, out.Since, until)
	if err != nil {
		return out, err
	}
	f.OpenedEntry, err = pgx.CollectRows(rows, pgx.RowToStructByPos[entryCount])
	return out, err
}

func percent(part, total int) string {
	if total == 0 {
		return "—"
	}
	return fmt.Sprintf("%.0f%%", float64(part)*100/float64(total))
}

func row(label string, value int, detail string) string {
	return strings.TrimRight(fmt.Sprintf("  %-40s %5d  %s", label, value, detail), " ") + "\n"
}

func write(w io.Writer, r report) {
	a, ret, f := r.Activation, r.Retention, r.Form
	fmt.Fprintf(w, "Kilora · propietarios registrados del %s al %s (sin cuentas demo ni personal de talleres)\n\n", r.Since.Format("2006-01-02"), r.Until.Format("2006-01-02"))
	fmt.Fprintln(w, "Activación")
	fmt.Fprint(w, row("Registrados", a.Registered, ""))
	fmt.Fprint(w, row("Correo verificado", a.Verified, percent(a.Verified, a.Registered)))
	fmt.Fprint(w, row("Agregaron un vehículo", a.WithVehicle, percent(a.WithVehicle, a.Registered)))
	fmt.Fprint(w, row("Guardaron su primer servicio", a.FirstService, percent(a.FirstService, a.Registered)))
	fmt.Fprint(w, row("  en las primeras 24 h", a.FirstServiceInDay, percent(a.FirstServiceInDay, a.FirstService)))
	fmt.Fprint(w, row("  sin cerrar antes el formulario", a.WithoutAbandoning, percent(a.WithoutAbandoning, a.FirstService)))
	if a.MedianHours != nil {
		fmt.Fprintf(w, "  %-40s %5.1f h\n", "Mediana registro → primer servicio", *a.MedianHours)
	}
	fmt.Fprintln(w)
	fmt.Fprintf(w, "Regreso (primer servicio hace %d días o más)\n", r.ReturnDays)
	fmt.Fprint(w, row("Propietarios evaluables", ret.Eligible, ""))
	fmt.Fprint(w, row(fmt.Sprintf("Guardaron otro servicio %d+ días después", r.ReturnGap), ret.Returned, percent(ret.Returned, ret.Eligible)))
	fmt.Fprintln(w)
	fmt.Fprintln(w, "Formulario de servicio en el periodo")
	fmt.Fprint(w, row("Aperturas", f.Opened, ""))
	for _, e := range f.OpenedEntry {
		fmt.Fprint(w, row("  "+e.Entry, e.Count, percent(e.Count, f.Opened)))
	}
	fmt.Fprint(w, row("Cerrados sin guardar", f.Abandoned, percent(f.Abandoned, f.Opened)))
	fmt.Fprint(w, row("Servicios guardados", f.Saved, ""))
	fmt.Fprint(w, row("Recibos leídos con IA", f.Scans, percent(f.ScansOK, f.Scans)+" con éxito"))
}

func main() {
	days := flag.Int("days", 90, "días hacia atrás para la cohorte y los eventos")
	returnDays := flag.Int("return-days", 30, "antigüedad mínima del primer servicio para medir el regreso")
	returnGap := flag.Int("return-gap", 7, "días tras el primer servicio para contar un servicio nuevo y no una carga inicial")
	if len(os.Args) > 1 && os.Args[1] == "--" {
		os.Args = append(os.Args[:1], os.Args[2:]...)
	}
	flag.Parse()
	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}
	ctx := context.Background()
	db, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	r, err := load(ctx, db, time.Now(), *days, *returnDays, *returnGap)
	if err != nil {
		log.Fatal(err)
	}
	write(os.Stdout, r)
}
