package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"time"
)

type Mailer interface {
	Send(ctx context.Context, to, subject, body string) error
}

// HTMLMailer is optionally implemented by mailers that support rich HTML emails
// alongside a plain-text fallback.
type HTMLMailer interface {
	SendHTML(ctx context.Context, to, subject, textBody, htmlBody string) error
}

type LogMailer struct{ Logger *slog.Logger }

func (m LogMailer) Send(_ context.Context, to, subject, body string) error {
	if IsDemoEmail(to) {
		return nil
	}
	m.Logger.Info("correo de desarrollo", "to", to, "subject", subject, "body", body)
	return nil
}

func (m LogMailer) SendHTML(ctx context.Context, to, subject, textBody, _ string) error {
	return m.Send(ctx, to, subject, textBody)
}

type ResendMailer struct {
	APIKey, From string
}

func (m ResendMailer) Send(ctx context.Context, to, subject, body string) error {
	return m.send(ctx, to, subject, body, "", "")
}

func (m ResendMailer) SendHTML(ctx context.Context, to, subject, textBody, htmlBody string) error {
	return m.send(ctx, to, subject, textBody, htmlBody, "")
}

func (m ResendMailer) SendIdempotent(ctx context.Context, to, subject, body, key string) error {
	return m.send(ctx, to, subject, body, "", key)
}

func (m ResendMailer) send(ctx context.Context, to, subject, textBody, htmlBody, key string) error {
	if IsDemoEmail(to) {
		return nil
	}
	payload := map[string]any{
		"from":    m.From,
		"to":      []string{to},
		"subject": subject,
		"text":    textBody,
	}
	if htmlBody != "" {
		payload["html"] = htmlBody
	}
	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(data))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+m.APIKey)
	req.Header.Set("Content-Type", "application/json")
	if key != "" {
		req.Header.Set("Idempotency-Key", key)
	}
	resp, err := (&http.Client{Timeout: 10 * time.Second}).Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("resend respondió %d", resp.StatusCode)
	}
	return nil
}
