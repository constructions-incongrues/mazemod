#!/bin/bash
set -euo pipefail

cd /var/www/html

mkdir -p src/cache src/log
chmod 777 src/cache src/log

php src/symfony propel:migrate frontend --env=dev
php src/symfony propel:data-load frontend --env=dev
php src/symfony cache:clear

exec "$@"
