-- name: CreateWorkOrderIntake :one
INSERT INTO work_order_intake (
    work_order_id,
    workshop_id,
    odometer_km,
    fuel_level,
    warning_lights,
    belongings,
    exterior_notes,
    recorded_by
)
VALUES (
    sqlc.arg(work_order_id),
    sqlc.arg(workshop_id),
    sqlc.narg(odometer_km),
    sqlc.narg(fuel_level),
    sqlc.arg(warning_lights)::text[],
    sqlc.arg(belongings)::text[],
    sqlc.narg(exterior_notes),
    sqlc.arg(recorded_by)
)
RETURNING *;

-- name: CreateWorkOrderIntakePhoto :one
INSERT INTO work_order_intake_photo (
    work_order_id,
    workshop_id,
    slot,
    filename,
    content_type,
    data
)
VALUES (
    sqlc.arg(work_order_id),
    sqlc.arg(workshop_id),
    sqlc.arg(slot),
    sqlc.arg(filename),
    sqlc.arg(content_type),
    sqlc.arg(data)
)
RETURNING id, work_order_id, slot, filename, content_type, octet_length(data)::int AS size_bytes, created_at;

-- name: GetWorkOrderIntake :one
SELECT i.work_order_id, i.workshop_id, i.odometer_km, i.fuel_level, i.warning_lights, i.belongings, i.exterior_notes, i.recorded_by, i.recorded_at, u.full_name AS recorded_by_name
FROM work_order_intake i
JOIN app_user u ON u.id = i.recorded_by
WHERE i.work_order_id = sqlc.arg(work_order_id) AND i.workshop_id = sqlc.arg(workshop_id);

-- name: GetPublicWorkOrderIntake :one
SELECT work_order_id, odometer_km, fuel_level, warning_lights, belongings, exterior_notes, recorded_at
FROM work_order_intake
WHERE work_order_id = sqlc.arg(work_order_id);

-- name: ListWorkOrderIntakePhotos :many
SELECT id, work_order_id, slot, filename, content_type, octet_length(data)::int AS size_bytes, created_at
FROM work_order_intake_photo
WHERE work_order_id = sqlc.arg(work_order_id)
ORDER BY CASE slot
    WHEN 'dashboard' THEN 1
    WHEN 'front' THEN 2
    WHEN 'rear' THEN 3
    WHEN 'left' THEN 4
    WHEN 'right' THEN 5
    ELSE 6
END;

-- name: GetWorkOrderIntakePhotoForWorkshop :one
SELECT p.id, p.filename, p.content_type, p.data, wo.branch_id
FROM work_order_intake_photo p
JOIN work_order wo ON wo.id = p.work_order_id
WHERE p.id = sqlc.arg(id) AND p.work_order_id = sqlc.arg(work_order_id) AND p.workshop_id = sqlc.arg(workshop_id);

-- name: GetPublicWorkOrderIntakePhoto :one
SELECT p.id, p.filename, p.content_type, p.data
FROM work_order_tracking_share s
JOIN work_order_intake_photo p ON p.work_order_id = s.work_order_id
WHERE s.token_hash = sqlc.arg(token_hash) AND s.expires_at > now() AND p.id = sqlc.arg(photo_id);

-- name: SetWorkOrderOdometerIfEmpty :exec
UPDATE work_order
SET odometer_km = sqlc.arg(odometer_km)
WHERE id = sqlc.arg(id) AND workshop_id = sqlc.arg(workshop_id) AND odometer_km IS NULL;
