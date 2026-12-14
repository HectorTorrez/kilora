package assistant

import (
	"slices"
	"testing"
)

func TestSanitizeDashboardReading(t *testing.T) {
	km := 84321.4
	fuel := "medio"
	got := sanitizeDashboardReading(true, &km, &fuel, []string{"check_engine", "abs", "check_engine", "unknown"}, "  Revisar motor  ")
	if !got.Readable {
		t.Fatalf("expected readable=true")
	}
	if got.OdometerKm == nil || *got.OdometerKm != 84321 {
		t.Fatalf("unexpected odometer: %v", got.OdometerKm)
	}
	if got.FuelLevel == nil || *got.FuelLevel != "medio" {
		t.Fatalf("unexpected fuel: %v", got.FuelLevel)
	}
	if !slices.Equal(got.WarningLights, []string{"check_engine", "abs"}) {
		t.Fatalf("unexpected warning lights: %v", got.WarningLights)
	}
	if got.Notes != "Revisar motor" {
		t.Fatalf("unexpected notes: %q", got.Notes)
	}

	unreadable := sanitizeDashboardReading(false, &km, &fuel, []string{"check_engine"}, "ignored")
	if unreadable.Readable || unreadable.OdometerKm != nil || unreadable.FuelLevel != nil || len(unreadable.WarningLights) != 0 || unreadable.Notes != "" {
		t.Fatalf("unreadable reading should strip all fields: %+v", unreadable)
	}
}
