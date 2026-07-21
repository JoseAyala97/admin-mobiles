ALTER TYPE phone_status ADD VALUE IF NOT EXISTS 'withdrawn';

UPDATE phones SET status = 'available' WHERE status IN ('reserved', 'repair');
UPDATE phones SET status = 'withdrawn' WHERE status = 'sold';

DELETE FROM inventory_movements WHERE type NOT IN ('income', 'outcome');

ALTER TABLE inventory_movements
  DROP COLUMN origin_branch_id,
  DROP COLUMN destination_branch_id,
  DROP COLUMN responsible,
  DROP COLUMN status;

ALTER TABLE phones
  DROP COLUMN minimum_stock,
  DROP COLUMN branch_id;

DROP TABLE branches;
