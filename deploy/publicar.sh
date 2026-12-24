#!/bin/sh
# Pone en marcha la versión que hay en esta carpeta:  git pull && ./deploy/publicar.sh
# Antes hace una copia de seguridad. Si la versión nueva no arranca, vuelve sola a la anterior.
#   ./deploy/publicar.sh --volver 0.0.38   vuelve a una versión ya publicada, sin compilar nada
set -eu
cd "$(dirname "$0")"

previous="$(cat .version 2>/dev/null || true)"
if [ "${1:-}" = --volver ]; then
  VERSION="${2:?di a qué versión: ./publicar.sh --volver 0.0.38}"
  docker image inspect "pokehub:$VERSION" >/dev/null
else
  VERSION="$(sed -n 's/^  "version": "\(.*\)",$/\1/p' ../package.json)"
  [ "$VERSION" != "$previous" ] || echo "Se vuelve a compilar la $VERSION."
fi
export VERSION

[ "${1:-}" = --volver ] || docker compose build app
if [ -n "$previous" ]; then
  docker compose up -d --no-build --wait db
  docker compose run --rm --no-deps --entrypoint 'sh /copia.sh' copias
fi

if docker compose up -d --no-build --wait --wait-timeout 120; then
  echo "$VERSION" >.version
  echo "En marcha la $VERSION."
  exit 0
fi

docker compose logs --tail 30 app >&2
if [ -n "$previous" ] && [ "$previous" != "$VERSION" ]; then
  echo "La $VERSION no arranca. Vuelvo a la $previous." >&2
  VERSION="$previous" docker compose up -d --no-build --wait
fi
exit 1
