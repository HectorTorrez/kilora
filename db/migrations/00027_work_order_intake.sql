-- +goose Up
CREATE TABLE work_order_intake (
    work_order_id uuid PRIMARY KEY REFERENCES work_order(id) ON DELETE CASCADE,
    workshop_id uuid NOT NULL REFERENCES workshop(id) ON DELETE CASCADE,
    odometer_km integer CHECK (odometer_km IS NULL OR odometer_km >= 0),
    fuel_level text CHECK (fuel_level IS NULL OR fuel_level IN ('vacio', 'cuarto', 'medio', 'tres_cuartos', 'lleno')),
    warning_lights text[] NOT NULL DEFAULT '{}',
    belongings text[] NOT NULL DEFAULT '{}',
    exterior_notes text,
    recorded_by uuid NOT NULL REFERENCES app_user(id),
    recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE work_order_intake_photo (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id uuid NOT NULL REFERENCES work_order_intake(work_order_id) ON DELETE CASCADE,
    workshop_id uuid NOT NULL REFERENCES workshop(id) ON DELETE CASCADE,
    slot text NOT NULL CHECK (slot IN ('dashboard', 'front', 'rear', 'left', 'right')),
    filename text NOT NULL CHECK (length(filename) BETWEEN 1 AND 180),
    content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 4194304),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (work_order_id, slot)
);

CREATE INDEX work_order_intake_photo_order_idx ON work_order_intake_photo (work_order_id);

-- +goose Down
DROP TABLE work_order_intake_photo;
DROP TABLE work_order_intake;
