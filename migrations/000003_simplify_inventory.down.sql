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

ALTER TABLE inventory_movements
  ADD COLUMN origin_branch_id UUID REFERENCES branches(id),
  ADD COLUMN destination_branch_id UUID REFERENCES branches(id),
  ADD COLUMN responsible VARCHAR(120) NOT NULL DEFAULT 'Operador',
  ADD COLUMN status movement_status NOT NULL DEFAULT 'completed';

UPDATE inventory_movements m
SET destination_branch_id = p.branch_id
FROM phones p
WHERE m.phone_id = p.id AND m.type = 'income';

UPDATE inventory_movements m
SET origin_branch_id = p.branch_id
FROM phones p
WHERE m.phone_id = p.id AND m.type = 'outcome';
