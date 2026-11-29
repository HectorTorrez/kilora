-- +goose Up
CREATE INDEX IF NOT EXISTS work_order_workshop_status_received_idx
  ON work_order (workshop_id, status, received_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS work_order_workshop_received_idx
  ON work_order (workshop_id, received_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS history_record_vehicle_performed_idx
  ON history_record (vehicle_id, performed_on DESC, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS audit_event_workshop_id_desc_idx
  ON audit_event (workshop_id, id DESC);
CREATE INDEX IF NOT EXISTS vehicle_owner_last_activity_idx
  ON vehicle (owner_user_id, last_activity_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS auth_token_expires_at_idx
  ON auth_token (expires_at);

-- +goose Down
DROP INDEX IF EXISTS auth_token_expires_at_idx;
DROP INDEX IF EXISTS vehicle_owner_last_activity_idx;
DROP INDEX IF EXISTS audit_event_workshop_id_desc_idx;
DROP INDEX IF EXISTS history_record_vehicle_performed_idx;
DROP INDEX IF EXISTS work_order_workshop_received_idx;
DROP INDEX IF EXISTS work_order_workshop_status_received_idx;
