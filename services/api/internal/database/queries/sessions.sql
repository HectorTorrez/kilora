-- name: CreateSession :exec
INSERT INTO session (id, user_id, expires_at, user_agent, ip) VALUES ($1, $2, $3, $4, $5);
-- name: GetSession :one
SELECT * FROM session WHERE id = $1 AND expires_at > now();
-- name: GetSessionWithUser :one
SELECT
  s.id AS session_id,
  s.last_seen_at,
  u.id AS user_id,
  u.email::text AS email,
  u.full_name,
  u.phone,
  u.email_verified_at,
  u.maintenance_emails_enabled
FROM session s
JOIN app_user u ON u.id = s.user_id
WHERE s.id = $1 AND s.expires_at > now();
-- name: TouchSession :execrows
UPDATE session SET last_seen_at = now(), expires_at = now() + interval '30 days' WHERE id = $1 AND expires_at > now() AND last_seen_at <= now() - interval '1 hour';
-- name: DeleteSession :exec
DELETE FROM session WHERE id = $1;
-- name: DeleteUserSessions :exec
DELETE FROM session WHERE user_id = $1;
