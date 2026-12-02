package httpserver

import (
	"context"
	"encoding/json"
	"fmt"
	"testing"
)

func countRows(t *testing.T, api *testAPI, query string, args ...any) int {
	t.Helper()
	var n int
	if err := api.db.QueryRow(context.Background(), query, args...).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func TestOwnerDeletesVehicleWithoutWorkshopData(t *testing.T) {
	api := newTestAPI(t)
	owner, stranger := api.client(), api.client()
	api.register(owner)
	api.register(stranger)
	vehicle := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Toyota","model":"Corolla"}`, 201)["id"].(string)
	kept := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Honda","model":"Civic"}`, 201)["id"].(string)
	path := "/api/v1/me/vehicles/" + vehicle
	receipt, _ := json.Marshal(testReceiptInput("recibo.pdf", "application/pdf", []byte("%PDF-1.4\nPRIVATE")))
	record := api.obj(owner, "POST", path+"/history", `{"performed_on":"2025-01-01","summary":"Aceite","total":"30.00","odometer_km":40000,"receipt":`+string(receipt)+`}`, 201)["id"].(string)
	api.req(owner, "POST", path+"/corrections", fmt.Sprintf(`{"history_record_id":%q,"reason":"Error","changes":{"summary":"Aceite y filtro"}}`, record), 201)
	api.req(owner, "POST", path+"/odometer", `{"km":41000}`, 201)
	api.req(owner, "PATCH", path+"/maintenance", `{"email_reminders":true}`, 204)
	api.req(owner, "POST", path+"/report", "", 201)
	api.req(owner, "POST", path+"/mechanic-share", fmt.Sprintf(`{"record_ids":[%q]}`, record), 201)
	keptRecord := api.obj(owner, "POST", "/api/v1/me/vehicles/"+kept+"/history", `{"performed_on":"2025-01-01","summary":"Frenos"}`, 201)["id"].(string)

	if removal := api.obj(owner, "GET", path, "", 200)["removal"]; removal != "delete" {
		t.Fatal(removal)
	}
	api.req(stranger, "DELETE", path, "", 404)
	if got := api.obj(owner, "DELETE", path, "", 200)["removal"]; got != "delete" {
		t.Fatal(got)
	}
	api.req(owner, "GET", path, "", 404)
	api.req(owner, "DELETE", path, "", 404)
	for table, query := range map[string]string{
		"vehicle":          `SELECT count(*) FROM vehicle WHERE id=$1`,
		"history_record":   `SELECT count(*) FROM history_record WHERE vehicle_id=$1`,
		"correction":       `SELECT count(*) FROM correction WHERE history_record_id IN (SELECT id FROM history_record WHERE vehicle_id=$1)`,
		"odometer_reading": `SELECT count(*) FROM odometer_reading WHERE vehicle_id=$1`,
		"vehicle_report":   `SELECT count(*) FROM vehicle_report WHERE vehicle_id=$1`,
		"mechanic_share":   `SELECT count(*) FROM vehicle_mechanic_share WHERE vehicle_id=$1`,
		"maintenance":      `SELECT count(*) FROM owner_vehicle_maintenance WHERE vehicle_id=$1`,
	} {
		if n := countRows(t, api, query, vehicle); n != 0 {
			t.Fatalf("%s left %d rows", table, n)
		}
	}
	if countRows(t, api, `SELECT count(*) FROM history_receipt WHERE history_record_id=$1`, record) != 0 {
		t.Fatal("private receipt kept")
	}
	if countRows(t, api, `SELECT count(*) FROM audit_event WHERE entity='vehicle' AND entity_id=$1 AND action='vehicle.delete'`, vehicle) != 1 {
		t.Fatal("missing audit event")
	}
	if countRows(t, api, `SELECT count(*) FROM history_record WHERE id=$1`, keptRecord) != 1 {
		t.Fatal("other vehicle history was removed")
	}
}

func TestAppendOnlyHistoryStillRejectsDeletes(t *testing.T) {
	api := newTestAPI(t)
	owner := api.client()
	api.register(owner)
	first := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Toyota","model":"Corolla"}`, 201)["id"].(string)
	second := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Honda","model":"Civic"}`, 201)["id"].(string)
	api.req(owner, "POST", "/api/v1/me/vehicles/"+second+"/history", `{"performed_on":"2025-01-01","summary":"Frenos"}`, 201)
	ctx := context.Background()
	if _, err := api.db.Exec(ctx, `DELETE FROM history_record WHERE vehicle_id=$1`, second); err == nil {
		t.Fatal("delete without permission succeeded")
	}
	tx, err := api.db.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if _, err = tx.Exec(ctx, `SELECT set_config('kilora.deleting_owner_vehicle', $1, true)`, first); err != nil {
		t.Fatal(err)
	}
	if _, err = tx.Exec(ctx, `DELETE FROM history_record WHERE vehicle_id=$1`, second); err == nil {
		t.Fatal("permission for one vehicle deleted another vehicle's history")
	}
}

func TestOwnerRemovesWorkshopVehicleFromAccount(t *testing.T) {
	api := newTestAPI(t)
	workshop, owner, workshopPath, vehicle, _ := publishedForOwner(t, api)
	path := "/api/v1/me/vehicles/" + vehicle
	receipt, _ := json.Marshal(testReceiptInput("recibo.pdf", "application/pdf", []byte("%PDF-1.4\nPRIVATE")))
	ownerRecord := api.obj(owner, "POST", path+"/history", `{"performed_on":"2025-01-01","summary":"Aceite","receipt":`+string(receipt)+`}`, 201)["id"].(string)
	api.req(owner, "POST", path+"/report", "", 201)
	if removal := api.obj(owner, "GET", path, "", 200)["removal"]; removal != "unlink" {
		t.Fatal(removal)
	}
	if got := api.obj(owner, "DELETE", path, "", 200)["removal"]; got != "unlink" {
		t.Fatal(got)
	}
	api.req(owner, "GET", path, "", 404)
	if countRows(t, api, `SELECT count(*) FROM vehicle WHERE id=$1 AND owner_user_id IS NULL AND status='provisional'`, vehicle) != 1 {
		t.Fatal("vehicle was not kept for the workshop")
	}
	if countRows(t, api, `SELECT count(*) FROM history_record WHERE vehicle_id=$1 AND source='taller'`, vehicle) != 1 {
		t.Fatal("workshop history changed")
	}
	if countRows(t, api, `SELECT count(*) FROM history_receipt WHERE history_record_id=$1`, ownerRecord) != 0 {
		t.Fatal("private receipt kept")
	}
	if countRows(t, api, `SELECT count(*) FROM vehicle_report WHERE vehicle_id=$1`, vehicle) != 0 {
		t.Fatal("resale report kept")
	}
	api.req(workshop, "GET", workshopPath+"/vehicles/"+vehicle, "", 200)
}
