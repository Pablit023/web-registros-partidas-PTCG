#!/bin/sh
# Restaura una copia de seguridad.
#   ./restaurar.sh --probar copias/pokehub-….dump   la carga aparte, cuenta lo que trae y la quita
#   ./restaurar.sh copias/pokehub-….dump            la pone en marcha en lugar de la base actual
# Las copias se leen de deploy/copias: si traes una de fuera, déjala ahí.
# La base de datos actual no se toca hasta que la copia ha cargado entera, y después se guarda con el
# nombre pokehub_antes por si hay que volver.
set -eu
cd "$(dirname "$0")"
VERSION="$(cat .version)"
export VERSION

test=no
if [ "${1:-}" = --probar ]; then
  test=yes
  shift
fi
file="${1:?di qué copia: ./restaurar.sh [--probar] copias/pokehub-….dump}"
file="/copias/$(basename "$file")"

sql() { docker compose exec -T db psql -v ON_ERROR_STOP=1 -qAt -U pokehub -d "$1" -c "$2"; }

sql postgres 'DROP DATABASE IF EXISTS pokehub_nueva'
sql postgres 'CREATE DATABASE pokehub_nueva'
docker compose exec -T copias pg_restore --exit-on-error --single-transaction --no-owner \
  -d pokehub_nueva "$file"
echo "La copia ha cargado bien. Cuentas: $(sql pokehub_nueva 'SELECT count(*) FROM users'), partidas: $(sql pokehub_nueva 'SELECT count(*) FROM games')."

if [ "$test" = yes ]; then
  sql postgres 'DROP DATABASE pokehub_nueva'
  exit 0
fi

docker compose stop app copias
sql postgres 'DROP DATABASE IF EXISTS pokehub_antes'
sql postgres 'ALTER DATABASE pokehub RENAME TO pokehub_antes'
sql postgres 'ALTER DATABASE pokehub_nueva RENAME TO pokehub'
docker compose up -d --no-build --wait app copias
echo 'Restaurada. Cuando compruebes que todo está bien, borra la anterior:'
echo "  docker compose exec db dropdb -U pokehub pokehub_antes"
