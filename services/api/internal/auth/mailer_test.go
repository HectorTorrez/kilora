package auth

import (
	"bytes"
	"context"
	"log/slog"
	"strings"
	"testing"
)

func TestMailersNeverSendToDemoRecipients(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	resend := ResendMailer{APIKey: "unused", From: "Kilora <notifications@example.com>"}
	for _, email := range []string{DemoOwnerEmail, DemoWorkshopEmail, "recepcion@demo.kilora.app", DemoRivalEmail, "  PRUEBA@DEMO.KILORA.APP  "} {
		if err := resend.Send(ctx, email, "Prueba", "No enviar"); err != nil {
			t.Fatalf("demo reached HTTP delivery: %s: %v", email, err)
		}
		if err := resend.SendIdempotent(ctx, email, "Prueba", "No enviar", "test-key"); err != nil {
			t.Fatalf("demo reached idempotent delivery: %s: %v", email, err)
		}
		if err := resend.SendHTML(ctx, email, "Prueba", "No enviar", "<p>No enviar</p>"); err != nil {
			t.Fatalf("demo reached HTML delivery: %s: %v", email, err)
		}
	}
	if err := resend.Send(ctx, "owner@example.com", "Prueba", "Normal"); err == nil {
		t.Fatal("normal recipient was suppressed instead of using cancelled HTTP request")
	}
	if err := resend.SendHTML(ctx, "owner@example.com", "Prueba", "Normal", "<p>Normal</p>"); err == nil {
		t.Fatal("normal HTML recipient was suppressed instead of using cancelled HTTP request")
	}
	var output bytes.Buffer
	logMailer := LogMailer{Logger: slog.New(slog.NewTextHandler(&output, nil))}
	if err := logMailer.Send(context.Background(), DemoOwnerEmail, "Prueba", "No enviar"); err != nil {
		t.Fatal(err)
	}
	if err := logMailer.SendHTML(context.Background(), DemoOwnerEmail, "Prueba", "No enviar", "<p>No</p>"); err != nil {
		t.Fatal(err)
	}
	if output.Len() != 0 {
		t.Fatal("demo email was logged as sent")
	}
	if err := logMailer.Send(context.Background(), "owner@example.com", "Prueba", "Normal"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(output.String(), "owner@example.com") {
		t.Fatal("normal development mail was suppressed")
	}
}

func TestEmailTemplatesEscapeAndIncludeLink(t *testing.T) {
	link := "https://kilora.app/verificar?token=abc123"
	subject, text, htmlBody := VerificationEmail("<script>alert(1)</script> Ana", link)
	if subject == "" {
		t.Fatal("empty verification subject")
	}
	if !strings.HasSuffix(text, link) {
		t.Fatalf("plain text verification email must end with link, got: %q", text)
	}
	if strings.Contains(htmlBody, "<script>") {
		t.Fatal("HTML email did not escape user name")
	}
	if !strings.Contains(htmlBody, link) || !strings.Contains(htmlBody, "Confirmar correo y entrar") {
		t.Fatal("HTML verification email missing CTA or link")
	}

	resetLink := "https://kilora.app/restablecer?token=xyz789"
	resetSubj, resetText, resetHTML := PasswordResetEmail("Carlos Pérez", resetLink)
	if resetSubj == "" {
		t.Fatal("empty reset subject")
	}
	if !strings.HasSuffix(resetText, resetLink) {
		t.Fatalf("plain text reset email must end with link, got: %q", resetText)
	}
	if !strings.Contains(resetHTML, "Hola, Carlos:") || !strings.Contains(resetHTML, resetLink) {
		t.Fatal("HTML reset email missing greeting or link")
	}
}
