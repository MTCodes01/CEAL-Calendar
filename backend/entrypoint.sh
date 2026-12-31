#!/bin/bash

# Exit on error
set -e

echo "Waiting for PostgreSQL..."
while ! nc -z $POSTGRES_HOST $POSTGRES_PORT; do
  sleep 0.1
done
echo "PostgreSQL started"

# If the command is to start the server, run migrations & static collection once
if [[ "$1" == *"gunicorn"* ]] || [[ "$1" == *"runserver"* ]]; then
    echo "Running migrations..."
    python manage.py migrate --noinput

    if [ "${CREATE_SUPERUSER:-true}" = "true" ]; then
        python manage.py shell -c "
import logging
from django.conf import settings
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(email='admin@ceal.com').exists():
    User.objects.create_superuser('admin', 'admin@ceal.com', 'adminpassword')
    print('Superuser created: admin@ceal.com/adminpassword')
if settings.DEBUG:
    logging.getLogger('django').warning('WARNING: Running with DEBUG=True. Set DEBUG=False for production!')
" || true
    fi

    echo "Collecting static files..."
    python manage.py collectstatic --noinput || true
fi

# Execute the passed command
exec "$@"
