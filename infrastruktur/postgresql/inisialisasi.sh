#!/bin/sh
set -eu

validasi_nama() {
  case "$1" in
    ''|*[!a-zA-Z0-9_]*)
      echo "Nama database atau role tidak valid." >&2
      exit 1
      ;;
  esac
}

validasi_nama "$POSTGRES_USER"
validasi_nama "$APP_DB_NAME"
validasi_nama "$APP_MIGRATOR_USER"
validasi_nama "$APP_DB_USER"
validasi_nama "$N8N_DB_NAME"
validasi_nama "$N8N_DB_USER"

if [ "$APP_DB_NAME" = "$N8N_DB_NAME" ] ||
  [ "$APP_DB_NAME" = "postgres" ] ||
  [ "$N8N_DB_NAME" = "postgres" ]; then
  echo "Database aplikasi dan n8n harus berbeda dari satu sama lain dan database sistem." >&2
  exit 1
fi

if [ "$APP_MIGRATOR_USER" = "$APP_DB_USER" ] ||
  [ "$APP_MIGRATOR_USER" = "$N8N_DB_USER" ] ||
  [ "$APP_DB_USER" = "$N8N_DB_USER" ] ||
  [ "$APP_MIGRATOR_USER" = "$POSTGRES_USER" ] ||
  [ "$APP_DB_USER" = "$POSTGRES_USER" ] ||
  [ "$N8N_DB_USER" = "$POSTGRES_USER" ]; then
  echo "Role administrator, migrator, aplikasi, dan n8n harus terpisah." >&2
  exit 1
fi

for nama in "$POSTGRES_USER" "$APP_DB_NAME" "$APP_MIGRATOR_USER" "$APP_DB_USER" "$N8N_DB_NAME" "$N8N_DB_USER"; do
  if [ "${#nama}" -gt 63 ]; then
    echo "Nama database atau role melebihi batas PostgreSQL 63 karakter." >&2
    exit 1
  fi
done

psql --username "$POSTGRES_USER" --dbname postgres \
  --set ON_ERROR_STOP=1 <<'SQL'
\getenv app_migrator_user APP_MIGRATOR_USER
\getenv app_migrator_password APP_MIGRATOR_PASSWORD
\getenv app_user APP_DB_USER
\getenv app_password APP_DB_PASSWORD
\getenv n8n_user N8N_DB_USER
\getenv n8n_password N8N_DB_PASSWORD
\getenv postgres_user POSTGRES_USER
\getenv app_database APP_DB_NAME
\getenv n8n_database N8N_DB_NAME
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'app_migrator_user', :'app_migrator_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_migrator_user') \gexec
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'app_user', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user') \gexec
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'n8n_user', :'n8n_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'n8n_user') \gexec
SELECT format('CREATE DATABASE %I OWNER %I', :'app_database', :'app_migrator_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'app_database') \gexec
SELECT format('CREATE DATABASE %I OWNER %I', :'n8n_database', :'n8n_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'n8n_database') \gexec
REVOKE CONNECT ON DATABASE postgres FROM PUBLIC;
GRANT CONNECT ON DATABASE postgres TO :"postgres_user";
REVOKE CONNECT ON DATABASE :"app_database" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"app_database" TO :"app_migrator_user", :"app_user";
REVOKE CONNECT ON DATABASE :"n8n_database" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"n8n_database" TO :"n8n_user";
SQL

psql --username "$POSTGRES_USER" --dbname "$APP_DB_NAME" \
  --set ON_ERROR_STOP=1 <<'SQL'
\getenv app_migrator_user APP_MIGRATOR_USER
\getenv app_user APP_DB_USER
\getenv app_database APP_DB_NAME
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO :"app_migrator_user";
GRANT CONNECT ON DATABASE :"app_database" TO :"app_user";
GRANT USAGE ON SCHEMA public TO :"app_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"app_migrator_user" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"app_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"app_migrator_user" IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO :"app_user";
SQL

psql --username "$POSTGRES_USER" --dbname "$N8N_DB_NAME" \
--set ON_ERROR_STOP=1 <<'SQL'
\getenv n8n_user N8N_DB_USER
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO :"n8n_user";
SQL
