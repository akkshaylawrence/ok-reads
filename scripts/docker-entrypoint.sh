#!/bin/sh
set -eu

echo '{"level":"info","event":"migration_started"}'
./node_modules/.bin/tsx scripts/migrate.ts
echo '{"level":"info","event":"application_started"}'
exec node server.js
