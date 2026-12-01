package httpserver

import (
	"fmt"
	"testing"

	"kilora/api/internal/values"
)

func TestOwnerUpdatesVehicleDetails(t *testing.T) {
	api := newTestAPI(t)
	owner, stranger := api.client(), api.client()
	api.register(owner)
	api.register(stranger)
	vehicle := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"plate":"p123","make":"Toyta","model":"Corola","year":2015}`, 201)["id"].(string)
	path := "/api/v1/me/vehicles/" + vehicle
	api.req(stranger, "PUT", path, `{"make":"Toyota","model":"Corolla"}`, 404)
	api.req(owner, "PUT", path, `{"make":" ","model":"Corolla"}`, 400)
	api.req(owner, "PUT", path, `{"make":"Toyota","model":"Corolla","year":1800}`, 400)
	updated := api.obj(owner, "PUT", path, `{"plate":"p 456-789","make":"Toyota","model":"Corolla","year":2016,"body_type":"sedan"}`, 200)
	if updated["plate"] != "P456789" || updated["make"] != "Toyota" || updated["model"] != "Corolla" || updated["year"] != float64(2016) || updated["body_type"] != "sedan" {
		t.Fatal(updated)
	}
	cleared := api.obj(owner, "PUT", path, `{"plate":"","make":"Toyota","model":"Corolla"}`, 200)
	if cleared["plate"] != nil || cleared["year"] != nil {
		t.Fatal(cleared)
	}
}

func TestOwnerSpendingCoversCompleteCorrectedHistory(t *testing.T) {
	api := newTestAPI(t)
	owner := api.client()
	api.register(owner)
	vehicle := api.obj(owner, "POST", "/api/v1/me/vehicles", `{"make":"Toyota","model":"Corolla"}`, 201)["id"].(string)
	path := "/api/v1/me/vehicles/" + vehicle
	empty := api.obj(owner, "GET", path, "", 200)["spending"].(map[string]any)
	if empty["priced_count"] != float64(0) || empty["all_total"] != "0.00" {
		t.Fatal(empty)
	}
	today := values.Today()
	thisYear := today.Format(values.DateLayout)
	lastYear := today.AddDate(-1, 0, 0).Format(values.DateLayout)
	for i := range 12 {
		api.req(owner, "POST", path+"/history", fmt.Sprintf(`{"performed_on":%q,"summary":"Servicio %d","total":"10.25","allow_duplicate":true}`, lastYear, i), 201)
	}
	api.req(owner, "POST", path+"/history", fmt.Sprintf(`{"performed_on":%q,"summary":"Sin monto"}`, thisYear), 201)
	moved := api.obj(owner, "POST", path+"/history", fmt.Sprintf(`{"performed_on":%q,"summary":"Frenos","total":"40.00"}`, lastYear), 201)["id"].(string)
	api.req(owner, "POST", path+"/corrections", fmt.Sprintf(`{"history_record_id":%q,"reason":"Fecha equivocada","changes":{"performed_on":%q}}`, moved, thisYear), 201)
	spending := api.obj(owner, "GET", path, "", 200)["spending"].(map[string]any)
	if spending["year"] != float64(today.Year()) || spending["priced_count"] != float64(13) || spending["all_total"] != "163.00" || spending["year_total"] != "40.00" {
		t.Fatal(spending)
	}
}
