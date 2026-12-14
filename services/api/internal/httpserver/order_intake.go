package httpserver

import (
	"encoding/base64"
	"errors"
	"mime"
	"net/http"
	"path"
	"slices"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/values"
)

const (
	dashboardReadPath = "/ai/dashboard-read"
	maxIntakeBody     = 22 << 20
	maxIntakePhoto    = 4 << 20
	maxIntakePhotos   = 5
)

var (
	intakeFuelLevels = []string{
		"vacio",
		"cuarto",
		"medio",
		"tres_cuartos",
		"lleno",
	}
	intakeWarningLights = []string{
		"check_engine",
		"oil_pressure",
		"battery",
		"temperature",
		"brake",
		"abs",
		"airbag",
		"tpms",
		"traction",
		"steering",
		"service",
		"low_fuel",
	}
	intakeBelongings = []string{
		"llanta_repuesto",
		"gato",
		"llave_ruedas",
		"triangulos",
		"tarjeta_circulacion",
		"extintor",
		"herramientas",
		"cargador",
	}
	intakePhotoSlots = []string{
		"dashboard",
		"front",
		"rear",
		"left",
		"right",
	}
)

type intakePhotoInput struct {
	Slot     string `json:"slot"`
	Filename string `json:"filename"`
	Data     string `json:"data"`
}

type decodedIntakePhoto struct {
	slot        string
	filename    string
	contentType string
	data        []byte
}

func decodeIntakePhoto(input intakePhotoInput) (decodedIntakePhoto, error) {
	slot := strings.TrimSpace(strings.ToLower(input.Slot))
	if !slices.Contains(intakePhotoSlots, slot) {
		return decodedIntakePhoto{}, badRequest("Posición de foto inválida")
	}
	invalid := badRequest("Usá fotos JPG, PNG o WebP de hasta 4 MB.")
	header, encoded, ok := strings.Cut(input.Data, ",")
	contentType := strings.TrimSuffix(strings.TrimPrefix(header, "data:"), ";base64")
	if !ok || header != "data:"+contentType+";base64" || len(encoded) > base64.StdEncoding.EncodedLen(maxIntakePhoto) {
		return decodedIntakePhoto{}, invalid
	}
	switch contentType {
	case "image/jpeg", "image/png", "image/webp":
	default:
		return decodedIntakePhoto{}, invalid
	}
	raw, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil || len(raw) == 0 || len(raw) > maxIntakePhoto {
		return decodedIntakePhoto{}, invalid
	}
	if http.DetectContentType(raw) != contentType {
		return decodedIntakePhoto{}, invalid
	}
	filename := path.Base(strings.ReplaceAll(strings.TrimSpace(input.Filename), "\\", "/"))
	if filename == "." || filename == "/" || filename == "" || len([]rune(filename)) > 180 || strings.ContainsFunc(filename, unicode.IsControl) {
		return decodedIntakePhoto{}, badRequest("El nombre de la foto no es válido")
	}
	return decodedIntakePhoto{
		slot:        slot,
		filename:    filename,
		contentType: contentType,
		data:        raw,
	}, nil
}

func validateStringSet(valuesIn []string, allowed []string, errMsg string) ([]string, error) {
	out := make([]string, 0, len(valuesIn))
	seen := make(map[string]struct{}, len(valuesIn))
	for _, raw := range valuesIn {
		item := strings.TrimSpace(strings.ToLower(raw))
		if !slices.Contains(allowed, item) {
			return nil, badRequest(errMsg)
		}
		if _, dup := seen[item]; dup {
			continue
		}
		seen[item] = struct{}{}
		out = append(out, item)
	}
	return out, nil
}

func intakePhotoMetaDTO(id uuid.UUID, slot, filename, contentType string, sizeBytes int32, createdAt time.Time) map[string]any {
	return map[string]any{
		"id":           id,
		"slot":         slot,
		"filename":     filename,
		"content_type": contentType,
		"size_bytes":   sizeBytes,
		"created_at":   createdAt,
	}
}

