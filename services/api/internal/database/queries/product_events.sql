-- name: CreateProductEvent :exec
INSERT INTO product_event (user_id, vehicle_id, name, properties) VALUES (sqlc.arg(user_id), sqlc.narg(vehicle_id), sqlc.arg(name), sqlc.arg(properties));
