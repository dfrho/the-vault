#!/bin/sh
set -e
# Apply migrations before starting the server. The bootstrap admin (ADMIN_EMAIL)
# is granted access automatically on first sign-in, so no seed step is required.
echo "Running database migrations..."
npx prisma migrate deploy
echo "Starting server..."
exec "$@"
