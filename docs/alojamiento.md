# Alojar PokeHub

Todo está preparado para ponerla en internet, pero **no está publicada**. Antes hay que decidir tres cosas:

1. **El nombre.** «PokeHub» es provisional. Cambiarlo después de abrir obliga a cambiar el dominio, y quien tenga la app instalada tendría que instalarla otra vez.
2. **Dónde.** Más abajo están las opciones.
3. **Quién responde de los datos.** La página de privacidad necesita un nombre y un correo de contacto.

## Dónde

Precios consultados el 24 de diciembre de 2026, sin IVA. Aparte va el dominio, que se paga por años.

| Opción                                                                              | Al mes                                                                          | A favor                                                                         | En contra                                                                                                                                               |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[Hetzner](https://costgoat.com/pricing/hetzner), un servidor CX23** (recomendada) | Unos 7 €: 5,49 € el servidor, 0,50 € la dirección IPv4 y un 20 % más por copias | Precio fijo, datos en Alemania o Finlandia, y es justo lo que monta `deploy/`   | El sistema del servidor hay que mantenerlo al día (se puede dejar automático)                                                                           |
| **[Render](https://render.com/pricing.md)**                                         | Unos 13 $: 7 $ la app y 6 $ la base de datos, más 0,30 $ por GB                 | Sin servidor que mantener, y se puede volver a un momento de los últimos 3 días | Cuesta el doble. La opción gratis no sirve: se duerme a los 15 minutos, no deja mandar correos y [borra la base de datos](https://render.com/docs/free) |
| **[Railway](https://docs.railway.com/pricing/plans)**                               | Desde 20 $                                                                      | Lo más cómodo                                                                   | El plan de 5 $ no sirve tal cual: [no deja mandar correos por SMTP](https://docs.railway.com/networking/outbound-networking)                            |

La app gasta poco: en la prueba, unos 55 MB de memoria ella y 90 MB la base de datos.

Para los correos (confirmar la cuenta y recuperar la contraseña) hace falta un servicio de envío. [Brevo](https://help.brevo.com/hc/en-us/articles/208580669) tiene un plan gratis de 300 al día. Usa el **puerto 587**: Hetzner [bloquea el 25 y el 465](https://dev.to/mizouzie/send-smtp-mail-from-hetzner-server-with-firewall-p7p) de entrada.

## Probar el montaje en tu ordenador

Con Docker, igual que en el servidor y sin dominio:

```sh
cp deploy/.env.example deploy/.env   # y rellénalo; deja DOMAIN=localhost
./deploy/publicar.sh
```

Se abre en <https://localhost>. El navegador avisa del certificado porque es de prueba.

## Publicar en un servidor

1. Crea el servidor con Ubuntu 24.04 y tu clave SSH, y activa sus copias. En su cortafuegos deja abiertos solo los puertos 22, 80 y 443.
2. Instala [Docker](https://docs.docker.com/engine/install/ubuntu/) y deja las actualizaciones de seguridad en automático (`unattended-upgrades`). Entra por SSH solo con clave, sin contraseña.
3. Apunta el dominio al servidor (registros A y AAAA).
4. En el servicio de correo, verifica el dominio con los registros SPF, DKIM y DMARC que te dé. Sin ellos los correos acaban en spam.
5. Descarga el repositorio, copia `deploy/.env.example` a `deploy/.env`, rellénalo y protégelo con `chmod 600 deploy/.env`. Guarda otra copia de ese archivo en un gestor de contraseñas.
6. `./deploy/publicar.sh`. El certificado de https se consigue y se renueva solo.

Solo Caddy se ve desde internet. La base de datos no tiene ningún puerto abierto ni salida a internet, y la app corre sin privilegios y sin poder cambiar sus archivos.

### Publicar una versión nueva

```sh
git pull
./deploy/publicar.sh
```

Hace una copia de la base de datos antes de cambiar nada y, si la versión nueva no arranca, vuelve sola a la anterior.

### Volver a la versión anterior

```sh
./deploy/publicar.sh --volver 0.0.38
```

Vale con cualquier versión que se haya publicado en ese servidor. Las migraciones solo añaden cosas, así que una versión anterior entiende la base de datos de la nueva. Si algún día una migración borra o cambia algo, habrá que decirlo en el CHANGELOG, y para volver habrá que restaurar la copia.

## Copias de seguridad

El servicio `copias` guarda una al día en `deploy/copias` y borra las viejas antes de los 30 días que promete la página de privacidad.

- **Llévalas también fuera del servidor**: si se pierde la máquina, se pierden con ella. Las copias del propio Hetzner cubren eso.
- Llevan datos personales: no las dejes en un sitio público ni las mandes por correo.
- **Comprueba una de vez en cuando.** Esto la carga aparte, cuenta lo que trae y la quita, sin tocar nada:

```sh
./deploy/restaurar.sh --probar copias/pokehub-20261224-194331.dump
```

Sin `--probar`, la pone en marcha. La base de datos que había se guarda como `pokehub_antes` por si hay que volver; bórrala cuando ya no haga falta. Al restaurar vuelven las cuentas que se borraron después de esa copia: hay que borrarlas otra vez.

## Un sitio aparte para probar

Las versiones nuevas se prueban primero en otra dirección (por ejemplo, `pruebas.` y el dominio), en **otro servidor** con su propio `deploy/.env`: otras claves, otra base de datos y cuentas inventadas. Nunca con una copia de la base de datos real. Hetzner cobra por horas, así que se puede crear para probar y borrarlo después. Para la mayoría de los cambios basta con el montaje en tu ordenador.

## Vigilancia

- **Errores y ataques**: con `ALERT_EMAIL`, la app manda un correo si hay errores del servidor o más de 50 intentos sospechosos en una hora. Como mucho, uno por hora.
- **Que la web esté en pie**: si se cae entera no puede avisar ella. Hace falta un servicio de fuera que pida `/api/v1/health` cada pocos minutos.
- **El registro**: `docker compose -f deploy/compose.yaml logs app`. Lo que puede ser un ataque lleva `"security"`.

## Marcas e imágenes

Las fotos de las cartas vienen de TCGdex y los iconos, de Limitless. Pokémon y sus cartas son marcas de sus dueños, y la app no tiene relación con ellos. Al elegir el nombre conviene evitar los suyos: ya hay apps que se llaman PokeHub.

## Comprobado

El 24 de diciembre de 2026, con este mismo montaje en Docker y `DOMAIN=localhost`:

- Crear una cuenta con el correo de confirmación llegado por SMTP a un servidor de prueba, entrar y abrir todas las secciones por https.
- Hacer una copia, borrar la cuenta y sus partidas, y recuperarlas con `restaurar.sh`. Con una copia rota, la base de datos se queda como estaba.
- Publicar a propósito una versión que no arranca: vuelve sola a la anterior.
- Que el navegador la da por instalable, sin errores en su manifiesto.

Falta por comprobar, porque necesita el servidor de verdad: el certificado público, el envío con el servicio de correo elegido y la instalación en un móvil.
