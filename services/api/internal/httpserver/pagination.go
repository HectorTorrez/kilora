package httpserver

import (
	"net/http"
	"strings"
	"time"
	"unicode"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
	"golang.org/x/sync/errgroup"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/values"
)

func (s *server) listOrdersPage(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	limit, offset, err := pageWindow(r)
	if err != nil {
		return err
	}
	statuses, ok := queryValues(r, "status", func(v string) bool { return sqlc.WorkOrderStatus(v).Valid() })
	if !ok {
		return badRequest("Estado inválido")
	}
	var branch *uuid.UUID
	if value := r.URL.Query().Get("branch_id"); value != "" {
		parsed, err := uuid.Parse(value)
		if err != nil {
			return badRequest("Sucursal inválida")
		}
		branch = &parsed
	}
	from, to, err := dateRangeBounds(r)
	if err != nil {
		return err
	}
	search := searchPattern(r.URL.Query().Get("q"))
	q := sqlc.New(s.db)
	var counts []sqlc.CountWorkOrdersByStatusRow
	var rows []sqlc.ListWorkOrdersPageRow
	g, gctx := errgroup.WithContext(r.Context())
	g.Go(func() error {
		var err error
		counts, err = q.CountWorkOrdersByStatus(gctx, sqlc.CountWorkOrdersByStatusParams{WorkshopID: wc.workshopID, BranchIds: wc.branchIDs, BranchID: branch, Search: search, DateFrom: from, DateTo: to})
		return err
	})
	g.Go(func() error {
		var err error
		rows, err = q.ListWorkOrdersPage(gctx, sqlc.ListWorkOrdersPageParams{WorkshopID: wc.workshopID, BranchIds: wc.branchIDs, BranchID: branch, Search: search, Statuses: statuses, DateFrom: from, DateTo: to, RowLimit: limit, RowOffset: offset})
		return err
	})
	if err := g.Wait(); err != nil {
		return err
	}
	totals := map[string]int64{"": 0}
	for _, count := range counts {
		totals[string(count.Status)] = count.Total
		totals[""] += count.Total
	}
	items := make([]map[string]any, 0, len(rows))
	for _, row := range rows {
		items = append(items, map[string]any{"id": row.ID, "branch_id": row.BranchID, "vehicle_id": row.VehicleID, "number": row.Number, "status": row.Status, "reason": row.Reason, "plate": row.Plate, "make": row.Make, "model": row.Model, "received_at": row.ReceivedAt.Time})
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "total": selectedTotal(totals, statuses), "counts": totals})
	return nil
}

func (s *server) listVehiclesPage(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	limit, offset, err := pageWindow(r)
	if err != nil {
		return err
	}
	statuses, ok := queryValues(r, "status", func(v string) bool {
		return v == string(sqlc.VehicleStatusProvisional) || v == string(sqlc.VehicleStatusVinculado)
	})
	if !ok {
		return badRequest("Estado inválido")
	}
	normalized := strings.Map(func(r rune) rune {
		if r == '-' || unicode.IsSpace(r) {
			return -1
		}
		return r
	}, strings.TrimSpace(r.URL.Query().Get("q")))
	from, to, err := dateRangeBounds(r)
	if err != nil {
		return err
	}
	search := searchPattern(normalized)
	q := sqlc.New(s.db)
	var counts []sqlc.CountVehiclesByStatusRow
	var rows []sqlc.ListVehiclesPageRow
	g, gctx := errgroup.WithContext(r.Context())
	g.Go(func() error {
		var err error
		counts, err = q.CountVehiclesByStatus(gctx, sqlc.CountVehiclesByStatusParams{WorkshopID: wc.workshopID, Search: search, DateFrom: from, DateTo: to})
		return err
	})
	g.Go(func() error {
		var err error
		rows, err = q.ListVehiclesPage(gctx, sqlc.ListVehiclesPageParams{WorkshopID: wc.workshopID, Search: search, Statuses: statuses, DateFrom: from, DateTo: to, RowLimit: limit, RowOffset: offset})
		return err
	})
	if err := g.Wait(); err != nil {
		return err
	}
	totals := map[string]int64{"": 0}
	for _, count := range counts {
		totals[string(count.Status)] = count.Total
		totals[""] += count.Total
	}
	latest := make(map[uuid.UUID]*int32, len(rows))
	if len(rows) > 0 {
		ids := make([]uuid.UUID, 0, len(rows))
		for _, row := range rows {
			ids = append(ids, row.Vehicle.ID)
		}
		readings, err := q.ListLatestOdometerForVehicles(r.Context(), sqlc.ListLatestOdometerForVehiclesParams{WorkshopID: wc.workshopID, VehicleIds: ids})
		if err != nil {
			return err
		}
		for i := range readings {
			latest[readings[i].VehicleID] = &readings[i].Km
		}
	}
	items := make([]map[string]any, 0, len(rows))
	for _, row := range rows {
		items = append(items, vehicleDTO(row.Vehicle, latest[row.Vehicle.ID], refFromColumns(row.CustomerID, row.CustomerName, row.CustomerPhone)))
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "total": selectedTotal(totals, statuses), "counts": totals})
	return nil
}

