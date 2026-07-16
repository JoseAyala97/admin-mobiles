CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TYPE phone_status AS ENUM ('available', 'reserved', 'sold', 'repair');
CREATE TABLE phones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand VARCHAR(80) NOT NULL,
  model VARCHAR(120) NOT NULL,
  imei CHAR(15) NOT NULL UNIQUE CHECK (imei ~ '^[0-9]{15}$'),
  color VARCHAR(60) NOT NULL DEFAULT '',
  storage_gb INTEGER NOT NULL CHECK (storage_gb > 0),
  purchase_price BIGINT NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  sale_price BIGINT NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  status phone_status NOT NULL DEFAULT 'available',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX phones_search_idx ON phones USING gin (to_tsvector('simple', brand || ' ' || model || ' ' || imei));
CREATE INDEX phones_status_idx ON phones(status);