func intakePhotosDTO(rows []sqlc.ListWorkOrderIntakePhotosRow) []map[string]any {
	photos := make([]map[string]any, 0, len(rows))
	for _, p := range rows {
		photos = append(photos, intakePhotoMetaDTO(p.ID, p.Slot, p.Filename, p.ContentType, p.SizeBytes, p.CreatedAt.Time))
	}
	return photos
}

func decodeDashboardImage(image string) (string, bool) {
	for _, contentType := range []string{"image/jpeg", "image/png", "image/webp"} {
		prefix := "data:" + contentType + ";base64,"
		if encoded, ok := strings.CutPrefix(image, prefix); ok {
			if len(encoded) > base64.StdEncoding.EncodedLen(maxIntakePhoto) {
				return "", false
			}
			raw, err := base64.StdEncoding.DecodeString(encoded)
			if err != nil || len(raw) == 0 || len(raw) > maxIntakePhoto {
				return "", false
			}
			if http.DetectContentType(raw) != contentType {
				return "", false
			}
			return image, true
		}
	}
	return "", false
}

func (s *server) readDashboard(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	if err := wc.requireWriter(); err != nil {
		return err
	}
	var in struct {
		Image string `json:"image"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	image, ok := decodeDashboardImage(in.Image)
	if !ok {
		return badRequest("La foto del tablero no es válida. Usá una imagen JPG, PNG o WebP de hasta 4 MB.")
	}
	if err := s.aiAllowed(r); err != nil {
		return err
	}
	reading, err := s.ai.ReadDashboard(r.Context(), image)
	if err != nil {
		s.logger.Error("lectura de tablero", "error", err)
		return httpError{http.StatusBadGateway, "La IA no pudo leer el tablero. Intentá de nuevo o completá los datos a mano."}
	}
	writeJSON(w, http.StatusOK, reading)
	return nil
}

func (s *server) getOrderIntake(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	w.Header().Set("Cache-Control", "no-store")
	o, err := s.findOrder(r.Context(), r, wc)
	if err != nil {
		return err
	}
	q := sqlc.New(s.db)
	intake, err := q.GetWorkOrderIntake(r.Context(), sqlc.GetWorkOrderIntakeParams{
		WorkOrderID: o.ID,
		WorkshopID:  wc.workshopID,
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeJSON(w, http.StatusOK, map[string]any{"intake": nil})
			return nil
		}
		return err
	}
	photos, err := q.ListWorkOrderIntakePhotos(r.Context(), o.ID)
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"intake": map[string]any{
			"work_order_id":    intake.WorkOrderID,
			"odometer_km":      intake.OdometerKm,
			"fuel_level":       intake.FuelLevel,
			"warning_lights":   intake.WarningLights,
			"belongings":       intake.Belongings,
			"exterior_notes":   intake.ExteriorNotes,
			"recorded_by":      intake.RecordedBy,
			"recorded_by_name": intake.RecordedByName,
			"recorded_at":      intake.RecordedAt.Time,
			"photos":           intakePhotosDTO(photos),
		},
	})
	return nil
}

func (s *server) createOrderIntake(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	id, err := pathID(r, "orderID", orderNotFound)
	if err != nil {
		return err
	}
	var in struct {
		OdometerKm    *int32             `json:"odometer_km"`
		FuelLevel     *string            `json:"fuel_level"`
		WarningLights []string           `json:"warning_lights"`
		Belongings    []string           `json:"belongings"`
		ExteriorNotes *string            `json:"exterior_notes"`
		Photos        []intakePhotoInput `json:"photos"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	if in.OdometerKm != nil && (*in.OdometerKm < 0 || *in.OdometerKm >= 2_000_000) {
		return badRequest("El kilometraje no es válido")
	}
	var fuelLevel *string
	if in.FuelLevel != nil {
		f := strings.TrimSpace(strings.ToLower(*in.FuelLevel))
		if f != "" {
			if !slices.Contains(intakeFuelLevels, f) {
				return badRequest("Nivel de combustible inválido")
			}
			fuelLevel = &f
		}
	}
	warningLights, err := validateStringSet(in.WarningLights, intakeWarningLights, "Testigo de tablero inválido")
	if err != nil {
		return err
	}
	belongings, err := validateStringSet(in.Belongings, intakeBelongings, "Pertenencia inválida")
	if err != nil {
		return err
	}
	exteriorNotes := values.OptionalText(in.ExteriorNotes)
	if exteriorNotes != nil && utf8.RuneCountInString(*exteriorNotes) > 1000 {
		return badRequest("Las notas de estado exterior admiten hasta 1000 caracteres")
	}
	if len(in.Photos) > maxIntakePhotos {
		return badRequest("Podés adjuntar hasta 5 fotos de recepción")
	}
	decodedPhotos := make([]decodedIntakePhoto, 0, len(in.Photos))
	seenSlots := make(map[string]struct{}, len(in.Photos))
	for _, p := range in.Photos {
		dp, err := decodeIntakePhoto(p)
		if err != nil {
			return err
		}
		if _, dup := seenSlots[dp.slot]; dup {
			return badRequest("No podés repetir la misma posición de foto")
		}
		seenSlots[dp.slot] = struct{}{}
		decodedPhotos = append(decodedPhotos, dp)
	}
	if in.OdometerKm == nil && fuelLevel == nil && len(warningLights) == 0 && len(belongings) == 0 && exteriorNotes == nil && len(decodedPhotos) == 0 {
		return badRequest("Agregá al menos un dato o foto para registrar el acta de recepción")
	}

	var response map[string]any
	err = s.mutate(r.Context(), func(q *sqlc.Queries) (auditEvent, error) {
		o, err := q.LockWorkOrder(r.Context(), sqlc.LockWorkOrderParams{ID: id, WorkshopID: wc.workshopID})
		if err != nil {
			return auditEvent{}, notFoundIfMissing(err, orderNotFound)
		}
		if !wc.canReadBranch(o.BranchID) {
			return auditEvent{}, notFound(orderNotFound)
		}
		if err := wc.requireBranchWriter(o.BranchID); err != nil {
			return auditEvent{}, err
		}
		if isClosed(o.Status) {
			return auditEvent{}, conflict("La orden ya está cerrada")
		}
		created, err := q.CreateWorkOrderIntake(r.Context(), sqlc.CreateWorkOrderIntakeParams{
			WorkOrderID:   o.ID,
			WorkshopID:    wc.workshopID,
			OdometerKm:    in.OdometerKm,
			FuelLevel:     fuelLevel,
			WarningLights: warningLights,
			Belongings:    belongings,
			ExteriorNotes: exteriorNotes,
			RecordedBy:    wc.userID,
		})
		if err != nil {
			var pgErr *pgconn.PgError
			if errors.As(err, &pgErr) && pgErr.Code == "23505" {
				return auditEvent{}, conflict("El acta de recepción ya fue registrada y no puede modificarse")
			}
			return auditEvent{}, err
		}
		savedPhotos := make([]map[string]any, 0, len(decodedPhotos))
		for _, dp := range decodedPhotos {
			saved, err := q.CreateWorkOrderIntakePhoto(r.Context(), sqlc.CreateWorkOrderIntakePhotoParams{
				WorkOrderID: o.ID,
				WorkshopID:  wc.workshopID,
				Slot:        dp.slot,
				Filename:    dp.filename,
				ContentType: dp.contentType,
				Data:        dp.data,
			})
			if err != nil {
				return auditEvent{}, err
			}
			savedPhotos = append(savedPhotos, intakePhotoMetaDTO(saved.ID, saved.Slot, saved.Filename, saved.ContentType, saved.SizeBytes, saved.CreatedAt.Time))
		}
		if in.OdometerKm != nil {
			if err := q.SetWorkOrderOdometerIfEmpty(r.Context(), sqlc.SetWorkOrderOdometerIfEmptyParams{
				ID:         o.ID,
				WorkshopID: wc.workshopID,
				OdometerKm: in.OdometerKm,
			}); err != nil {
				return auditEvent{}, err
			}
			if o.OdometerKm == nil || *o.OdometerKm != *in.OdometerKm {
				if _, err := q.CreateOdometerReading(r.Context(), sqlc.CreateOdometerReadingParams{
					VehicleID:   o.VehicleID,
					Km:          *in.OdometerKm,
					ReadAt:      timestamptz(time.Now()),
					Source:      sqlc.OdometerSourceOrden,
					WorkOrderID: &o.ID,
					RecordedBy:  &wc.userID,
				}); err != nil {
					return auditEvent{}, err
				}
			}
		}
		user := currentUser(r.Context())
		response = map[string]any{
			"work_order_id":    created.WorkOrderID,
			"odometer_km":      created.OdometerKm,
			"fuel_level":       created.FuelLevel,
			"warning_lights":   created.WarningLights,
			"belongings":       created.Belongings,
			"exterior_notes":   created.ExteriorNotes,
			"recorded_by":      created.RecordedBy,
			"recorded_by_name": user.FullName,
			"recorded_at":      created.RecordedAt.Time,
			"photos":           savedPhotos,
		}
		return wc.event("work_order", o.ID, "work_order.intake_recorded"), nil
	})
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, response)
	return nil
}

