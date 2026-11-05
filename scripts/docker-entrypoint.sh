#!/bin/sh
set -eu

echo '{"level":"info","event":"migration_started"}'
node scripts/migrate.mjs
echo '{"level":"info","event":"application_started"}'
exec node server.js
