-- name: CreateVehicle :one
INSERT INTO vehicle (owner_user_id, created_by_workshop_id, status, plate, make, model, year, vin, body_type) VALUES (sqlc.arg(owner_user_id), sqlc.arg(created_by_workshop_id), sqlc.arg(status), sqlc.arg(plate), sqlc.arg(make), sqlc.arg(model), sqlc.arg(year), sqlc.arg(vin), sqlc.narg(body_type)) RETURNING *;

-- name: GetVehicle :one
SELECT v.* FROM vehicle v JOIN vehicle_link l ON l.vehicle_id = v.id WHERE v.id = sqlc.arg(id) AND l.workshop_id = sqlc.arg(workshop_id);

-- name: ListVehiclesByOwner :many
SELECT * FROM vehicle WHERE owner_user_id = sqlc.arg(owner_user_id) ORDER BY last_activity_at DESC;

-- name: ListVehiclesForWorkshop :many
SELECT sqlc.embed(v), c.id AS customer_id, c.full_name AS customer_name, c.phone AS customer_phone
FROM vehicle v
JOIN vehicle_link l ON l.vehicle_id = v.id
LEFT JOIN customer c ON c.id = l.customer_id
WHERE l.workshop_id = sqlc.arg(workshop_id)
  AND (sqlc.arg(include_archived)::boolean OR v.status <> 'archivado')
  AND (sqlc.arg(plate_prefix)::text = '' OR starts_with(v.plate, sqlc.arg(plate_prefix)::text))
ORDER BY v.last_activity_at DESC;

-- name: LinkVehicleToWorkshop :exec
INSERT INTO vehicle_link (vehicle_id, workshop_id) VALUES (sqlc.arg(vehicle_id), sqlc.arg(workshop_id)) ON CONFLICT DO NOTHING;

-- name: TouchVehicleActivity :execrows
UPDATE vehicle SET last_activity_at = now() WHERE id = sqlc.arg(vehicle_id) AND EXISTS (SELECT 1 FROM vehicle_link WHERE vehicle_id = vehicle.id AND workshop_id = sqlc.arg(workshop_id));

-- name: GetVehicleForOwner :one
SELECT * FROM vehicle WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id);

-- name: ListVehiclesPage :many
SELECT sqlc.embed(v), c.id AS customer_id, c.full_name AS customer_name, c.phone AS customer_phone
FROM vehicle v JOIN vehicle_link l ON l.vehicle_id = v.id
LEFT JOIN customer c ON c.id = l.customer_id
WHERE l.workshop_id = sqlc.arg(workshop_id) AND v.status <> 'archivado'
  AND (
    sqlc.narg(search)::text IS NULL
    OR regexp_replace(lower(coalesce(v.plate, '') || ' ' || v.make || ' ' || v.model || ' ' || coalesce(v.vin, '')), '[[:space:]-]', '', 'g') ILIKE sqlc.narg(search) ESCAPE '\'
    OR (c.id IS NOT NULL AND regexp_replace(lower(c.full_name || ' ' || coalesce(c.phone, '') || ' ' || coalesce(c.email::text, '')), '[[:space:]-]', '', 'g') ILIKE sqlc.narg(search) ESCAPE '\')
  )
  AND (cardinality(sqlc.arg(statuses)::text[]) = 0 OR v.status::text = ANY(sqlc.arg(statuses)::text[]))
  AND (sqlc.narg(date_from)::timestamptz IS NULL OR v.last_activity_at >= sqlc.narg(date_from)::timestamptz)
  AND (sqlc.narg(date_to)::timestamptz IS NULL OR v.last_activity_at < sqlc.narg(date_to)::timestamptz)
ORDER BY v.last_activity_at DESC, v.id DESC
LIMIT sqlc.arg(row_limit) OFFSET sqlc.arg(row_offset);

-- name: CountVehiclesByStatus :many
SELECT v.status, count(*) AS total
FROM vehicle v JOIN vehicle_link l ON l.vehicle_id = v.id
LEFT JOIN customer c ON c.id = l.customer_id
WHERE l.workshop_id = sqlc.arg(workshop_id) AND v.status <> 'archivado'
  AND (
    sqlc.narg(search)::text IS NULL
    OR regexp_replace(lower(coalesce(v.plate, '') || ' ' || v.make || ' ' || v.model || ' ' || coalesce(v.vin, '')), '[[:space:]-]', '', 'g') ILIKE sqlc.narg(search) ESCAPE '\'
    OR (c.id IS NOT NULL AND regexp_replace(lower(c.full_name || ' ' || coalesce(c.phone, '') || ' ' || coalesce(c.email::text, '')), '[[:space:]-]', '', 'g') ILIKE sqlc.narg(search) ESCAPE '\')
  )
  AND (sqlc.narg(date_from)::timestamptz IS NULL OR v.last_activity_at >= sqlc.narg(date_from)::timestamptz)
  AND (sqlc.narg(date_to)::timestamptz IS NULL OR v.last_activity_at < sqlc.narg(date_to)::timestamptz)
GROUP BY v.status;

-- name: SetOwnerVehicleBodyType :one
UPDATE vehicle SET body_type = sqlc.narg(body_type), updated_at = now() WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id) RETURNING *;

-- name: ListOwnerVehicleSummaries :many
WITH owner_vehicles AS (
  SELECT * FROM vehicle WHERE owner_user_id = sqlc.arg(owner_user_id)
),
latest_odometer AS (
  SELECT DISTINCT ON (o.vehicle_id) o.vehicle_id, o.km
  FROM odometer_reading o
  JOIN owner_vehicles ov ON ov.id = o.vehicle_id
  ORDER BY o.vehicle_id, o.read_at DESC, o.created_at DESC
),
history_counts AS (
  SELECT h.vehicle_id, count(*) AS history_count
  FROM history_record h
  JOIN owner_vehicles ov ON ov.id = h.vehicle_id
  GROUP BY h.vehicle_id
),
latest_history AS (
  SELECT DISTINCT ON (h.vehicle_id) h.vehicle_id, h.performed_on, h.summary
  FROM history_record h
  JOIN owner_vehicles ov ON ov.id = h.vehicle_id
  ORDER BY h.vehicle_id, h.performed_on DESC, h.created_at DESC, h.id DESC
)
SELECT
  v.id,
  v.plate,
  v.make,
  v.model,
  v.year,
  v.status,
  v.body_type,
  o.km AS last_odometer_km,
  coalesce(hc.history_count, 0)::bigint AS history_count,
  lh.performed_on AS last_service_performed_on,
  lh.summary AS last_service_summary
FROM owner_vehicles v
LEFT JOIN latest_odometer o ON o.vehicle_id = v.id
LEFT JOIN history_counts hc ON hc.vehicle_id = v.id
LEFT JOIN latest_history lh ON lh.vehicle_id = v.id
ORDER BY v.last_activity_at DESC, v.id DESC;

-- name: UpdateOwnerVehicle :one
UPDATE vehicle SET plate = sqlc.narg(plate), make = sqlc.arg(make), model = sqlc.arg(model), year = sqlc.narg(year), body_type = sqlc.narg(body_type), updated_at = now() WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id) RETURNING *;

