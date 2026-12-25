# Seguridad de PokeHub

Revisión del 24 de diciembre de 2026 con [OWASP Top 10:2025](https://owasp.org/Top10/2025/) y [OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/). Se repite antes de abrir la app a más gente y cuando cambien las cuentas, los permisos o el alojamiento.

## Qué se protege

1. Las cuentas: correos, contraseñas y sesiones.
2. Los datos privados: partidas con su log, nombres de rivales, notas, colección y amistades.
3. Que la app funcione para todos.

## Quién podría atacar y cómo

| Quién                       | Qué intentaría                                                             | Qué lo frena                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Alguien sin cuenta          | Probar contraseñas robadas de otras webs                                   | Límites de intentos por correo y por red, contraseñas filtradas rechazadas, aviso por correo de cada cambio                     |
| Alguien sin cuenta          | Saber quién está registrado                                                | Entrar, registrarse y recuperar responden igual exista o no el correo                                                           |
| Alguien sin cuenta          | Quedarse con el correo de otra persona                                     | Sin confirmar no se entra, y las cuentas sin confirmar se borran en un día                                                      |
| Otra persona con cuenta     | Leer o cambiar datos ajenos cambiando un id                                | El dueño sale siempre de la sesión y es parte de la clave de cada tabla                                                         |
| Otra persona con cuenta     | Ver lo que alguien no comparte, o seguir viéndolo tras un bloqueo          | El permiso se comprueba en la API en cada petición; lo que no se comparte ni se consulta                                        |
| Quien ve una repetición     | Saber contra quién se jugó                                                 | La API cambia el nombre del rival en el log antes de enviarlo, y no envía las notas. Las repeticiones empiezan en privado       |
| Otra persona con cuenta     | Meter código en un nombre, una nota o un mazo                              | React lo pinta como texto, no hay HTML sin tratar y la CSP solo deja ejecutar código propio                                     |
| Otra persona con cuenta     | Llenar el disco o la memoria                                               | Tamaño máximo por campo, por petición y por cuenta, y límite de peticiones                                                      |
| Otra página web             | Hacer cambios con la sesión de quien la visita, o meter la app en un marco | Origen comprobado en todos los cambios, cookie `SameSite=Lax` y `HttpOnly`, sin CORS y `frame-ancestors 'none'`                 |
| Quien robe la base de datos | Entrar en cuentas                                                          | Contraseñas con scrypt, códigos de los correos resumidos y sesiones que no valen sin `AUTH_SECRET`                              |
| Un paquete de npm malicioso | Ejecutar código al instalarlo o en la app                                  | Versiones fijadas, solo paquetes permitidos ejecutan código al instalarse, `pnpm audit` en la CI y acciones fijadas a un commit |

## OWASP Top 10:2025

| Categoría                     | Comprobado                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A01 Control de acceso         | Todo lo de `/me` exige sesión con una sola comprobación para el grupo. Un test recorre **todas** las rutas y falla si aparece una abierta que no esté en su lista. Otros prueban, tabla a tabla, que una cuenta no lee, borra ni pisa lo de otra, y qué ve cada quien en un perfil                                    |
| A02 Configuración             | Cabeceras con CSP estricta, HSTS en producción, sin CORS, sin descripción de la API en producción. La API no arranca en producción sin base de datos, secreto, correo y https                                                                                                                                         |
| A03 Cadena de suministro      | `pnpm-lock.yaml` obligatorio, `pnpm audit` sin avisos, scripts de instalación solo para los paquetes permitidos y acciones de GitHub fijadas a un commit                                                                                                                                                              |
| A04 Criptografía              | Contraseñas con scrypt, códigos de un solo uso resumidos, cookies firmadas y `Secure` con https. Los códigos de los enlaces van detrás de `#`, que no llega a ningún registro                                                                                                                                         |
| A05 Inyección                 | Consultas con Drizzle y parámetros, datos comprobados con Zod, sin `dangerouslySetInnerHTML` ni `eval`. Los nombres de los iconos y los ids de las cartas tienen un formato cerrado antes de ir en una dirección                                                                                                      |
| A06 Diseño                    | Este modelo de amenazas, privado por defecto, contraseña otra vez para borrar la cuenta y límites por cuenta                                                                                                                                                                                                          |
| A07 Autenticación             | Correo confirmado, contraseñas de 10 caracteres o más y no filtradas, límites de intentos, sesiones que caducan y se cierran al cambiar la contraseña, y aviso por correo                                                                                                                                             |
| A08 Integridad                | Las copias que se restauran pasan por las mismas comprobaciones que cualquier cambio. Los scripts son propios: no se carga ninguno de fuera                                                                                                                                                                           |
| A09 Registro y avisos         | Contraseñas equivocadas, códigos no válidos, orígenes ajenos, límites pasados, cambios de contraseña y cuentas borradas quedan en el registro, sin correos, contraseñas ni direcciones (la red sale como un código). Hay un test de ello. Con `ALERT_EMAIL`, un correo avisa de errores y de muchos intentos seguidos |
| A10 Condiciones excepcionales | Un fallo inesperado da un 500 sin detalles. Los cambios van en transacciones: o todo o nada. La web avisa si algo no se ha guardado                                                                                                                                                                                   |

## Lo que se ha corregido en esta revisión

- Detrás de un proxy, la API se creía cualquier dirección escrita en `X-Forwarded-For`, y con eso se saltaban los límites de intentos. Ahora solo cuenta lo que añaden los proxies de confianza (`TRUST_PROXY`).
- En IPv6, cambiar de dirección dentro de la misma red daba intentos nuevos. Ahora cuenta la red.
- Una cuenta podía guardar gigas de logs. Ahora hay un máximo por cuenta.
- Las cuentas sin confirmar, y las sesiones y los códigos caducados, se quedaban para siempre.
- Un cambio de contraseña no avisaba a su dueño.
- No había registro de lo que puede ser un ataque.
- Con `smtp://`, la contraseña del correo podía salir sin cifrar si alguien en medio quitaba el cifrado. Ahora se exige.

## ASVS

Se ha repasado el nivel 1 en lo que toca a esta app, sin encontrar nada sin cubrir. En cuentas, sesiones y acceso se ha revisado también el nivel 2, y **quedan pendientes**:

- **Segundo factor** (código de una app o passkey). Better Auth lo trae; hay que decidir si se ofrece.
- **Ver las sesiones abiertas y cerrar una suelta.** Hoy se pueden cerrar todas a la vez, y salen en _Descargar mis datos_.

Y hay dos decisiones a propósito:

- Una sesión dura 30 días desde la última vez que se usa, sin un máximo total: es una app de aficionados y volver a entrar cada poco invita a usar contraseñas peores.
- Si el servicio de contraseñas filtradas no contesta, la contraseña se acepta: no puede dejar a nadie sin registrarse.

## Cómo se ha comprobado

- Tests de la API (`apps/api/test`), también contra un PostgreSQL de verdad en la CI.
- [CodeQL](https://codeql.github.com) con las reglas `security-extended`: cuatro avisos, revisados uno a uno, y ninguno era un fallo. Dos se han quitado cambiando el código; quedan un test y el SHA-1 que pide Have I Been Pwned, que no se usa para guardar contraseñas. Desde ahora corre en cada pull request.
- [gitleaks](https://github.com/gitleaks/gitleaks) sobre todo el historial de Git: ningún secreto.
- `pnpm audit`: ninguna vulnerabilidad conocida.

No es una auditoría externa: la ha hecho quien ha escrito el código.
