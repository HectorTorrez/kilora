package httpserver

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/jpeg"
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"
)

func sampleJPEGDataURL(t *testing.T) string {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, 2, 2))
	img.Set(0, 0, color.RGBA{R: 255, G: 0, B: 0, A: 255})
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, nil); err != nil {
		t.Fatal(err)
	}
	return "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(buf.Bytes())
}

func TestDecodeIntakePhoto(t *testing.T) {
	validDataURL := sampleJPEGDataURL(t)
	got, err := decodeIntakePhoto(intakePhotoInput{
		Slot:     "dashboard",
		Filename: "tablero.jpg",
		Data:     validDataURL,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.slot != "dashboard" || got.contentType != "image/jpeg" || got.filename != "tablero.jpg" || len(got.data) == 0 {
		t.Fatalf("unexpected decoded photo: %+v", got)
	}

	if _, err := decodeIntakePhoto(intakePhotoInput{
		Slot:     "roof",
		Filename: "techo.jpg",
		Data:     validDataURL,
	}); err == nil {
		t.Fatalf("expected error for invalid slot")
	}

	if _, err := decodeIntakePhoto(intakePhotoInput{
		Slot:     "front",
		Filename: "fake.jpg",
		Data:     "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString([]byte("not a jpeg")),
	}); err == nil {
		t.Fatalf("expected error for mismatched mime bytes")
	}
}

func TestValidateStringSet(t *testing.T) {
	got, err := validateStringSet([]string{"check_engine", "ABS", "check_engine"}, intakeWarningLights, "invalid")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !slices.Equal(got, []string{"check_engine", "abs"}) {
		t.Fatalf("unexpected result: %v", got)
	}
	if _, err := validateStringSet([]string{"unknown_light"}, intakeWarningLights, "invalid"); err == nil {
		t.Fatalf("expected error for unknown item")
	}
}

func TestDecodeDashboardImage(t *testing.T) {
	validDataURL := sampleJPEGDataURL(t)
	if _, ok := decodeDashboardImage(validDataURL); !ok {
		t.Fatalf("expected valid jpeg data url to pass")
	}
	spoofed := "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString([]byte("<svg onload=alert(1)>"))
	if _, ok := decodeDashboardImage(spoofed); ok {
		t.Fatalf("expected spoofed mime data url to fail")
	}
}

func TestIntakeBodyLimits(t *testing.T) {
	reqDashboard := httptest.NewRequest(http.MethodPost, "/api/v1/workshops/123/ai/dashboard-read", nil)
	if got := bodyLimit(reqDashboard); got != maxReceiptBody {
		t.Fatalf("expected %d for dashboard read, got %d", maxReceiptBody, got)
	}
	reqIntake := httptest.NewRequest(http.MethodPost, "/api/v1/workshops/123/work-orders/456/intake", nil)
	if got := bodyLimit(reqIntake); got != maxIntakeBody {
		t.Fatalf("expected %d for intake, got %d", maxIntakeBody, got)
	}
}
