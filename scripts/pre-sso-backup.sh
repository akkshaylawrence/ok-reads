#!/usr/bin/env bash
# Run on the host before deploying the salt-sso migration, which drops the
# better-auth tables and user.role.
set -euo pipefail

backup_dir=/srv/storage/backups/ok-reads
out="$backup_dir/pre-sso-$(date +%F-%H%M).sql.gz"
mkdir -p "$backup_dir"
docker exec ok-reads-db-1 pg_dump -U okreads okreads | gzip > "$out.partial"
mv "$out.partial" "$out"
echo "$out"
