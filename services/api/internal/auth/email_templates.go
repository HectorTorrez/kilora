package auth

import (
	"fmt"
	"html"
	"strings"
)

func firstName(fullName string) string {
	fields := strings.Fields(strings.TrimSpace(fullName))
	if len(fields) == 0 {
		return ""
	}
	return fields[0]
}

func renderEmailHTML(preheader, heading, greeting, lead, buttonLabel, link, note, footer string) string {
	esc := html.EscapeString
	var b strings.Builder
	b.WriteString(`<!doctype html>`)
	b.WriteString(`<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>`)
	b.WriteString(`<body style="margin:0;padding:0;background-color:#eef1f4;color:#111827;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif;">`)
	b.WriteString(`<div style="display:none;max-height:0;overflow:hidden;opacity:0;">` + esc(preheader) + `</div>`)
	b.WriteString(`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#eef1f4;padding:32px 16px;">`)
	b.WriteString(`<tr><td align="center">`)
	b.WriteString(`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #dce2e8;border-radius:12px;overflow:hidden;">`)
	b.WriteString(`<tr><td style="background-color:#111827;padding:20px 28px;">`)
	b.WriteString(`<span style="color:#ffffff;font-size:16px;font-weight:700;letter-spacing:0.2em;">KILORA</span>`)
	b.WriteString(`</td></tr>`)
	b.WriteString(`<tr><td style="padding:32px 28px 24px 28px;">`)
	b.WriteString(`<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:700;color:#111827;">` + esc(heading) + `</h1>`)
	b.WriteString(`<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#3f4a58;">` + esc(greeting) + `</p>`)
	b.WriteString(`<p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#3f4a58;">` + esc(lead) + `</p>`)
	b.WriteString(`<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;"><tr><td style="border-radius:8px;background-color:#1e4f8f;">`)
	b.WriteString(`<a href="` + esc(link) + `" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">` + esc(buttonLabel) + `</a>`)
	b.WriteString(`</td></tr></table>`)
	b.WriteString(`<p style="margin:0 0 20px 0;font-size:13px;line-height:1.6;color:#667180;">` + esc(note) + `</p>`)
	b.WriteString(`<div style="border-top:1px solid #dce2e8;padding-top:16px;">`)
	b.WriteString(`<p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#667180;">Si el botón no funciona, copiá y pegá este enlace en tu navegador:</p>`)
	b.WriteString(`<p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;"><a href="` + esc(link) + `" style="color:#1e4f8f;text-decoration:underline;">` + esc(link) + `</a></p>`)
	b.WriteString(`</div>`)
	b.WriteString(`</td></tr>`)
	b.WriteString(`<tr><td style="background-color:#f8fafc;border-top:1px solid #dce2e8;padding:16px 28px;">`)
	b.WriteString(`<p style="margin:0;font-size:12px;line-height:1.5;color:#667180;">` + esc(footer) + `</p>`)
	b.WriteString(`</td></tr>`)
	b.WriteString(`</table>`)
	b.WriteString(`</td></tr></table></body></html>`)
	return b.String()
}

// VerificationEmail builds the subject, plain-text fallback, and HTML email for
// account verification. The link is placed at the end of the plain-text body.
func VerificationEmail(fullName, link string) (subject, textBody, htmlBody string) {
	subject = "Confirmá tu correo para entrar a Kilora"
	name := firstName(fullName)
	greeting := "Hola,"
	if name != "" {
		greeting = fmt.Sprintf("Hola, %s:", name)
	}
	lead := "Gracias por crear tu cuenta en Kilora. Tocá el botón para confirmar tu correo: tu cuenta se activará y entrarás automáticamente, sin tener que volver a escribir tu contraseña."
	note := "Mientras no confirmés tu correo no podrás iniciar sesión. Este enlace vence en 24 horas y solo puede usarse una vez. Si no creaste esta cuenta, podés ignorar este mensaje."
	footer := "Kilora · El historial digital de tu vehículo"

	textBody = fmt.Sprintf("%s\n\n%s\n\n%s\n\nConfirmar correo y entrar:\n%s", greeting, lead, note, link)
	htmlBody = renderEmailHTML(
		"Confirmá tu correo y entrá automáticamente a Kilora.",
		"Confirmá tu correo",
		greeting,
		lead,
		"Confirmar correo y entrar",
		link,
		note,
		footer,
	)
	return subject, textBody, htmlBody
}

// PasswordResetEmail builds the subject, plain-text fallback, and HTML email
// for password recovery. The link is placed at the end of the plain-text body.
func PasswordResetEmail(fullName, link string) (subject, textBody, htmlBody string) {
	subject = "Restablecé tu contraseña de Kilora"
	name := firstName(fullName)
	greeting := "Hola,"
	if name != "" {
		greeting = fmt.Sprintf("Hola, %s:", name)
	}
	lead := "Recibimos una solicitud para cambiar la contraseña de tu cuenta en Kilora. Tocá el botón para crear una contraseña nueva."
	note := "Este enlace vence en 1 hora y solo puede usarse una vez. Si no solicitaste este cambio, podés ignorar este correo y tu contraseña seguirá igual."
	footer := "Kilora · El historial digital de tu vehículo"

	textBody = fmt.Sprintf("%s\n\n%s\n\n%s\n\nCrear nueva contraseña:\n%s", greeting, lead, note, link)
	htmlBody = renderEmailHTML(
		"Creá una contraseña nueva para tu cuenta de Kilora.",
		"Restablecé tu contraseña",
		greeting,
		lead,
		"Crear nueva contraseña",
		link,
		note,
		footer,
	)
	return subject, textBody, htmlBody
}