func (s *server) downloadWorkshopIntakePhoto(w http.ResponseWriter, r *http.Request, wc workshopAccess) error {
	orderID, err := pathID(r, "orderID", orderNotFound)
	if err != nil {
		return err
	}
	photoID, err := pathID(r, "photoID", "Foto no encontrada")
	if err != nil {
		return err
	}
	photo, err := sqlc.New(s.db).GetWorkOrderIntakePhotoForWorkshop(r.Context(), sqlc.GetWorkOrderIntakePhotoForWorkshopParams{
		ID:          photoID,
		WorkOrderID: orderID,
		WorkshopID:  wc.workshopID,
	})
	if err != nil {
		return notFoundIfMissing(err, "Foto no encontrada")
	}
	if !wc.canReadBranch(photo.BranchID) {
		return notFound("Foto no encontrada")
	}
	w.Header().Set("Content-Type", photo.ContentType)
	w.Header().Set("Content-Disposition", mime.FormatMediaType("inline", map[string]string{"filename": photo.Filename}))
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Content-Security-Policy", "default-src 'none'")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	_, err = w.Write(photo.Data)
	return err
}

func (s *server) publicOrderTrackingIntakePhoto(w http.ResponseWriter, r *http.Request) error {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Robots-Tag", "noindex, nofollow, noarchive")
	w.Header().Set("Referrer-Policy", "no-referrer")
	if err := s.limitPublicRead(r, "order-tracking-photo"); err != nil {
		return err
	}
	token := pathToken(r)
	if len(token) != 43 {
		return notFound(trackingNotFound)
	}
	photoID, err := pathID(r, "photoID", "Foto no encontrada")
	if err != nil {
		return err
	}
	photo, err := sqlc.New(s.db).GetPublicWorkOrderIntakePhoto(r.Context(), sqlc.GetPublicWorkOrderIntakePhotoParams{
		TokenHash: auth.HashToken(token),
		PhotoID:   photoID,
	})
	if err != nil {
		return notFoundIfMissing(err, "Foto no encontrada")
	}
	w.Header().Set("Content-Type", photo.ContentType)
	w.Header().Set("Content-Disposition", mime.FormatMediaType("inline", map[string]string{"filename": photo.Filename}))
	w.Header().Set("Content-Security-Policy", "default-src 'none'")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	_, err = w.Write(photo.Data)
	return err
}
