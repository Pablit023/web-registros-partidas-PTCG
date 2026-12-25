# 🃏 PokeHub

Tu sitio para todo lo de Pokémon TCG. Registra y analiza tus partidas de **Pokémon TCG Live**: importas tu mazo, eliges tus premios al empezar, pegas el log al terminar y la app detecta contra qué mazo has jugado y te enseña tus porcentajes de victoria.

> [!NOTE]
> Tus datos van en tu cuenta, así que los tienes en cualquier dispositivo. En cada navegador queda además una copia para que vaya rápido, que se borra al salir de la cuenta.

## 📑 Contenido

- **[Qué hace](#-qué-hace)**
- **[Cómo funciona una partida](#-cómo-funciona-una-partida)**
- **[Detección del mazo rival](#-detección-del-mazo-rival)**
- **[Tecnología](#-tecnología)**
- **[Puesta en marcha](#-puesta-en-marcha)**
- **[Alojamiento](#️-alojamiento)**
- **[Tests y comprobaciones](#-tests-y-comprobaciones)**
- **[Idiomas](#-idiomas)**
- **[Estructura del proyecto](#-estructura-del-proyecto)**
- **[Seguridad](#-seguridad)**

## 📦 Qué hace

| Pantalla            | Para qué                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inicio              | Las cinco áreas de la app, tus últimas partidas y tu mazo actual. Las áreas están siempre arriba (abajo en el móvil) y, dentro de cada una, solo salen sus páginas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Historial           | Tus partidas normales (o las de torneo, o todas), con los Pokémon principales de tu mazo y del rival como iconos (los de Limitless), filtros por resultado, por tu mazo y por mazo rival y búsqueda por rival, mazo o notas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Repeticiones        | Un reproductor de tus partidas con log de TCG Live y de las que comparten tus amigos. El tablero avanza jugada a jugada (Activo, Banca, daño, Energías, estadio, Premios, mano y descarte), solo o a mano, con la velocidad que elijas, y puedes ir a un turno, a una jugada o a los momentos clave. El log no lo cuenta todo: la mano del rival solo se ve si se revela, y lo que no se puede saber no se inventa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Nueva partida       | Eliges el mazo (el actual por defecto) y tus 6 cartas de Premio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Partida             | Pegas el log y se rellenan el resultado, el rival, su mazo, quién empezó, los turnos, cómo terminó y los premios que cogiste. Todo se puede corregir, y añadir notas y fecha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Estadísticas        | % de victorias total, en las últimas 10, la racha actual y la mejor racha de victorias (un empate corta la racha), una gráfica del % de victorias en el tiempo (acumulado y en las últimas 10, general o de un mazo), una matriz de enfrentamientos (cada uno de tus mazos contra cada mazo rival; al pulsar un cruce se abren esas partidas), contra cada mazo rival, con cada uno de tus mazos según quién empieza (también por mazo propio y por mazo rival, con cuántas veces empiezas y cuántas partidas no tienen el dato), y cuántas detecciones no tuviste que corregir                                                                                                                                                                                                                                                                                                                                                                                           |
| Buscar cartas       | Todas las cartas en papel, de [TCGdex](https://tcgdex.dev). Se empieza por las expansiones, agrupadas por bloques, y dentro de cada una están sus cartas. También se busca por nombre en el idioma de la app o en inglés, número o expansión, con filtros por expansión, tipo y rareza. La ficha enseña la foto grande, sus datos y el precio de Cardmarket en euros con su fecha, y enlaza a la carta en Cardmarket. La lista se guarda tres días en el navegador y las fichas, 12 horas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Colección           | Tus cartas en papel: cuántas tienes de cada una, con su variante, idioma y estado. Se añaden con + desde la búsqueda o desde la ficha de la carta. Con _Añadir varias_ se añaden muchas de golpe: una expansión entera, las que marques en ella o por sus números (`1-20, 45`), o una lista pegada, como la de un mazo de TCG Live. Enseña cuántas llevas de cada expansión y, si se lo pides, su valor aproximado. En _Mis mazos_ cada mazo dice qué cartas te faltan en papel. Solo la ves tú                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Wants               | Las cartas que buscas, con cuántas quieres, una nota, su precio y el enlace a Cardmarket. Se añaden con ♡ desde la búsqueda, la ficha o la colección, o de una vez con las que le faltan a un mazo. Al añadir a la colección una carta que buscabas, se ofrece quitarla. Pueden salir en tu perfil si quieres                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Imágenes            | Una imagen PNG con las cartas que elijas, de la búsqueda, de un mazo, de tu colección o de tus wants. Se cambian las copias, el orden, las columnas y el título, y se guarda o se comparte. Se hace en el navegador, sin subir nada                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Proxies             | Hojas A4 con 9 cartas de 63 × 88 mm para probar mazos, con la marca «PROXY», líneas de corte y separación opcional. Se eligen como en _Imágenes_ (de un mazo, también solo las que te faltan) y se imprimen o se guardan como PDF desde el navegador, a escala 100 %                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Mi perfil           | Tu página para los demás (`/u/tu-nombre`). El mazo actual sale en una imagen con sus cartas. Eliges quién ve tu historial de partidas, tus repeticiones, tu mazo actual y tus wants: solo tú, tus amigos o cualquiera. Todo empieza en privado y puedes mirarlo como lo ve otra persona. En el historial nunca salen el nombre del rival, el log ni las notas. En las repeticiones se ven tus cartas, incluida la mano, pero no el nombre del rival                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Amigos              | Personas con cuenta en la app: buscarlas por su nombre de usuario, mandar, aceptar, rechazar o cancelar solicitudes, dejar de ser amigos y bloquear. También eliges si los demás te pueden encontrar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Rivales             | Tus notas privadas sobre las personas con las que juegas, tengan cuenta o no. Una ficha por cada persona con la que has jugado (se crea sola al guardar una partida con el nombre del rival) y otra para ti; la lista enseña la tuya, la de tus favoritos y las de las personas contra las que has jugado más de una vez, y puede filtrarse para ver solo a tus favoritos (★), que se marcan desde su ficha o escribiendo su nombre. Tiene un buscador por nombre (sin distinguir mayúsculas ni tildes, que encuentra también a quien solo has visto una vez), un filtro por mazo rival que les has visto y orden por última partida, partidas, % de victorias o nombre; todo queda en la dirección. La tuya enseña tu último mazo, tu récord, tu racha actual y tu mejor racha; la de otra persona, el último mazo que le viste y tu récord y tus rachas contra ella, con sus partidas. Al pulsar el nombre del rival en el historial o en una partida se abre su perfil |
| Torneos             | Creas un torneo y se activa el modo torneo: las partidas nuevas se guardan en él con su ronda. Cada torneo tiene su resultado, su puesto final, un resumen por rondas (un 2-1 en un Bo3 es una ronda ganada) que se puede compartir como imagen y sus partidas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Mis mazos           | Importas la lista que exporta TCG Live (las cartas se traducen solas al español), guardas varios mazos, los editas, marcas uno como actual y ves la gráfica de % de victorias de cada uno                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Entrenador de manos | Reparte manos iniciales de un mazo como en una partida, con sus mulligans y sus Premios, y calcula con qué frecuencia sale lo que buscas, en la mano inicial o robando más cartas. Puedes pedir varias cosas a la vez, y en cada una vale cualquiera de las cartas que elijas. TCGdex dice qué Pokémon son Básicos, y se puede corregir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Meta                | Los mazos populares con sus cartas clave y sus iconos, editables. Empieza con los 20 más jugados en Limitless TCG (noviembre de 2026)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Ajustes             | En pestañas. _General_: el idioma de la app (español, inglés, alemán, francés, italiano o portugués) y tu nombre en TCG Live. _Cuenta_: la contraseña, las sesiones, llevarte tus datos y borrar la cuenta. _Apariencia_: el tema (claro, oscuro o el del sistema), el tipo de letra (la del sistema, Atkinson Hyperlegible u OpenDyslexic, pensada para la dislexia) y el tamaño de la letra. _Sonido_: activar o silenciar y volumen. _Datos_: la copia de seguridad (descargar y restaurar un JSON)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## 🔄 Cómo funciona una partida

1. **Importa tu mazo** en _Mis mazos_: en TCG Live abre el mazo, pulsa _Exportar_ y pega el texto. TCG Live exporta los nombres en inglés y escribe el log en español, así que al guardar el mazo cada carta se traduce con [TCGdex](https://tcgdex.dev) por su expansión y número (las Energías básicas, sin conexión). Si alguna no se encuentra, o no tenías conexión, escribe su nombre en _Editar_ o pulsa _Traducir las que faltan_.
2. **Crea la partida** en _Nueva partida_ y pulsa las 6 cartas que han quedado como premios. Cada carta sale con su foto de [TCGdex](https://tcgdex.dev) (en español si la tiene). Las fotos de tus mazos se descargan al guardarlos y se quedan en el navegador, así que también salen sin conexión; en _Mis mazos_ puedes descargar de una vez las que falten. No van en la copia de seguridad: se vuelven a descargar.
3. **Al terminar, pega el log** en la partida. Se lee solo al pegarlo (o con _Leer log_):
   - jugadores, quién empezó y número de turnos;
   - ganador y cómo terminó (premios, rendición, sin Pokémon, sin cartas);
   - las cartas que mostró el rival, y con ellas su mazo;
   - las cartas de Premio que fueron a tu mano, que se marcan como cogidas.
4. **Revisa y guarda.** Una partida sin resultado se queda _En curso_ hasta que lo tenga.

Tu nombre en el juego sirve para saber qué jugador del log eres tú. Al empezar es tu nombre de usuario: cámbialo en _Ajustes_ si en TCG Live te llamas de otra forma.

## 🏆 Modo torneo

1. En _Torneos_ crea el torneo con su nombre y fecha. Se activa el **modo torneo** y la barra de arriba lo recuerda.
2. Las partidas que crees se guardan en ese torneo, con la ronda siguiente (cámbiala si juegas al mejor de 3). Como en físico no hay log, en _Nueva partida_ basta con elegir el mazo del rival y el resultado y pulsar _Guardar partida_: quién empezó, el nombre del rival, las notas y los premios son opcionales, y vuelves al torneo para apuntar la siguiente. Si juegas el torneo en TCG Live, empieza la partida sin resultado y pega el log después. También puedes mover cualquier partida a un torneo, o sacarla, desde la propia partida.
3. Al acabar, pulsa _Terminar torneo_ y vuelves a las partidas normales.

El historial enseña por defecto las partidas normales; elige _Todas las de torneo_, _Todas las partidas_ o un torneo concreto en el primer filtro. Las estadísticas cuentan todas por defecto, y el mismo selector las separa.

## 🔍 Detección del mazo rival

Cada mazo del meta tiene unas **cartas clave con peso**: 3 para la carta principal, 2 para su línea evolutiva y 1 para cartas de apoyo. La app busca esas cartas entre las que el rival mostró en el log y elige el mazo con más peso visto (al menos un 25 %). Debajo del selector salen los mazos que encajan con su porcentaje, para corregirlo con un clic.

Los nombres se comparan sin acentos, mayúsculas, guiones ni dueño, así que `Zoroark ex` encuentra _Zoroark ex de N_ y _N's Zoroark ex_, y `Kangaskhan ex` encuentra _Mega-Kangaskhan ex_. Por eso conviene usar como cartas clave nombres de Pokémon, que casi siempre se escriben igual en español y en inglés.

Cuando salga un mazo nuevo, añádelo en _Meta_ con sus iconos: hasta 2 Pokémon en inglés, como los nombra Limitless (`dragapult`, `kangaskhan-mega`). Los iconos de tus mazos se eligen solos (los del mazo del meta que encaja o, si no, tu Pokémon ex con más copias) y se cambian en _Editar_. Las imágenes se cargan de Limitless: sin conexión se ve el nombre. Para la imagen del resumen de un torneo, si Limitless no deja usarlas en ella, la app las pide a través de su propio servidor (`/api/v1/icons/<nombre>`). Si borras un mazo del meta, sus partidas pasan a _Desconocido_.

## 💾 Tus datos

- **Dónde están**: en la base de datos de la API, cada cosa unida a su cuenta. La web guarda una copia en el navegador para leer rápido, y cada cambio pasa primero por la API: si no se ha podido guardar, sale un aviso y no cambia nada.
- **Si ya usabas la app sin cuenta**: al entrar por primera vez, el _Inicio_ ofrece llevar a tu cuenta las partidas que había en ese navegador (también en _Ajustes > Datos_). No se borra nada de lo que había.
- **Si usabas _Guardar en el ordenador_**: ese archivo (`datos/partidas.json`) es una copia de seguridad normal. Tráelo con _Ajustes > Datos > Restaurar copia_.
- **Copia de seguridad**: _Descargar copia_ guarda todo en un archivo JSON, y _Restaurar copia_ sustituye lo que haya en la cuenta por lo del archivo.

## 💶 Cartas y precios

Los datos, las fotos y los precios salen de la API pública de TCGdex, que copia cada día los precios de Cardmarket. Los logotipos de expansiones que le faltan están en `apps/web/public/logos` (de pokemontcg.io y Scrydex), y `src/data/setLogos.ts` dice cuál es de cada una. El navegador la llama directamente y no le manda nada de tu cuenta. Todo lo que habla con ella pasa por `apps/web/src/data/tcgdex.ts`.

El enlace a Cardmarket usa el número de producto que da TCGdex, así que abre la carta exacta. Si una carta no lo tiene, abre la búsqueda por su nombre. Las cartas de Pokémon TCG Pocket no salen, porque no existen en papel.

## 👤 Cuentas

Para usar la app hace falta una cuenta, con un nombre de usuario, un correo y una contraseña. Al crearla hay que confirmar el correo con un enlace que vale 1 hora. En _Ajustes > Cuenta_ se cambia la contraseña, se cierran las sesiones, se descargan todos los datos en un archivo (que también sirve de copia de seguridad) y se borra la cuenta, con la contraseña. En `/privacidad` se explica qué se guarda, para qué y cuánto tiempo.

En desarrollo no se manda ningún correo: el enlace sale en la terminal donde has ejecutado `pnpm dev`. Para mandarlos de verdad, pon `SMTP_URL` (ver `.env.example`).

Las cuentas usan [Better Auth](https://better-auth.com): se guarda en esta base de datos, sin depender de otro servicio, funciona con Fastify, Drizzle y PostgreSQL y trae resueltas las contraseñas (scrypt) y las sesiones. Solo están abiertas las rutas que usa la web.

## 🧰 Tecnología

| Parte    | Con qué                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Interfaz | TypeScript, React 19, React Router y Vite                                                               |
| Datos    | En la API, con una copia en el navegador (IndexedDB con Dexie y consultas en vivo, `dexie-react-hooks`) |
| API      | Node, Fastify, Zod, Drizzle y PostgreSQL                                                                |
| Calidad  | Vitest, ESLint, Prettier y GitHub Actions                                                               |

La lectura del log, de los mazos, la detección y las estadísticas son funciones puras en `packages/domain/`, sin React ni base de datos, y tienen sus tests al lado.

## ⚡ Puesta en marcha

Necesitas [Node.js 24](https://nodejs.org/) y [pnpm](https://pnpm.io/).

```powershell
pnpm install
pnpm dev
```

Arranca la web en <http://localhost:5173> y la API en el puerto 3001. No hace falta instalar una base de datos: en desarrollo la API usa un PostgreSQL incrustado ([PGlite](https://pglite.dev)) que se guarda en `datos/pokehub-db`.

Si prefieres un PostgreSQL de verdad, con Docker abierto ejecuta `pnpm db:up`, copia `.env.example` a `apps/api/.env` y pon ahí `DATABASE_URL`. Las migraciones se aplican solas al arrancar. La descripción de la API (OpenAPI) está en <http://localhost:5173/api/v1/openapi.json>.

## ☁️ Alojamiento

Todavía no está en internet. En producción va en una imagen de Docker en la que la API sirve también la web, con PostgreSQL, https y copias diarias. Cómo se monta, cuánto cuesta y qué falta por decidir está en [docs/alojamiento.md](docs/alojamiento.md). Desde el menú del navegador se puede instalar como una aplicación, en el PC y en el móvil.

## 🧪 Tests y comprobaciones

```powershell
pnpm test
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

Los tests de la API crean su propia base de datos vacía: PGlite en memoria o, con la variable `TEST_DATABASE_URL`, un PostgreSQL de verdad, como en la CI.

Los tests del log usan un log real de ejemplo con el nombre del rival cambiado, en `packages/domain/src/__fixtures__/`.

## 🌍 Idiomas

La app está en **español**, **inglés**, **alemán**, **francés**, **italiano** y **portugués** (de Portugal). Al abrirla usa el idioma del navegador (si no es ninguno de ellos, inglés), y en _Ajustes_ se puede elegir otro; la elección se guarda en tu cuenta. Las fechas siguen el formato del idioma elegido.

Los nombres de las cartas y el log no cambian: TCG Live escribe el log en español y la app lo lee así, sea cual sea el idioma de la pantalla.

Para añadir un texto, ponlo en `apps/web/src/i18n/es.ts` y en el archivo de cada idioma (`en.ts`, `de.ts`, `fr.ts`, `it.ts`, `pt.ts`); TypeScript avisa si falta en alguno. Para añadir un idioma, crea su archivo con las mismas claves y súmalo a `LANGUAGES` en `packages/domain/src/settings.ts` y a los textos de `apps/web/src/i18n/index.ts`.

## 🗂️ Estructura del proyecto

```text
apps/
├── api/              # La API: Fastify y PostgreSQL. Las migraciones están en drizzle/
└── web/              # La app de React
    └── src/
        ├── modules/  # Una carpeta por sección: games, decks, cards, create, people, account…
        ├── components/ # Menú y piezas que usan varias secciones
        ├── data/     # Llamadas a la API, copia local (Dexie), cambios (store.ts) y hooks de lectura
        └── i18n/     # Textos de la app en cada idioma (es.ts manda) y el idioma elegido
packages/
└── domain/           # Lógica pura y tipos compartidos: log, mazos, detección, premios, estadísticas
deploy/               # Montaje del servidor con Docker, copias y publicación de versiones
```

## 🔒 Seguridad

Cómo avisar de un fallo, en [SECURITY.md](SECURITY.md). El modelo de amenazas y la revisión con OWASP, en [docs/seguridad.md](docs/seguridad.md).

## 🤝 Contribuir

Las convenciones de ramas, commits, pull requests, changelog y versiones están en [CONTRIBUTING.md](CONTRIBUTING.md).
