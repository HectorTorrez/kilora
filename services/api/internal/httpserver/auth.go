package httpserver

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/values"
)

const (
	verifyEmailTTL   = 24 * time.Hour
	resetPasswordTTL = time.Hour
	invalidToken     = "Token inválido o vencido"
)

type userResponse struct {
	MaintenanceEmailsEnabled bool       `json:"maintenance_emails_enabled"`
	ID                       uuid.UUID  `json:"id"`
	Email                    string     `json:"email"`
	FullName                 string     `json:"full_name"`
	EmailVerifiedAt          *time.Time `json:"email_verified_at"`
	Phone                    *string    `json:"phone"`
}

func (s *server) setCookie(w http.ResponseWriter, token string) {
	http.SetCookie(w, &http.Cookie{Name: auth.SessionCookie, Value: token, Path: "/", HttpOnly: true, Secure: s.secure, SameSite: http.SameSiteLaxMode, MaxAge: int(auth.SessionTTL.Seconds()), Expires: time.Now().Add(auth.SessionTTL)})
}

func (s *server) clearCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{Name: auth.SessionCookie, Path: "/", HttpOnly: true, Secure: s.secure, SameSite: http.SameSiteLaxMode, MaxAge: -1})
}

func createSession(ctx context.Context, q *sqlc.Queries, user uuid.UUID, r *http.Request) (string, error) {
	token, hash, err := auth.NewTokenPair()
	if err != nil {
		return "", err
	}
	agent, ip := r.UserAgent(), clientIP(r)
	err = q.CreateSession(ctx, sqlc.CreateSessionParams{ID: hash, UserID: user, ExpiresAt: timestamptz(time.Now().Add(auth.SessionTTL)), UserAgent: &agent, Ip: &ip})
	return token, err
}

