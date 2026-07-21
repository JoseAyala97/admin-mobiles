DROP TABLE IF EXISTS inventory_movements;
ALTER TABLE phones DROP COLUMN IF EXISTS minimum_stock;
ALTER TABLE phones DROP COLUMN IF EXISTS branch_id;
DROP TABLE IF EXISTS branches;
DROP TYPE IF EXISTS movement_status;
DROP TYPE IF EXISTS movement_type;
