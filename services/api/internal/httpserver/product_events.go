package httpserver

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/google/uuid"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
)

const (
	eventServiceDialogOpened    = "service_dialog.opened"
	eventServiceDialogAbandoned = "service_dialog.abandoned"
	eventReceiptScan            = "receipt_scan"
	productEventRateLimit       = 120
)

var serviceDialogEntries = map[string]bool{
	"header":        true,
	"empty_state":   true,
	"history":       true,
	"maintenance":   true,
	"last_services": true,
	"shortcut":      true,
	"home_screen":   true,
}

func (s *server) recordProductEvent(ctx context.Context, name string, vehicleID *uuid.UUID, properties map[string]any) {
	user := currentUser(ctx)
	if user == nil || auth.IsDemoEmail(user.Email) {
		return
	}
	encoded, err := json.Marshal(properties)
	if err != nil {
		s.logger.Error("evento de producto", "name", name, "error", err)
		return
	}
	err = sqlc.New(s.db).CreateProductEvent(ctx, sqlc.CreateProductEventParams{UserID: user.ID, VehicleID: vehicleID, Name: name, Properties: encoded})
	if err != nil {
		s.logger.Error("evento de producto", "name", name, "error", err)
	}
}

func (s *server) createProductEvent(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		Name       string    `json:"name"`
		VehicleID  uuid.UUID `json:"vehicle_id"`
		Entry      string    `json:"entry"`
		HasReceipt bool      `json:"has_receipt"`
		HasSummary bool      `json:"has_summary"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	var properties map[string]any
	switch in.Name {
	case eventServiceDialogOpened:
		if !serviceDialogEntries[in.Entry] {
			return badRequest("Origen de evento inválido")
		}
		properties = map[string]any{"entry": in.Entry}
	case eventServiceDialogAbandoned:
		properties = map[string]any{"has_receipt": in.HasReceipt, "has_summary": in.HasSummary}
	default:
		return badRequest("Evento desconocido")
	}
	ctx := r.Context()
	user := currentUser(ctx)
	if !s.limiter.allow("events:"+user.ID.String(), productEventRateLimit) {
		return errTooManyRequests
	}
	v, err := sqlc.New(s.db).GetVehicleForOwner(ctx, sqlc.GetVehicleForOwnerParams{ID: in.VehicleID, OwnerUserID: &user.ID})
	if err != nil {
		return notFoundIfMissing(err, vehicleNotFound)
	}
	s.recordProductEvent(ctx, in.Name, &v.ID, properties)
	w.WriteHeader(http.StatusNoContent)
	return nil
}
