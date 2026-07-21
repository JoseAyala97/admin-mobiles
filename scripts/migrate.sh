#!/bin/sh
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(6) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (version)
SELECT '000001' WHERE to_regclass('public.phones') IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO schema_migrations (version)
SELECT '000002' WHERE to_regclass('public.inventory_movements') IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO schema_migrations (version)
SELECT '000003'
WHERE to_regclass('public.inventory_movements') IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'phones' AND column_name = 'branch_id'
  )
  AND EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'phone_status' AND e.enumlabel = 'withdrawn'
  )
ON CONFLICT DO NOTHING;
SQL

for migration in /migrations/*.up.sql; do
  version=$(basename "$migration" | cut -d_ -f1)
  applied=$(psql "$DATABASE_URL" -Atqc "SELECT 1 FROM schema_migrations WHERE version = '$version'")
  if [ "$applied" = "1" ]; then
    continue
  fi

  echo "Applying migration $version"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "INSERT INTO schema_migrations (version) VALUES ('$version')"
done
