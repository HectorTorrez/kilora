package httpserver

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"sort"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"golang.org/x/sync/errgroup"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/history"
	"kilora/api/internal/maintenance"
	"kilora/api/internal/values"
)

type ownerMaintenanceItem struct {
	Category       string  `json:"category"`
	Label          string  `json:"label"`
	IntervalKm     int32   `json:"interval_km"`
	IntervalMonths int     `json:"interval_months"`
	CustomInterval bool    `json:"custom_interval"`
	Status         string  `json:"status"`
	LastOn         *string `json:"last_performed_on"`
	LastSummary    *string `json:"last_summary"`
	LastKm         *int32  `json:"last_odometer_km"`
	DueDate        *string `json:"due_date"`
	DueKm          *int32  `json:"due_km"`
}

type ownerMaintenancePlan struct {
	Items          []ownerMaintenanceItem `json:"items"`
	EmailReminders bool                   `json:"email_reminders"`
	CurrentKm      *int32                 `json:"current_odometer_km"`
	LastOdometerAt *time.Time             `json:"last_odometer_at"`
	OdometerStale  bool                   `json:"odometer_stale"`
}

func buildOwnerMaintenancePlan(prefs sqlc.GetOwnerMaintenanceRow, rows []sqlc.HistoryRecord, corrections []sqlc.Correction, latest *sqlc.OdometerReading, now time.Time) (ownerMaintenancePlan, error) {
	out := ownerMaintenancePlan{Items: []ownerMaintenanceItem{}, OdometerStale: true, EmailReminders: prefs.EmailReminders}
	overrides := map[string]maintenance.Interval{}
	if err := json.Unmarshal(prefs.Intervals, &overrides); err != nil {
		return out, err
	}
	records, err := projectHistoryLite(history.Viewer{IsOwner: true}, rows, corrections)
	if err != nil {
		return out, err
	}
	if latest != nil {
		out.CurrentKm = &latest.Km
		out.LastOdometerAt = &latest.ReadAt.Time
		out.OdometerStale = !out.LastOdometerAt.After(now.AddDate(0, 0, -30))
	}
	out.Items = maintenanceItems(records, out.CurrentKm, now, overrides)
	return out, nil
}

func loadOwnerMaintenance(ctx context.Context, q *sqlc.Queries, vehicle, user uuid.UUID, now time.Time) (ownerMaintenancePlan, error) {
	prefs, err := q.GetOwnerMaintenance(ctx, sqlc.GetOwnerMaintenanceParams{VehicleID: vehicle, OwnerUserID: &user})
	if err != nil {
		return ownerMaintenancePlan{}, err
	}
	rows, err := q.ListHistoryForOwner(ctx, sqlc.ListHistoryForOwnerParams{VehicleID: vehicle, OwnerUserID: &user})
	if err != nil {
		return ownerMaintenancePlan{}, err
	}
	corrections, err := q.ListCorrectionsForOwner(ctx, sqlc.ListCorrectionsForOwnerParams{VehicleID: vehicle, OwnerUserID: &user})
	if err != nil {
		return ownerMaintenancePlan{}, err
	}
	var latest *sqlc.OdometerReading
	reading, err := q.GetLatestOdometerReadingForOwner(ctx, sqlc.GetLatestOdometerReadingForOwnerParams{VehicleID: vehicle, OwnerUserID: &user})
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return ownerMaintenancePlan{}, err
	}
	if err == nil {
		latest = &reading
	}
	return buildOwnerMaintenancePlan(prefs, rows, corrections, latest, now)
}

func (s *server) getOwnerMaintenance(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()
	q := sqlc.New(s.db)
	user := currentUser(ctx).ID
	v, err := ownedVehicle(ctx, q, r, user)
	if err != nil {
		return err
	}
	var prefs sqlc.GetOwnerMaintenanceRow
	var rows []sqlc.HistoryRecord
	var corrections []sqlc.Correction
	var latest *sqlc.OdometerReading

	g, gctx := errgroup.WithContext(ctx)
	g.Go(func() error {
		var err error
		prefs, err = q.GetOwnerMaintenance(gctx, sqlc.GetOwnerMaintenanceParams{VehicleID: v.ID, OwnerUserID: &user})
		return err
	})
	g.Go(func() error {
		var err error
		rows, err = q.ListHistoryForOwner(gctx, sqlc.ListHistoryForOwnerParams{VehicleID: v.ID, OwnerUserID: &user})
		return err
	})
	g.Go(func() error {
		var err error
		corrections, err = q.ListCorrectionsForOwner(gctx, sqlc.ListCorrectionsForOwnerParams{VehicleID: v.ID, OwnerUserID: &user})
		return err
	})
	g.Go(func() error {
		reading, err := q.GetLatestOdometerReadingForOwner(gctx, sqlc.GetLatestOdometerReadingForOwnerParams{VehicleID: v.ID, OwnerUserID: &user})
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return nil
			}
			return err
		}
		latest = &reading
		return nil
	})
	if err := g.Wait(); err != nil {
		return err
	}
	out, err := buildOwnerMaintenancePlan(prefs, rows, corrections, latest, time.Now())
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, out)
	return nil
}

