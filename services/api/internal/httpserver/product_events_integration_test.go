package httpserver

import (
	"context"
	"fmt"
	"testing"
)

func TestOwnerProductEvents(t *testing.T) {
	api := newTestAPI(t)
	owner, stranger, anonymous := api.client(), api.client(), api.client()
	ownerID, _ := api.register(owner)
	api.register(stranger)
	vehicle := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Kia","model":"Rio"}`, 201)["id"].(string)
	opened := fmt.Sprintf(`{"name":"service_dialog.opened","vehicle_id":%q,"entry":"empty_state"}`, vehicle)
	api.req(anonymous, "POST", "/api/v1/me/events", opened, 401)
	api.req(stranger, "POST", "/api/v1/me/events", opened, 404)
	for _, invalid := range []string{
		fmt.Sprintf(`{"name":"page.viewed","vehicle_id":%q}`, vehicle),
		fmt.Sprintf(`{"name":"service_dialog.opened","vehicle_id":%q,"entry":"elsewhere"}`, vehicle),
		fmt.Sprintf(`{"name":"service_dialog.opened","vehicle_id":%q,"entry":"header","email":"x@example.com"}`, vehicle),
	} {
		api.req(owner, "POST", "/api/v1/me/events", invalid, 400)
	}
	api.req(owner, "POST", "/api/v1/me/events", opened, 204)
	api.req(owner, "POST", "/api/v1/me/events", fmt.Sprintf(`{"name":"service_dialog.abandoned","vehicle_id":%q,"has_receipt":true,"has_summary":false}`, vehicle), 204)
	ctx := context.Background()
	var entry string
	var hasReceipt bool
	if err := api.db.QueryRow(ctx, `SELECT properties->>'entry' FROM product_event WHERE user_id=$1 AND name='service_dialog.opened' AND vehicle_id=$2`, ownerID, vehicle).Scan(&entry); err != nil || entry != "empty_state" {
		t.Fatal(entry, err)
	}
	if err := api.db.QueryRow(ctx, `SELECT (properties->>'has_receipt')::boolean FROM product_event WHERE user_id=$1 AND name='service_dialog.abandoned'`, ownerID).Scan(&hasReceipt); err != nil || !hasReceipt {
		t.Fatal(hasReceipt, err)
	}
	if _, err := api.db.Exec(ctx, `UPDATE app_user SET email=$2 WHERE id=$1`, ownerID, ownerID.String()+"@demo.kilora.app"); err != nil {
		t.Fatal(err)
	}
	api.req(owner, "POST", "/api/v1/me/events", opened, 204)
	if countRows(t, api, `SELECT count(*) FROM product_event WHERE user_id=$1`, ownerID) != 2 {
		t.Fatal("demo account event was recorded")
	}
}

func TestReceiptScanRecordsOutcome(t *testing.T) {
	api, _ := newAITestAPI(t, func(string) any {
		return map[string]any{"readable": true, "performed_on": nil, "odometer_km": nil, "workshop_name": nil, "summary": "Aceite", "total": nil, "items": []any{}}
	})
	owner := api.client()
	ownerID, _ := api.register(owner)
	vehicle := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Kia","model":"Rio"}`, 201)["id"].(string)
	api.req(owner, "POST", "/api/v1/me/vehicles/"+vehicle+"/ai/receipt", `{"image":"data:image/png;base64,iVBORw0KGgo="}`, 200)
	if countRows(t, api, `SELECT count(*) FROM product_event WHERE user_id=$1 AND vehicle_id=$2 AND name='receipt_scan' AND properties = '{"ok":true,"file":false}'::jsonb`, ownerID, vehicle) != 1 {
		t.Fatal("receipt scan was not recorded")
	}
}
