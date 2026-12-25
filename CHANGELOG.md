# Changelog

Los cambios importantes del proyecto se apuntan en este archivo.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), y el proyecto sigue
[Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

## [0.0.44] - 2026-12-25

### Added

- La colección se puede exportar a un archivo JSON, con cada carta, su expansión, su número, su variante, su idioma, su estado y sus copias.
- _Importar_, en _Colección_: trae las cartas de ese archivo, de una copia de seguridad o del JSON de otra app. Antes de guardar nada dice cuáles ha encontrado, cuáles no y de cuáles hay varias ediciones. Se eligen dos formas: sumarlas a las que ya tienes o sustituir la colección. Las dos se pueden deshacer.

## [0.0.43] - 2026-12-25

### Added

- _Añadir varias_, en _Colección_ y en cada expansión: marca todas las cartas de una expansión de golpe, solo las que te faltan, las que pulses o las que escribas por su número (`1-20, 45, 130`).
- También se puede pegar una lista, como la de un mazo de TCG Live. Vale una carta por su expansión y número o solo por su nombre; si tiene varias ediciones, se elige cuál es.
- Todo se añade junto, con la variante, el idioma y el estado que elijas, y se puede deshacer. Si buscabas alguna, se ofrece quitarla de los wants.

## [0.0.42] - 2026-12-25

### Added

- _Entrenador de manos_, en el área de Mazos: reparte manos iniciales de cualquiera de tus mazos, con sus mulligans y sus Premios, y deja robar más cartas. Eliges lo que buscas y dice con qué frecuencia sale en la mano inicial y después de robar 1, 2, 3 o 5 cartas. También enseña la frecuencia de cada carta y la de mulligan.

## [0.0.41] - 2026-12-25

### Added

- _Repeticiones_, en el área de Partidas: un reproductor que rehace cada partida a partir de su log de TCG Live. Enseña el tablero jugada a jugada, con el daño, las Energías, el estadio, los Premios, las manos y los descartes. Se reproduce solo o a mano, a tres velocidades, y se puede ir a un turno, a una jugada o a los momentos clave. También se maneja con el teclado.
- Las repeticiones de tus amigos, si las comparten. Cada cual elige quién ve las suyas (solo él, sus amigos o cualquiera), y empiezan en privado. Al compartirlas, el nombre del rival no sale.
- El historial y cada partida con log tienen un botón para ver su repetición.

## [0.0.40] - 2026-12-25

### Added

- _Buscar cartas_ empieza por las expansiones, todas con su logotipo, agrupadas por bloques y de la más nueva a la más antigua. Al entrar en una salen sus cartas, y se ve cuántas tienes de ella. Al escribir o elegir un filtro se busca en todas, como antes.
- En el perfil, el mazo actual sale en una imagen con sus cartas, hecha como las de _Imágenes_, en vez de en una lista.

### Changed

- El área de Cartas se abre en _Colección_.

### Fixed

- Al volver a pulsar _Buscar cartas_ con algo escrito, el buscador se vacía.

## [0.0.39] - 2026-12-25

### Changed

- El menú separa los temas: las cinco áreas (Partidas, Mazos, Cartas, Creación y Personas) están siempre arriba, cada una con su color, y dentro de cada área solo salen sus páginas. En el móvil, las áreas van abajo.
- La app aprovecha las pantallas anchas: lo principal a la izquierda y lo que lo acompaña a la derecha en el inicio, mazos, torneos, colección, imágenes, proxies, perfil, amigos y cada partida.
- _Meta_ pasa del área de Partidas a la de Mazos.
- El inicio enseña también tu mazo actual con su récord y cuántas cartas tienes en la colección y en wants.

### Fixed

- En el móvil, la tabla del historial se desplaza dentro de su sitio y ya no ensancha la página.
- En _Torneos_, un clic dado mientras carga la página ya no puede terminar el torneo activo por error.

## [0.0.38] - 2026-12-24

### Added

- PokeHub se puede instalar como una aplicación desde el navegador, en el PC y en el móvil.
- Todo lo necesario para ponerla en internet: una imagen de Docker, `deploy/` con PostgreSQL, https y copias diarias, y scripts para publicar una versión, volver a la anterior y restaurar una copia. Aún no está publicada.
- `docs/alojamiento.md`, con las opciones, sus precios y lo que falta por decidir.
- Con `ALERT_EMAIL`, un correo avisa de errores del servidor o de muchos intentos sospechosos.

### Changed

- En producción la API sirve también la web. Los iconos de Pokémon para la imagen de un torneo pasan a `/api/v1/icons/<nombre>`, así que salen también fuera de desarrollo.

### Security

- La contraseña del servidor de correo no se manda si la conexión no se puede cifrar.

## [0.0.37] - 2026-12-24

### Added

- Un correo avisa cuando cambia la contraseña de tu cuenta.
- `SECURITY.md`, con cómo avisar de un fallo, y `docs/seguridad.md`, con el modelo de amenazas y la revisión con OWASP Top 10:2025 y ASVS.
- Análisis de código con CodeQL en cada pull request.

### Changed

- Los correos en francés y portugués tratan de usted, como el resto de la app.
- `TRUST_PROXY` es ahora el número de proxies de confianza, no `true` o `false`.

### Security

- Los límites de intentos no se pueden saltar inventando direcciones, ni cambiando de dirección IPv6 dentro de la misma red.
- Cada cuenta tiene un máximo de espacio.
- Las cuentas sin confirmar se borran en un día, y las sesiones y los códigos, al caducar.
- La API apunta lo que puede ser un ataque, sin datos personales.

## [0.0.36] - 2026-12-24

### Added

- En _Ajustes > Cuenta_: descargar en un archivo todo lo que se guarda de ti y borrar la cuenta, con la contraseña.
- **Privacidad** (`/privacidad`): qué se guarda, para qué, quién lo ve y durante cuánto tiempo. Se puede leer sin cuenta.

## [0.0.35] - 2026-12-24

### Added

- **Proxies**: hojas A4 con 9 cartas a tamaño real para imprimir o guardar como PDF, con líneas de corte, separación opcional y la marca «PROXY». Desde un mazo se pueden sacar solo las que te faltan en papel.

## [0.0.34] - 2026-12-24

### Added

- **Imágenes**: haz un PNG con las cartas que elijas, de la búsqueda, de un mazo, de tu colección o de tus wants. Con título, columnas, orden y cuántas copias de cada una.

### Changed

- El menú de inicio ya no tiene secciones pendientes: todas llevan a su pantalla.

## [0.0.33] - 2026-12-24

### Added

- **Wants**: la lista de cartas que buscas, con cantidad, nota, precio y enlace a Cardmarket. Se añaden con ♡ o de una vez con las que le faltan a un mazo.
- Al añadir a la colección una carta que buscabas, se ofrece quitarla de los wants.
- Los wants pueden salir en tu perfil: solo para ti (como empiezan), para tus amigos o para cualquiera.

## [0.0.32] - 2026-12-24

### Added

- **Colección**: tus cartas en papel, con cuántas tienes de cada una y su variante, idioma y estado. Se añaden con + desde la búsqueda o desde la ficha de la carta.
- Progreso de cada expansión y valor aproximado de la colección según Cardmarket.
- En _Mis mazos_, las cartas de cada mazo que te faltan en papel.

## [0.0.31] - 2026-12-24

### Added

- **Buscar cartas**: todas las cartas en papel, por nombre (en tu idioma o en inglés), número o expansión, con filtros por expansión, tipo y rareza.
- La ficha de cada carta, con la foto grande, sus datos, el precio de Cardmarket con su fecha y un enlace a la carta en Cardmarket.

### Changed

- Las fotos y las traducciones de los mazos usan el mismo acceso a TCGdex que la búsqueda, y piden cada expansión una sola vez.

## [0.0.30] - 2026-12-24

### Added

- **Mi perfil**: tu página para los demás, en `/u/tu-nombre`. Eliges por separado quién ve tu historial de partidas y tu mazo actual: solo tú, tus amigos o cualquiera.
- Puedes mirar tu perfil como lo ve un amigo o cualquier persona.

### Security

- Todo empieza en privado, y el permiso se comprueba en la API: lo que no se comparte no sale de ella. El historial compartido nunca lleva el nombre del rival, el log ni las notas.

## [0.0.29] - 2026-12-24

### Added

- **Amigos**: busca a otras personas por su nombre de usuario, mándales una solicitud y acepta o rechaza las que te lleguen. La barra avisa de las que tienes sin contestar.
- Puedes bloquear a alguien (deja de encontrarte y de poder mandarte solicitudes) y elegir no salir en la búsqueda.

### Changed

- _Perfiles_ se llama ahora _Rivales_, y la estrella marca _favoritos_: son tus notas privadas, que no tienen que ver con los amigos con cuenta.

## [0.0.28] - 2026-12-24

### Added

- **Tus datos van en tu cuenta** y los tienes en cualquier dispositivo. El navegador guarda una copia para que vaya igual de rápido, que se borra al salir.
- Al entrar por primera vez, el _Inicio_ ofrece llevar a la cuenta las partidas que ya tenías en ese navegador. No borra nada.
- Si un cambio no se ha podido guardar, sale un aviso.

### Changed

- Hace falta entrar en una cuenta para usar la app.
- _Restaurar copia_ sustituye los datos de la cuenta.

### Removed

- _Guardar en el ordenador_: ya no hace falta. Su archivo (`datos/partidas.json`) se puede traer con _Restaurar copia_.

## [0.0.27] - 2026-12-24

### Added

- API de los datos de cada cuenta: partidas, mazos, torneos, mazos del meta, rivales y ajustes. De momento la app no la usa.

### Security

- Cada cuenta solo llega a sus datos: la clave de todas las tablas empieza por el dueño, que sale siempre de la sesión. Pedir algo de otra persona responde lo mismo que pedir algo que no existe.

## [0.0.26] - 2026-12-24

### Added

- Cuentas: registro con correo confirmado, entrada, salida, recuperación de la contraseña y, en _Ajustes > Cuenta_, cambio de contraseña y cierre de todas las sesiones. De momento son opcionales.

### Security

- Límite de intentos al entrar, registrarse y recuperar la contraseña, y las mismas respuestas exista o no la cuenta.
- No se aceptan contraseñas que han salido en filtraciones conocidas (se comprueba sin mandar la contraseña).

## [0.0.25] - 2026-12-24

### Added

- API propia (`apps/api`) con PostgreSQL, que arranca junto a la web con `pnpm dev`. En desarrollo la base de datos va incrustada, sin instalar nada. De momento la app no la usa.

### Security

- Validación de todo lo que entra, cabeceras de seguridad, límite de peticiones, comprobación del origen de los cambios y errores sin detalles internos.
- La CI revisa las vulnerabilidades conocidas de las dependencias en cada pull request.

## [0.0.24] - 2026-12-24

### Added

- **Menú de inicio**: la app se llama ahora PokeHub (nombre provisional) y se abre en un menú con todas las secciones (partidas, mazos, cartas, creación y personas) y tus últimas partidas. Las secciones que faltan salen como _Próximamente_.

### Changed

- La barra agrupa los enlaces por secciones, y en el móvil se pliega con el botón _Menú_.
- El _Historial_ pasa a `/partidas`, con los mismos filtros en la dirección.

## [0.0.23] - 2026-12-24

### Changed

- El repositorio se divide en la web (`apps/web`) y el código común (`packages/domain`), para preparar la API. La app funciona igual y conserva tus datos.

## [0.0.22] - 2026-12-04

### Added

- Buscador en _Perfiles_: filtra por nombre de usuario mientras escribes, sin distinguir mayúsculas ni tildes, y encuentra también a las personas contra las que solo has jugado una vez.
- Filtro por mazo rival que les has visto y orden por última partida, por número de partidas, por % de victorias o por nombre. Se combina con el filtro _Todos / Amigos_.
- La búsqueda, los filtros y el orden quedan en la dirección (`/perfiles?q=nombre`), así que no se pierden al volver atrás. Si nada coincide, un mensaje lo dice.

## [0.0.21] - 2026-12-04

### Added

- Amigos: el botón _Añadir a amigos_ / _Quitar de amigos_ en la ficha de cada persona (no en la tuya) la marca como amiga, y se guarda en tu navegador y en la copia de seguridad.
- _Perfiles_ tiene un filtro _Todos / Amigos_ (se queda en la dirección, `?filtro=friends`). Tus amigos salen siempre en la lista, aunque solo hayas jugado una vez contra ellos.
- Puedes añadir un amigo escribiendo su nombre de TCG Live aunque aún no hayas jugado contra él.
- Una estrella ★ junto al nombre de tus amigos en la lista de perfiles, el _Historial_ y la ficha de la partida.

## [0.0.20] - 2026-12-04

### Added

- Resumen en la página de cada torneo: el récord por rondas (en un Bo3, un 2-1 cuenta como una ronda ganada) junto al de partidas, tu mazo y una fila por ronda con el rival (enlazado a su perfil), su mazo y el resultado de la ronda.
- Botón _Compartir resumen_ que crea una imagen PNG con el nombre del torneo, la fecha, el puesto, el récord y las rondas, con los colores del tema elegido. Si el navegador puede compartir archivos se abre el menú de compartir; si no, se descarga. Puedes ocultar los nombres de los rivales en la imagen. La imagen lleva los iconos de los Pokémon de tu mazo y de cada mazo rival; si no se pueden cargar (por ejemplo, sin conexión), pone el nombre del mazo.
- Campo _Puesto final_ al editar un torneo, que se ve en su página y en la imagen.

### Fixed

- La tabla de partidas de un torneo ya no ensancha la página en el móvil: se desplaza de lado dentro de su tarjeta.

## [0.0.19] - 2026-12-04

### Added

- Gráfica del % de victorias en el tiempo en _Estadísticas_: una línea con el % acumulado partida a partida y otra, discontinua, con el de las últimas 10, que deja ver antes si vas a mejor o a peor. Un selector cambia entre la general y la de cada uno de tus mazos, y respeta el selector de partidas (normales, torneos, todas o un torneo).
- Al pasar el ratón, tocar la gráfica o moverse con las flechas del teclado se ve cada partida: su fecha, el resultado y los dos porcentajes en ese momento. Los puntos van en verde, rojo o gris según ganaste, perdiste o empataste.
- Cada mazo de _Mis mazos_ enseña su propia gráfica al abrirlo, con su selector de partidas.
- Con menos de 3 partidas terminadas sale un aviso en lugar de una línea engañosa. Para lectores de pantalla, la gráfica lleva un resumen y una tabla con todos los puntos.

## [0.0.18] - 2026-12-02

### Added

- Nueva pantalla _Perfiles_ con una ficha por cada persona con la que has jugado y otra para ti, identificadas por su nombre de TCG Live (sin duplicados por mayúsculas o espacios). Al actualizar se crean los perfiles de las partidas que ya tenías, y al guardar una partida con un rival nuevo se crea el suyo. La lista enseña tu perfil y los de las personas contra las que has jugado más de una vez.
- Tu perfil enseña tu último mazo jugado, tu récord, tu racha actual y tu mejor racha. El de otra persona, el último mazo que le viste, tu récord y tus rachas contra ella y vuestras partidas.
- El nombre del rival en el _Historial_ y en la ficha de la partida lleva a su perfil.
- La copia de seguridad guarda los perfiles; las copias antiguas los rehacen desde las partidas. Si cambias tu nombre en _Ajustes_, tu perfil cambia con él.

## [0.0.17] - 2026-12-02

### Added

- Rachas en _Estadísticas_: el recuadro _Racha actual_ dice cuántas victorias (🔥) o derrotas (🧊) seguidas llevas y desde cuándo, y _Mejor racha_ enseña tu racha de victorias más larga con las fechas en que empezó y acabó. Se cuentan por la fecha de la partida, sin las que siguen en juego, y un empate corta la racha. Respetan el selector de partidas, así que la racha de un torneo es la de ese torneo.

## [0.0.16] - 2026-12-02

### Added

- _Estadísticas_ muestra, para cada uno de tus mazos y contra cada mazo rival, el % de victorias yendo primero y yendo segundo, con el récord V-D-E y la diferencia en puntos entre los dos (verde si te va mejor empezando, rojo si te va peor). Los porcentajes con menos de 3 partidas salen atenuados y con \*.
- Nuevo recuadro _Empiezo primero_ con el % de partidas en las que empezaste, para ver si la moneda te sonríe.
- La tabla _Según quién empieza_ avisa de cuántas partidas no tienen el dato de quién empezó y por eso no cuentan.
- Todo respeta el selector de partidas (normales, torneos, todas o un torneo).

## [0.0.15] - 2026-12-02

### Added

- Matriz de enfrentamientos en _Estadísticas_: tus mazos en filas y los mazos rivales en columnas, ordenados por partidas, con el % de victorias y el récord V-D-E de cada cruce. El color de la celda va de rojo (malo) a verde (bueno), con el % siempre escrito, y las celdas con menos de 3 partidas salen atenuadas y con \* porque aún son poco fiables. Tiene fila y columna de totales, respeta el selector de partidas (normales, torneos, todas o un torneo) y en el móvil se desplaza de lado con la columna de tus mazos fija.
- Al pulsar una celda de la matriz se abre el _Historial_ con esas partidas.
- Filtro por mi mazo en el _Historial_.

### Fixed

- El filtro «Desconocido» del _Historial_ incluye también las partidas cuyo mazo rival se borró de la lista del meta, igual que en _Estadísticas_.

## [0.0.14] - 2026-12-02

### Added

- Tipo de letra. En _Ajustes > Apariencia_ se elige entre la del sistema, Atkinson Hyperlegible, que distingue bien letras parecidas como I, l y 1, y OpenDyslexic, pensada para leer mejor con dislexia. Cada opción se ve ya con su letra. Las dos letras van dentro de la app, así que funcionan sin conexión.
- Tamaño de letra: _Pequeña_, _Normal_, _Grande_ o _Muy grande_, para todos los textos de la app.
- Las dos elecciones se guardan con tus datos y la app arranca ya con ellas.

### Changed

- _Ajustes_ está dividido en pestañas para que no sea tan largo: _General_ (idioma y nombre en TCG Live), _Apariencia_ (tema, tipo y tamaño de letra), _Sonido_ y _Datos_ (guardar en el ordenador y copia de seguridad). La pestaña abierta queda en la dirección, así que se puede enlazar o recargar sin perderla.

## [0.0.13] - 2026-12-01

### Added

- Sonidos. Al guardar una partida suena una pequeña fanfarria si has ganado, un tono que baja si has perdido y otro neutro si has empatado (o un «hecho» corto si la partida sigue en juego). También suena un toque al elegir o quitar premios y al marcarlos como cogidos, y un aviso cuando algo falla. En _Ajustes > Sonidos_ se activan o silencian, se cambia el volumen y se prueban. Son efectos generados por el navegador, sin archivos de audio.

## [0.0.12] - 2026-12-01

### Changed

- En _Ajustes_, las opciones de idioma y de tema se llaman solo _Automático_, sin la aclaración entre paréntesis.

## [0.0.11] - 2026-12-01

### Added

- Modo claro y oscuro. En _Ajustes > Tema_ se elige _Claro_, _Oscuro_ o _Automático_, que sigue el modo del sistema y cambia con él. La elección se guarda con tus datos y la app arranca ya con esos colores.

## [0.0.10] - 2026-11-30

### Added

- La app está en español, inglés, alemán, francés, italiano y portugués. Al abrirla usa el idioma del navegador, y en _Ajustes_ se puede elegir otro, que se guarda con tus datos. Las fechas salen en el formato de cada idioma. Los nombres de las cartas y la lectura del log siguen en español.

## [0.0.9] - 2026-11-30

### Added

- Al elegir los premios, cada carta sale con su foto, y los premios elegidos llevan una miniatura, también en la partida. Las fotos vienen de TCGdex (en español si las tiene, si no en inglés).
- Las fotos de las cartas de un mazo se descargan al crearlo o editarlo y se guardan en la base de datos del navegador, así que salen aunque no haya conexión. Los mazos que ya tenías las descargan la primera vez que eliges premios con ellos.
- En _Mis mazos_ se ve cuántas fotos de tus mazos están guardadas, con un botón para descargar de una vez las que falten.
- Las 8 Energías básicas usan las fotos en español de Cenit Supremo, porque TCGdex no tiene las de Escarlata y Púrpura ni las de Megaevolución.

## [0.0.8] - 2026-11-23

### Fixed

- Los premios cuentan siempre sobre 6: el historial ya no pone, por ejemplo, 1/2 si al empezar elegiste solo 2.
- En la partida se ven siempre los 6 huecos de premio. Los que no elegiste se rellenan con los que el log dice que cogiste, o se añaden a mano desde _Añadir los premios que faltan_.

## [0.0.7] - 2026-11-23

### Changed

- Un torneo terminado ya no enseña el formulario de nombre y notas: sus notas se leen como texto, y el botón _Editar_, junto a _Borrar_, abre el formulario.

## [0.0.6] - 2026-11-23

### Added

- Registro rápido para torneos en físico: en una partida de torneo, _Nueva partida_ pide solo el mazo del rival y el resultado, y lo demás (quién empezó, rival, notas y premios) es opcional. El log queda plegado y opcional en las partidas de torneo.

## [0.0.5] - 2026-11-22

### Added

- Modo torneo: en _Torneos_ creas un torneo y las partidas nuevas se guardan en él con su ronda hasta que lo terminas. Cada torneo tiene su página con su resultado y sus partidas. El historial enseña por defecto las partidas normales y las estadísticas cuentan todas, y las dos se pueden filtrar por partidas normales, de torneo o de un torneo.

## [0.0.4] - 2026-11-22

### Added

- El historial muestra tu mazo y el del rival con los iconos de sus Pokémon principales, como Limitless. Los mazos del meta traen los iconos de Limitless y se pueden cambiar; los de tus mazos se eligen solos y se cambian en _Editar_.

## [0.0.3] - 2026-11-22

### Added

- Las cartas de un mazo importado se traducen al español con TCGdex, por su expansión y número, para que coincidan con el log: los premios se marcan solos aunque TCG Live exporte el mazo en inglés. Las Energías básicas se traducen sin conexión, y lo que no se encuentre se puede escribir a mano.
- Editar un mazo guardado: su nombre, su lista y el nombre en español de cada carta, con un botón para traducir las que faltan.

## [0.0.2] - 2026-11-22

### Added

- Opción _Guardar en el ordenador_ en Ajustes: con ella activada, cada cambio se guarda en `datos/partidas.json` dentro del proyecto (o en la ruta de `PTCG_DATA_FILE`), con la versión anterior en `datos/partidas.anterior.json`, y al abrir la app se cargan los datos de ese archivo. La barra lateral dice cuándo se guardó por última vez o si falló.

## [0.0.1] - 2026-11-22

### Added

- Importar mazos con el texto que exporta Pokémon TCG Live, en español o en inglés, guardar varios y marcar uno como actual.
- Crear una partida eligiendo las 6 cartas de Premio del mazo, y marcar después cuáles se cogieron.
- Leer el log de la partida en español: jugadores, quién empezó, turnos, ganador, cómo terminó, cartas que mostró el rival y premios que fueron a tu mano, que se marcan solos.
- Detectar el mazo rival por las cartas clave de cada mazo del meta, con los candidatos y su porcentaje para corregirlo.
- Lista de mazos del meta editable, con los 20 más jugados en Limitless TCG (noviembre de 2026) como punto de partida.
- Historial con filtros y búsqueda, y estadísticas de victorias por mazo rival, por mazo propio y según quién empieza.
- Copia de seguridad: descargar y restaurar todos los datos en un JSON.

[Unreleased]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.18...HEAD
[0.0.18]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.17...v0.0.18
[0.0.17]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.16...v0.0.17
[0.0.16]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.15...v0.0.16
[0.0.15]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.14...v0.0.15
[0.0.14]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.13...v0.0.14
[0.0.13]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.12...v0.0.13
[0.0.12]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.11...v0.0.12
[0.0.11]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.10...v0.0.11
[0.0.10]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.9...v0.0.10
[0.0.9]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.8...v0.0.9
[0.0.8]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.7...v0.0.8
[0.0.7]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.6...v0.0.7
[0.0.6]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.5...v0.0.6
[0.0.5]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.4...v0.0.5
[0.0.4]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.3...v0.0.4
[0.0.3]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.2...v0.0.3
[0.0.2]: https://github.com/Pablit023/web-registros-partidas-PTCG/compare/v0.0.1...v0.0.2
[0.0.1]: https://github.com/Pablit023/web-registros-partidas-PTCG/releases/tag/v0.0.1
