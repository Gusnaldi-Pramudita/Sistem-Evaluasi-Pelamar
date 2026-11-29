#!/bin/sh
set -eu
umask 077

direktori_skrip=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
akar_proyek=$(CDPATH= cd -- "$direktori_skrip/../.." && pwd)
tujuan_utama=${1:-"$HOME/seleva-cadangan"}
waktu_utc=$(date -u +%Y%m%dT%H%M%SZ)

mkdir -p "$tujuan_utama"
tujuan_utama=$(CDPATH= cd -- "$tujuan_utama" && pwd)
tujuan="$tujuan_utama/$waktu_utc"
mkdir "$tujuan"
cd "$akar_proyek"

mkdir "$tujuan/konfigurasi"
cp .env.example compose.yaml Dockerfile "$tujuan/konfigurasi/"
cp prisma/schema.prisma "$tujuan/konfigurasi/"
cp -R prisma/migrations "$tujuan/konfigurasi/"
cp -R automasi/n8n/workflow "$tujuan/konfigurasi/"

docker compose exec -T basis-data sh -c \
  'pg_dump -U "$POSTGRES_USER" --dbname "$APP_DB_NAME" --format=custom' \
  > "$tujuan/evaluasi_pelamar.dump"
docker compose exec -T basis-data sh -c \
  'pg_dump -U "$POSTGRES_USER" --dbname "$N8N_DB_NAME" --format=custom' \
  > "$tujuan/automasi_n8n.dump"

docker run --rm \
  --mount type=volume,source=volume-automasi,target=/sumber,readonly \
  --mount "type=bind,source=$tujuan,target=/cadangan" \
  alpine:3.22.1 tar -czf /cadangan/volume-automasi.tar.gz -C /sumber .
docker run --rm \
  --mount type=volume,source=volume-dokumen-pelamar,target=/sumber,readonly \
  --mount "type=bind,source=$tujuan,target=/cadangan" \
  alpine:3.22.1 tar -czf /cadangan/volume-dokumen-pelamar.tar.gz -C /sumber .

for berkas in "$tujuan"/*; do
  if [ ! -s "$berkas" ]; then
    echo "Backup tidak lengkap: $(basename "$berkas") kosong." >&2
    exit 1
  fi
done

printf 'Backup dibuat di %s\n' "$tujuan"
printf 'Snapshot konfigurasi dan workflow disertakan; rahasia .env tidak disalin.\n'
printf 'N8N_ENCRYPTION_KEY harus dicadangkan terpisah melalui secret manager terenkripsi.\n'
