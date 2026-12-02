-- +goose Up
-- +goose StatementBegin
CREATE FUNCTION history_record_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'DELETE'
    AND OLD.source = 'propietario'
    AND OLD.workshop_id IS NULL
    AND OLD.vehicle_id::text = current_setting('kilora.deleting_owner_vehicle', true) THEN
  RETURN OLD;
 END IF;
 RAISE EXCEPTION 'No se permite modificar ni eliminar registros de %', TG_TABLE_NAME;
END;
$$;
-- +goose StatementEnd
-- +goose StatementBegin
CREATE FUNCTION correction_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'DELETE' AND EXISTS (
  SELECT 1 FROM history_record h
  WHERE h.id = OLD.history_record_id
    AND h.source = 'propietario'
    AND h.workshop_id IS NULL
    AND h.vehicle_id::text = current_setting('kilora.deleting_owner_vehicle', true)
 ) THEN
  RETURN OLD;
 END IF;
 RAISE EXCEPTION 'No se permite modificar ni eliminar registros de %', TG_TABLE_NAME;
END;
$$;
-- +goose StatementEnd
DROP TRIGGER history_record_append_only ON history_record;
CREATE TRIGGER history_record_append_only BEFORE UPDATE OR DELETE ON history_record FOR EACH ROW EXECUTE FUNCTION history_record_guard();
DROP TRIGGER correction_append_only ON correction;
CREATE TRIGGER correction_append_only BEFORE UPDATE OR DELETE ON correction FOR EACH ROW EXECUTE FUNCTION correction_guard();

-- +goose Down
DROP TRIGGER correction_append_only ON correction;
CREATE TRIGGER correction_append_only BEFORE UPDATE OR DELETE ON correction FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
DROP TRIGGER history_record_append_only ON history_record;
CREATE TRIGGER history_record_append_only BEFORE UPDATE OR DELETE ON history_record FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
DROP FUNCTION correction_guard();
DROP FUNCTION history_record_guard();