func (s *server) setOwnerMaintenanceEmail(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		Enabled *bool `json:"email_reminders"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	if in.Enabled == nil {
		return badRequest("Indicá si querés recibir recordatorios")
	}
	if *in.Enabled && auth.IsDemoEmail(currentUser(r.Context()).Email) {
		return forbidden("Las cuentas demo no pueden recibir correos")
	}
	user := currentUser(r.Context()).ID
	err := s.mutate(r.Context(), func(q *sqlc.Queries) (auditEvent, error) {
		v, err := ownedVehicle(r.Context(), q, r, user)
		if err != nil {
			return auditEvent{}, err
		}
		err = q.SetOwnerMaintenanceEmail(r.Context(), sqlc.SetOwnerMaintenanceEmailParams{VehicleID: v.ID, EmailReminders: *in.Enabled})
		return ownerEvent(user, "vehicle", v.ID, "maintenance.email_updated"), err
	})
	if err != nil {
		return err
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *server) setOwnerMaintenanceInterval(w http.ResponseWriter, r *http.Request) error {
	category := chi.URLParam(r, "category")
	_, valid := maintenance.Intervals[category]
	if !valid {
		return badRequest("Categoría de mantenimiento inválida")
	}
	reset := r.Method == http.MethodDelete
	var iv maintenance.Interval
	if !reset {
		if err := decode(r, &iv); err != nil {
			return err
		}
		if !maintenance.ValidInterval(category, iv) {
			return badRequest("Usá un intervalo de 1 a 1,000,000 km o de 1 a 120 meses")
		}
	}
	data, err := json.Marshal(iv)
	if err != nil {
		return err
	}
	user := currentUser(r.Context()).ID
	err = s.mutate(r.Context(), func(q *sqlc.Queries) (auditEvent, error) {
		v, err := ownedVehicle(r.Context(), q, r, user)
		if err != nil {
			return auditEvent{}, err
		}
		if reset {
			err = q.ResetOwnerMaintenanceInterval(r.Context(), sqlc.ResetOwnerMaintenanceIntervalParams{VehicleID: v.ID, Category: category})
		} else {
			err = q.SetOwnerMaintenanceInterval(r.Context(), sqlc.SetOwnerMaintenanceIntervalParams{VehicleID: v.ID, Category: category, Interval: data})
		}
		return ownerEvent(user, "vehicle", v.ID, "maintenance.interval_updated"), err
	})
	if err != nil {
		return err
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func maintenanceItems(records []history.Projected, currentKm *int32, now time.Time, overrides map[string]maintenance.Interval) []ownerMaintenanceItem {
	items := []ownerMaintenanceItem{}
	makeItem := func(category string) ownerMaintenanceItem {
		iv := maintenance.Intervals[category]
		custom, ok := overrides[category]
		if ok {
			iv = custom
		}
		return ownerMaintenanceItem{Category: category, Label: maintenance.Labels[category], IntervalKm: iv.Km, IntervalMonths: iv.Months, CustomInterval: ok, Status: "sin_historial"}
	}
	seen := map[string]bool{}
	local := now.In(values.Location)
	today := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, time.UTC)
	for _, d := range maintenance.Forecast(records, currentKm, today, overrides) {
		item := makeItem(d.Category)
		seen[d.Category] = true
		item.Status = "programado"
		if d.DueDate.IsZero() && d.DueKm == nil {
			item.Status = "sin_kilometraje"
		}
		if d.Wear >= maintenance.SoonAt {
			item.Status = "proximo"
		}
		if d.Overdue() {
			item.Status = "vencido"
		}
		last := d.LastOn.Format(values.DateLayout)
		item.LastOn, item.LastSummary, item.LastKm, item.DueKm = &last, &d.LastSummary, d.LastKm, d.DueKm
		if !d.DueDate.IsZero() {
			due := d.DueDate.Format(values.DateLayout)
			item.DueDate = &due
		}
		items = append(items, item)
	}
	unknown := []string{}
	for category := range maintenance.Intervals {
		if !seen[category] {
			unknown = append(unknown, category)
		}
	}
	sort.Strings(unknown)
	for _, category := range unknown {
		items = append(items, makeItem(category))
	}
	return items
}
