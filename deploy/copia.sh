#!/bin/sh
# Copia de seguridad de la base de datos en deploy/copias. La lanza cada día el servicio «copias».
set -eu
umask 077
# La página de privacidad promete que las copias duran 30 días como mucho.
find /copias -name 'pokehub-*' -mtime +28 -delete
file="/copias/pokehub-$(date -u +%Y%m%d-%H%M%S).dump"
# Con otro nombre hasta que termina: una copia a medias no debe parecer buena.
pg_dump --format=custom --no-owner --file="$file.parcial"
pg_restore --list "$file.parcial" >/dev/null
mv "$file.parcial" "$file"
echo "Copia hecha: $file"
