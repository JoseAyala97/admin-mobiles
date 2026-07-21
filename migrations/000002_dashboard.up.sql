CREATE TYPE movement_type AS ENUM ('income', 'outcome', 'transfer', 'reservation');
CREATE TYPE movement_status AS ENUM ('completed', 'active', 'cancelled');

CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO branches (name) VALUES ('Casa Matriz');

ALTER TABLE phones
  ADD COLUMN branch_id UUID REFERENCES branches(id),
  ADD COLUMN minimum_stock INTEGER NOT NULL DEFAULT 5 CHECK (minimum_stock >= 0);

UPDATE phones SET branch_id = (SELECT id FROM branches WHERE name = 'Casa Matriz');
ALTER TABLE phones ALTER COLUMN branch_id SET NOT NULL;
CREATE INDEX phones_branch_idx ON phones(branch_id);

CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_id UUID NOT NULL REFERENCES phones(id) ON DELETE CASCADE,
  type movement_type NOT NULL,
  origin_branch_id UUID REFERENCES branches(id),
  destination_branch_id UUID REFERENCES branches(id),
  reference VARCHAR(160) NOT NULL DEFAULT '',
  responsible VARCHAR(120) NOT NULL DEFAULT 'Operador',
  status movement_status NOT NULL DEFAULT 'completed',
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX inventory_movements_occurred_idx ON inventory_movements(occurred_at DESC);
CREATE INDEX inventory_movements_phone_idx ON inventory_movements(phone_id);

INSERT INTO inventory_movements (phone_id, type, destination_branch_id, reference, occurred_at)
SELECT id, 'income', branch_id, 'Inventario inicial', created_at FROM phones;