func (s *server) startSession(w http.ResponseWriter, r *http.Request, userID uuid.UUID) error {
	var token string
	err := s.tx(r.Context(), func(q *sqlc.Queries) error {
		user, err := q.GetUserByID(r.Context(), userID)
		if err != nil {
			return err
		}
		if !user.EmailVerifiedAt.Valid {
			return forbidden("Tu correo todavía no está verificado. Revisá tu correo y tocá el enlace de activación antes de iniciar sesión")
		}
		token, err = createSession(r.Context(), q, user.ID, r)
		return err
	})
	if err != nil {
		return err
	}
	s.setCookie(w, token)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func createToken(ctx context.Context, q *sqlc.Queries, user uuid.UUID, purpose sqlc.AuthTokenPurpose, ttl time.Duration) (string, error) {
	token, hash, err := auth.NewTokenPair()
	if err != nil {
		return "", err
	}
	err = q.CreateAuthToken(ctx, sqlc.CreateAuthTokenParams{TokenHash: hash, UserID: user, Purpose: purpose, ExpiresAt: timestamptz(time.Now().Add(ttl))})
	return token, err
}

func (s *server) register(w http.ResponseWriter, r *http.Request) error {
	if !s.limiter.allow("register:"+clientIP(r), 20) {
		return errTooManyRequests
	}
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		FullName string `json:"full_name"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	email, validEmail := values.Email(in.Email)
	in.FullName = strings.TrimSpace(in.FullName)
	if !validEmail || !values.PersonName(in.FullName) {
		return badRequest("Correo o nombre inválido")
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		return badRequest(err.Error())
	}
	ctx := r.Context()
	var u userResponse
	var verify string
	err = s.mutate(ctx, func(q *sqlc.Queries) (auditEvent, error) {
		created, err := q.CreateUser(ctx, sqlc.CreateUserParams{Email: email, PasswordHash: hash, FullName: in.FullName})
		if err != nil {
			return auditEvent{}, err
		}
		u = userResponse{ID: created.ID, Email: created.Email, FullName: created.FullName, MaintenanceEmailsEnabled: created.MaintenanceEmailsEnabled}
		if verify, err = createToken(ctx, q, u.ID, sqlc.AuthTokenPurposeVerifyEmail, verifyEmailTTL); err != nil {
			return auditEvent{}, err
		}
		return auditEvent{actor: u.ID, entity: "user", id: u.ID, action: "user.register"}, nil
	})
	if isUniqueViolation(err) {
		return conflict("El correo ya está registrado")
	}
	if err != nil {
		return err
	}
	if err = s.sendVerification(ctx, u.FullName, u.Email, verify); err != nil {
		s.logger.Error("error enviando correo", "error", err)
		return httpError{http.StatusServiceUnavailable, "Tu cuenta fue creada, pero no pudimos enviar el correo. Solicitá un nuevo enlace de verificación"}
	}
	writeJSON(w, http.StatusCreated, map[string]any{"user": u})
	return nil
}

func (s *server) login(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	email := values.NormalizeEmail(in.Email)
	if !s.limiter.allow("login-ip:"+clientIP(r), 50) || !s.limiter.allow("login-email:"+email, loginAttemptLimit) {
		return httpError{http.StatusTooManyRequests, "Demasiados intentos. Intenta más tarde"}
	}
	invalid := httpError{http.StatusUnauthorized, "Correo o contraseña incorrectos"}
	user, err := sqlc.New(s.db).GetUserByEmail(r.Context(), email)
	if errors.Is(err, pgx.ErrNoRows) {
		return invalid
	}
	if err != nil {
		return err
	}
	if !auth.VerifyPassword(in.Password, user.PasswordHash) {
		return invalid
	}
	return s.startSession(w, r, user.ID)
}

func (s *server) logout(w http.ResponseWriter, r *http.Request) error {
	if u := currentUser(r.Context()); u != nil {
		if err := sqlc.New(s.db).DeleteSession(r.Context(), u.SessionHash); err != nil {
			return err
		}
	}
	s.clearCookie(w)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *server) me(w http.ResponseWriter, r *http.Request) error {
	u := currentUser(r.Context())
	rows, err := sqlc.New(s.db).ListMembershipsByUser(r.Context(), u.ID)
	if err != nil {
		return err
	}
	memberships := []map[string]any{}
	for _, row := range rows {
		memberships = append(memberships, map[string]any{"workshop_id": row.WorkshopID, "workshop_name": row.WorkshopName, "branch_id": row.BranchID, "branch_name": row.BranchName, "role": row.Role})
	}
	writeJSON(w, http.StatusOK, map[string]any{"user": userResponse{ID: u.ID, Email: u.Email, FullName: u.FullName, EmailVerifiedAt: u.VerifiedAt, Phone: u.Phone, MaintenanceEmailsEnabled: u.MaintenanceEmailsEnabled}, "memberships": memberships})
	return nil
}

func (s *server) sendEmail(ctx context.Context, to, subject, textBody, htmlBody string) error {
	if mailer, ok := s.mailer.(auth.HTMLMailer); ok {
		return mailer.SendHTML(ctx, to, subject, textBody, htmlBody)
	}
	return s.mailer.Send(ctx, to, subject, textBody)
}

func (s *server) sendVerification(ctx context.Context, fullName, email, token string) error {
	subject, textBody, htmlBody := auth.VerificationEmail(fullName, s.webURL("/verificar?token="+token))
	return s.sendEmail(ctx, email, subject, textBody, htmlBody)
}

func (s *server) resendVerification(w http.ResponseWriter, r *http.Request) error {
	if !s.limiter.allow("verify-resend-ip:"+clientIP(r), 10) {
		return errTooManyRequests
	}
	var in struct {
		Email string `json:"email"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	email, valid := values.Email(in.Email)
	if !valid {
		return badRequest("Correo inválido")
	}
	ctx := r.Context()
	if s.limiter.allow("verify-resend-email:"+email, 3) {
		user, err := sqlc.New(s.db).GetUserByEmail(ctx, email)
		if err == nil && !user.EmailVerifiedAt.Valid {
			var token string
			err = s.tx(ctx, func(q *sqlc.Queries) error {
				var err error
				token, err = createToken(ctx, q, user.ID, sqlc.AuthTokenPurposeVerifyEmail, verifyEmailTTL)
				return err
			})
			if err == nil {
				err = s.sendVerification(ctx, user.FullName, email, token)
			}
		}
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			s.logger.Error("error reenviando verificación", "error", err)
		}
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *server) verify(w http.ResponseWriter, r *http.Request) error {
	if !s.limiter.allow("verify:"+clientIP(r), 20) {
		return errTooManyRequests
	}
	var in struct {
		Token string `json:"token"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	ctx := r.Context()
	var sessionToken string
	err := s.tx(ctx, func(q *sqlc.Queries) error {
		id, err := q.ConsumeAuthToken(ctx, sqlc.ConsumeAuthTokenParams{TokenHash: auth.HashToken(in.Token), Purpose: sqlc.AuthTokenPurposeVerifyEmail})
		if err != nil {
			return err
		}
		if _, err = q.MarkUserEmailVerified(ctx, id); err != nil {
			return err
		}
		sessionToken, err = createSession(ctx, q, id, r)
		return err
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return badRequest(invalidToken)
	}
	if err != nil {
		return err
	}
	s.setCookie(w, sessionToken)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *server) forgot(w http.ResponseWriter, r *http.Request) error {
	if !s.limiter.allow("forgot-ip:"+clientIP(r), 10) {
		return errTooManyRequests
	}
	var in struct {
		Email string `json:"email"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	w.WriteHeader(http.StatusNoContent)
	email := values.NormalizeEmail(in.Email)
	if !s.limiter.allow("forgot-email:"+email, 3) {
		return nil
	}
	if auth.IsDemoEmail(email) {
		return nil
	}
	ctx := r.Context()
	user, err := sqlc.New(s.db).GetUserByEmail(ctx, email)
	if err != nil {
		if !errors.Is(err, pgx.ErrNoRows) {
			s.logger.Error("error buscando usuario", "error", err)
		}
		return nil
	}
	var token string
	err = s.tx(ctx, func(q *sqlc.Queries) error {
		var err error
		token, err = createToken(ctx, q, user.ID, sqlc.AuthTokenPurposeResetPassword, resetPasswordTTL)
		return err
	})
	if err == nil {
		subject, textBody, htmlBody := auth.PasswordResetEmail(user.FullName, s.webURL("/restablecer?token="+token))
		err = s.sendEmail(ctx, email, subject, textBody, htmlBody)
	}
	if err != nil {
		s.logger.Error("error enviando recuperación", "error", err)
	}
	return nil
}

func (s *server) reset(w http.ResponseWriter, r *http.Request) error {
	if !s.limiter.allow("reset:"+clientIP(r), 10) {
		return errTooManyRequests
	}
	var in struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	if err := decode(r, &in); err != nil {
		return err
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		return badRequest(err.Error())
	}
	ctx := r.Context()
	err = s.mutate(ctx, func(q *sqlc.Queries) (auditEvent, error) {
		id, err := q.ConsumeAuthToken(ctx, sqlc.ConsumeAuthTokenParams{TokenHash: auth.HashToken(in.Token), Purpose: sqlc.AuthTokenPurposeResetPassword})
		if err != nil {
			return auditEvent{}, err
		}
		user, err := q.GetUserByID(ctx, id)
		if err != nil {
			return auditEvent{}, err
		}
		if auth.IsDemoEmail(user.Email) {
			return auditEvent{}, forbidden("Las cuentas demo no pueden cambiar su contraseña")
		}
		if _, err = q.UpdateUserPassword(ctx, sqlc.UpdateUserPasswordParams{ID: id, PasswordHash: hash}); err != nil {
			return auditEvent{}, err
		}
		if err = q.DeleteUserSessions(ctx, id); err != nil {
			return auditEvent{}, err
		}
		return auditEvent{actor: id, entity: "user", id: id, action: "user.password_reset"}, nil
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return badRequest(invalidToken)
	}
	if err != nil {
		return err
	}
	s.clearCookie(w)
	w.WriteHeader(http.StatusNoContent)
	return nil
}
