-- +goose Up
CREATE TABLE product_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    vehicle_id uuid REFERENCES vehicle(id) ON DELETE SET NULL,
    name text NOT NULL,
    properties jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(properties) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_event_name_created_idx ON product_event (name, created_at);
CREATE INDEX product_event_user_created_idx ON product_event (user_id, created_at);

-- +goose Down
DROP TABLE product_event;
