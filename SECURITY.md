# Seguridad

## Avisar de un fallo

Si encuentras un fallo de seguridad, **no abras un issue público**. Avisa en privado desde la pestaña _Security_ del repositorio, con _Report a vulnerability_. Cuenta qué has visto, cómo repetirlo y qué se podría hacer con ello.

Recibirás una respuesta en unos días. El fallo se hará público cuando esté corregido, y saldrá tu nombre si quieres.

Prueba solo con cuentas tuyas y en una copia local (`pnpm dev`): no mires ni cambies datos de otras personas ni intentes tumbar el servicio.

## Versiones

Solo se corrige la última versión. Una dependencia con una vulnerabilidad alta o crítica no deja pasar la CI, y se actualiza en 7 días como mucho; las demás, en 30.

## Cómo se protege la app

El modelo de amenazas, la revisión con OWASP y lo que queda pendiente están en [docs/seguridad.md](docs/seguridad.md).
