-- +goose Up
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS customer_workshop_lower_name_idx
  ON customer (workshop_id, lower(full_name), id);

CREATE INDEX IF NOT EXISTS odometer_reading_vehicle_latest_idx
  ON odometer_reading (vehicle_id, read_at DESC, created_at DESC) INCLUDE (km);

CREATE INDEX IF NOT EXISTS quote_workshop_counter_idx
  ON quote (workshop_id, created_at DESC, number DESC)
  WHERE work_order_id IS NULL OR converted_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS work_order_workshop_branch_received_idx
  ON work_order (workshop_id, branch_id, received_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS vehicle_link_customer_vehicle_idx
  ON vehicle_link (customer_id, vehicle_id);

CREATE INDEX IF NOT EXISTS membership_user_workshop_idx
  ON membership (user_id, workshop_id) INCLUDE (branch_id, role);

CREATE INDEX IF NOT EXISTS recommendation_workshop_status_due_idx
  ON recommendation (workshop_id, status, due_date, created_at DESC);

CREATE INDEX IF NOT EXISTS correction_history_created_idx
  ON correction (history_record_id, created_at DESC);

CREATE INDEX IF NOT EXISTS vehicle_report_active_idx
  ON vehicle_report (vehicle_id, created_at DESC)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS customer_search_trgm_idx
  ON customer USING gin (
    regexp_replace(lower(full_name || ' ' || coalesce(phone, '') || ' ' || coalesce(email::text, '')), '[[:space:]-]', '', 'g') gin_trgm_ops
  );

CREATE INDEX IF NOT EXISTS vehicle_search_trgm_idx
  ON vehicle USING gin (
    regexp_replace(lower(coalesce(plate, '') || ' ' || make || ' ' || model || ' ' || coalesce(vin, '')), '[[:space:]-]', '', 'g') gin_trgm_ops
  );

CREATE INDEX IF NOT EXISTS work_order_reason_trgm_idx
  ON work_order USING gin (lower(reason) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS quote_customer_name_trgm_idx
  ON quote USING gin (lower(customer_name) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS quote_vehicle_plate_trgm_idx
  ON quote USING gin (lower(vehicle_plate) gin_trgm_ops)
  WHERE vehicle_plate IS NOT NULL;

DROP INDEX IF EXISTS vehicle_owner_user_id_idx;
DROP INDEX IF EXISTS history_record_vehicle_id_idx;

-- +goose Down
CREATE INDEX IF NOT EXISTS history_record_vehicle_id_idx ON history_record (vehicle_id);
CREATE INDEX IF NOT EXISTS vehicle_owner_user_id_idx ON vehicle (owner_user_id);

DROP INDEX IF EXISTS quote_vehicle_plate_trgm_idx;
DROP INDEX IF EXISTS quote_customer_name_trgm_idx;
DROP INDEX IF EXISTS work_order_reason_trgm_idx;
DROP INDEX IF EXISTS vehicle_search_trgm_idx;
DROP INDEX IF EXISTS customer_search_trgm_idx;
DROP INDEX IF EXISTS vehicle_report_active_idx;
DROP INDEX IF EXISTS correction_history_created_idx;
DROP INDEX IF EXISTS recommendation_workshop_status_due_idx;
DROP INDEX IF EXISTS membership_user_workshop_idx;
DROP INDEX IF EXISTS vehicle_link_customer_vehicle_idx;
DROP INDEX IF EXISTS work_order_workshop_branch_received_idx;
DROP INDEX IF EXISTS quote_workshop_counter_idx;
DROP INDEX IF EXISTS odometer_reading_vehicle_latest_idx;
DROP INDEX IF EXISTS customer_workshop_lower_name_idx;