-- name: OwnerVehicleHasWorkshopData :one
SELECT (
  v.created_by_workshop_id IS NOT NULL
  OR EXISTS (SELECT 1 FROM vehicle_link l WHERE l.vehicle_id = v.id)
  OR EXISTS (SELECT 1 FROM work_order wo WHERE wo.vehicle_id = v.id)
  OR EXISTS (SELECT 1 FROM history_record h WHERE h.vehicle_id = v.id AND (h.source <> 'propietario' OR h.workshop_id IS NOT NULL))
  OR EXISTS (SELECT 1 FROM odometer_reading o WHERE o.vehicle_id = v.id AND (o.source <> 'propietario' OR o.work_order_id IS NOT NULL))
  OR EXISTS (SELECT 1 FROM quote q WHERE q.vehicle_id = v.id)
  OR EXISTS (SELECT 1 FROM invitation i WHERE i.vehicle_id = v.id)
  OR EXISTS (SELECT 1 FROM recommendation r WHERE r.vehicle_id = v.id)
)::bool AS has_workshop_data
FROM vehicle v
WHERE v.id = sqlc.arg(id) AND v.owner_user_id = sqlc.arg(owner_user_id);

-- name: AllowOwnerVehicleDeletion :exec
SELECT set_config('kilora.deleting_owner_vehicle', sqlc.arg(vehicle_id)::uuid::text, true);

-- name: DeleteOwnerVehicleCorrections :exec
DELETE FROM correction c USING history_record h WHERE c.history_record_id = h.id AND h.vehicle_id = sqlc.arg(vehicle_id);

-- name: DeleteOwnerVehicleHistory :exec
DELETE FROM history_record WHERE vehicle_id = sqlc.arg(vehicle_id);

-- name: DeleteOwnerVehicleReadings :exec
DELETE FROM odometer_reading WHERE vehicle_id = sqlc.arg(vehicle_id);

-- name: DeleteOwnerVehicle :exec
DELETE FROM vehicle WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id);

-- name: DeleteOwnerEnteredReceipts :exec
DELETE FROM history_receipt hr USING history_record h WHERE hr.history_record_id = h.id AND h.vehicle_id = sqlc.arg(vehicle_id) AND h.source = 'propietario';

-- name: DeleteOwnerVehicleShares :exec
WITH reports AS (DELETE FROM vehicle_report WHERE vehicle_report.vehicle_id = sqlc.arg(vehicle_id)),
shares AS (DELETE FROM vehicle_mechanic_share WHERE vehicle_mechanic_share.vehicle_id = sqlc.arg(vehicle_id))
DELETE FROM owner_vehicle_maintenance WHERE owner_vehicle_maintenance.vehicle_id = sqlc.arg(vehicle_id);

-- name: UnlinkOwnerVehicle :exec
UPDATE vehicle SET owner_user_id = NULL, status = CASE WHEN status = 'vinculado' THEN 'provisional'::vehicle_status ELSE status END WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id);

-- name: LockVehicleForOwner :one
SELECT * FROM vehicle WHERE id = sqlc.arg(id) AND owner_user_id = sqlc.arg(owner_user_id) FOR UPDATE;