func (s *server) listAuditPage(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	if err := wc.requireAdmin(); err != nil {
		return err
	}
	limit, offset, err := pageWindow(r)
	if err != nil {
		return err
	}
	q := sqlc.New(s.db)
	var total int64
	var rows []sqlc.ListAuditEventsPageRow
	g, gctx := errgroup.WithContext(r.Context())
	g.Go(func() error {
		var err error
		total, err = q.CountAuditEvents(gctx, &wc.workshopID)
		return err
	})
	g.Go(func() error {
		var err error
		rows, err = q.ListAuditEventsPage(gctx, sqlc.ListAuditEventsPageParams{WorkshopID: &wc.workshopID, RowLimit: limit, RowOffset: offset})
		return err
	})
	if err := g.Wait(); err != nil {
		return err
	}
	items := make([]map[string]any, 0, len(rows))
	for _, a := range rows {
		items = append(items, map[string]any{"id": a.ID, "entity": a.Entity, "entity_id": a.EntityID, "action": a.Action, "actor_name": a.ActorName, "created_at": a.CreatedAt.Time})
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "total": total})
	return nil
}

// queryValues lee un filtro que admite varios valores: ?status=a&status=b o
// ?status=a,b. Devuelve los valores sin repetir; vacío significa "todos".
func queryValues(r *http.Request, key string, valid func(string) bool) ([]string, bool) {
	out := []string{}
	seen := map[string]bool{}
	for _, raw := range r.URL.Query()[key] {
		for _, v := range strings.Split(raw, ",") {
			v = strings.TrimSpace(v)
			if v == "" || seen[v] {
				continue
			}
			if !valid(v) {
				return nil, false
			}
			seen[v] = true
			out = append(out, v)
		}
	}
	return out, true
}

// selectedTotal suma los conteos por estado de los valores elegidos; sin
// filtro, devuelve el total general (clave "").
func selectedTotal(totals map[string]int64, selected []string) int64 {
	if len(selected) == 0 {
		return totals[""]
	}
	var sum int64
	for _, v := range selected {
		sum += totals[v]
	}
	return sum
}

func dateRange(r *http.Request) (from, to pgtype.Date, err error) {
	parse := func(key string) (pgtype.Date, error) {
		raw := strings.TrimSpace(r.URL.Query().Get(key))
		if raw == "" {
			return pgtype.Date{}, nil
		}
		t, err := time.Parse(time.DateOnly, raw)
		if err != nil {
			return pgtype.Date{}, badRequest("Fecha inválida: usá el formato AAAA-MM-DD")
		}
		return pgtype.Date{Time: t, Valid: true}, nil
	}
	if from, err = parse("from"); err != nil {
		return
	}
	if to, err = parse("to"); err != nil {
		return
	}
	if from.Valid && to.Valid && from.Time.After(to.Time) {
		err = badRequest("La fecha inicial no puede ser posterior a la final")
	}
	return
}

func dateRangeBounds(r *http.Request) (from, to pgtype.Timestamptz, err error) {
	fromDate, toDate, err := dateRange(r)
	if err != nil {
		return
	}
	if fromDate.Valid {
		t := fromDate.Time
		from = pgtype.Timestamptz{Time: time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, values.Location), Valid: true}
	}
	if toDate.Valid {
		t := toDate.Time
		to = pgtype.Timestamptz{Time: time.Date(t.Year(), t.Month(), t.Day()+1, 0, 0, 0, 0, values.Location), Valid: true}
	}
	return
}
