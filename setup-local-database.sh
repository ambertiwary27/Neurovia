#!/usr/bin/env bash
set -euo pipefail
# The active database is Supabase. Never provision or migrate the old Sites D1 database.
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo 'Created .env.local. Enter the approved Supabase settings locally, save, and rerun.'
  exit 1
fi
npm run test:db
