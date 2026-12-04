// Textos de la app en español. Es el idioma de referencia: los demás tienen las mismas claves, y
// TypeScript avisa si a alguno le falta una.

import type { DeckWarning } from '../domain/deckParser';
import type { LogWarning } from '../domain/logParser';

const partidas = (n: number) => (n === 1 ? '1 partida' : `${n} partidas`);

export const es = {
  htmlTitle: 'Registro de partidas PTCG',
  common: {
    save: 'Guardar',
    saved: 'Guardado.',
    cancel: 'Cancelar',
    edit: 'Editar',
    delete: 'Borrar',
    activate: 'Activar',
    newGame: 'Nueva partida',
    name: 'Nombre',
    date: 'Fecha',
    notes: 'Notas',
    unknown: 'Desconocido',
    finished: 'Terminado',
    games: partidas,
    winsShort: 'V-D-E',
    winRate: '% victorias',
    wins: 'Victorias',
    opponentDeck: 'Mazo rival',
    opponentName: 'Nombre del rival',
    myDeck: 'Mi mazo',
    whoStarted: '¿Quién empezó?',
    me: 'Yo',
    opponent: 'El rival',
    turns: 'Turnos',
    round: 'Ronda',
    tournament: 'Torneo',
    prize: (n: number) => `Premio ${n}`,
    translating: 'Traduciendo…',
    cardsSummary: (distinct: number, total: number) =>
      `${distinct} cartas distintas, ${total} en total.`,
  },
  categories: { pokemon: 'Pokémon', trainer: 'Entrenador', energy: 'Energía' },
  results: { win: 'Victoria', loss: 'Derrota', tie: 'Empate', pending: 'En curso' },
  resultLabel: 'Resultado',
  nav: {
    label: 'Principal',
    brand: 'Registro PTCG',
    history: 'Historial',
    newGame: 'Nueva partida',
    tournaments: 'Torneos',
    stats: 'Estadísticas',
    profiles: 'Perfiles',
    decks: 'Mis mazos',
    meta: 'Meta',
    settings: 'Ajustes',
    tournamentMode: 'Modo torneo',
  },
  disk: {
    loading: 'Cargando del ordenador…',
    saving: 'Guardando en el ordenador…',
    saved: (time: string) => `Guardado en el ordenador · ${time}`,
    error: 'No se pudo guardar en el ordenador',
    unreachable:
      'No se puede hablar con el servidor local. Abre la app con "pnpm dev" o "pnpm preview".',
  },
  history: {
    title: 'Historial',
    empty: {
      before: 'Aún no hay partidas. Importa tu mazo en ',
      link: 'Mis mazos',
      after: ' y crea la primera.',
    },
    filterResult: 'Filtrar por resultado',
    allResults: 'Todos los resultados',
    wins: 'Victorias',
    losses: 'Derrotas',
    ties: 'Empates',
    inProgress: 'En curso',
    filterArchetype: 'Filtrar por mazo rival',
    allArchetypes: 'Todos los mazos rivales',
    filterDeck: 'Filtrar por mi mazo',
    allDecks: 'Todos mis mazos',
    search: 'Buscar rival, mazo o notas',
    winsSuffix: (percent: string) => ` · ${percent} victorias`,
    noMatches: 'Ninguna partida cumple los filtros.',
  },
  gamesTable: {
    result: 'Resultado',
    turnOrder: 'Turno',
    opponent: 'Rival',
    prizes: 'Premios',
    first: '1.º',
    second: '2.º',
    roundShort: (n: number) => `R${n}`,
  },
  scope: {
    label: 'Qué partidas mostrar',
    casual: 'Partidas normales',
    tournaments: 'Todas las de torneo',
    all: 'Todas las partidas',
    group: 'Torneos',
  },
  tournamentFields: {
    none: 'Ninguno (partida normal)',
    finished: ' (terminado)',
  },
  prizes: {
    chosen: 'Premios elegidos',
    remove: 'Quitar de los premios',
  },
  decks: {
    title: 'Mis mazos',
    saved: 'Mazos guardados',
    empty: 'Todavía no has importado ningún mazo.',
    current: 'Actual',
    cardCount: (n: number) => (n === 1 ? '1 carta' : `${n} cartas`),
    makeCurrent: 'Marcar como actual',
    importTitle: 'Importar mazo',
    importHelp: {
      before: 'En TCG Live abre el mazo, pulsa ',
      button: 'Exportar',
      after:
        ' y pega aquí el texto copiado. Al guardarlo, los nombres se traducen al español para que coincidan con el log.',
    },
    deckName: 'Nombre del mazo',
    list: 'Lista',
    makeCurrentCheck: 'Marcar como mazo actual',
    saveDeck: 'Guardar mazo',
    unnamed: 'Mazo sin nombre',
    translationError: {
      before: ' El mazo se ha guardado; tradúcelo luego desde ',
      after: '.',
    },
    allTranslated: 'Todas las cartas tienen su nombre en español.',
    missing: {
      before: (cards: string) => `Sin traducción: ${cards}. Escríbelas a mano en `,
      after: ' si en el log salen con otro nombre.',
    },
    tcgdexUnreachable: 'No se ha podido conectar con TCGdex para traducir las cartas.',
    icons:
      'Iconos del historial: hasta 2 Pokémon en inglés, separados por comas. Vacío para elegirlos solos',
    listEdit: 'Lista: pega una exportación nueva o cambia las cantidades',
    logNames: 'Nombre de cada carta en el log',
    deckCard: 'Carta del mazo',
    logName: 'Nombre en el log (español)',
    logNameOf: (card: string) => `Nombre en el log de ${card}`,
    translateMissing: 'Traducir las que faltan',
    saveChanges: 'Guardar cambios',
    confirmDelete: (name: string) => `¿Borrar el mazo "${name}"? Sus partidas se conservan.`,
    images: (stored: number, total: number) =>
      `Fotos de las cartas guardadas: ${stored} de ${total}`,
    imagesComplete: ', ya salen aunque no haya conexión.',
    downloading: 'Descargando…',
    downloadMissing: (n: number) =>
      n === 1 ? 'Descargar la que falta' : `Descargar las ${n} que faltan`,
    imagesFailed:
      'Algunas no se han podido descargar: puede que no haya conexión o que TCGdex no tenga su foto.',
  },
  deckWarning: (w: DeckWarning) =>
    w.type === 'unreadableLine'
      ? `No se ha entendido la línea: "${w.line}"`
      : `El mazo tiene ${w.total} cartas en vez de 60.`,
  meta: {
    title: 'Mazos del meta',
    newDeck: 'Nuevo mazo',
    restore: (n: number) => `Recuperar ${n} mazos de la lista inicial`,
    add: 'Añadir mazo',
    help: {
      before: 'La detección busca en el log las ',
      keyCards: 'cartas clave',
      middle:
        ' de cada mazo. Escribe una por línea con su peso delante: 3 para la carta principal, 2 para su línea evolutiva, 1 para cartas de apoyo. Usa el nombre del Pokémon sin dueño ("Zoroark ex" encuentra "Zoroark ex de N"). Los ',
      icons: 'iconos',
      after:
        ' son hasta 2 Pokémon en inglés, como en Limitless: "dragapult" o "kangaskhan-mega". Lista inicial basada en Limitless TCG, noviembre de 2026.',
    },
    search: 'Buscar mazo',
    noMatches: 'No hay mazos con ese nombre.',
    confirmDelete: (name: string, games: number) =>
      `¿Borrar "${name}"?` +
      (games > 0
        ? ` ${games === 1 ? 'Su partida pasará' : `Sus ${games} partidas pasarán`} a "Desconocido".`
        : ''),
    deckName: 'Nombre del mazo',
    icons: 'Iconos',
    iconsPlaceholder: 'Iconos: dragapult, dusknoir',
    iconsHelp: 'Hasta 2 Pokémon en inglés, separados por comas',
    keyCards: 'Cartas clave',
  },
  game: {
    title: 'Partida',
    notFound: 'Esta partida no existe.',
    backToHistory: 'Volver al historial',
    winReasons: [
      'Premios',
      'Rendición',
      'Sin Pokémon en juego',
      'Sin cartas en la baraja',
      'Tiempo',
    ],
    confirmDelete: '¿Borrar esta partida? No se puede deshacer.',
    save: 'Guardar partida',
    saveInProgress: 'Guardar en curso',
    saved: 'Partida guardada.',
    prizes: 'Premios',
    taken: (taken: number, total: number) => `(${taken} de ${total} cogidos)`,
    prizesHelp: 'Pulsa un premio para marcarlo o desmarcarlo como cogido.',
    prizesMissingHelp:
      ' Los que falten se rellenan con los que el log diga que cogiste, o añádelos abajo.',
    addMissingPrizes: 'Añadir los premios que faltan',
    unmatchedPrizes: (cards: string) =>
      `El log dice que cogiste ${cards}, que no estaba entre los premios elegidos.`,
    log: 'Log de la partida',
    optional: ' (opcional)',
    logHelp:
      'En TCG Live, al terminar, copia el log y pégalo aquí. Se lee solo al pegarlo. El log tiene que estar en español: pon TCG Live en español para jugar.',
    logPlaceholder: 'Preparación\nPablolo23 ha robado 7 cartas de la mano inicial...',
    logSummary: (turns: number, cards: number) => `${turns} turnos · ${cards} cartas del rival`,
    readLog: 'Leer log',
    unknownOrder: 'Sin saber',
    howItEnded: 'Cómo terminó',
    candidates: 'Mazos que encajan con lo que jugó el rival:',
    keyCardsSeen: (cards: string) => `Cartas clave vistas: ${cards}`,
    noCandidates: {
      before: 'Ninguna carta del rival coincide con los mazos del ',
      link: 'meta',
      after: '. Elige el mazo a mano o añade el suyo.',
    },
    notesPlaceholder: 'Qué salió bien, qué cambiarías...',
    opponentCards: 'Cartas que mostró el rival',
  },
  logWarning: (w: LogWarning) =>
    w.type === 'noPlayers'
      ? 'No se han encontrado jugadores en el log.'
      : w.type === 'nameNotFound'
        ? `Tu nombre "${w.name}" no aparece en el log (jugadores: ${w.players.join(', ')}). Cámbialo en Ajustes.`
        : 'No se ha encontrado quién ganó: elige el resultado a mano.',
  newGame: {
    title: 'Nueva partida',
    noDecks: { before: 'Primero ', link: 'importa tu mazo', after: ' desde TCG Live.' },
    start: 'Empezar partida',
    startWith: (n: number, total: number) => `Empezar con ${n}/${total} premios`,
    tournamentBanner: { before: 'Modo torneo: esta partida se guarda en ', round: ', ronda ' },
    deck: 'Mazo',
    current: ' (actual)',
    game: 'Partida',
    quickHelp:
      'Elige el mazo del rival y el resultado; lo demás es opcional. Si la juegas en TCG Live, puedes empezarla sin resultado y pegar el log después.',
    whoStartedOptional: '¿Quién empezó? (opcional)',
    notNoted: 'Sin apuntar',
    opponentNameOptional: 'Nombre del rival (opcional)',
    notesOptional: 'Notas (opcional)',
    missingArchetype: { before: '¿El mazo del rival no está en la lista? Añádelo en ', after: '.' },
    prizesOptional: 'Premios (opcional)',
    prizesTitle: 'Tus 6 cartas de Premio',
    prizesHelp:
      'Pulsa las cartas que han quedado como premios. Al final, el log marcará las que cogiste y podrás corregirlas.',
  },
  stats: {
    title: 'Estadísticas',
    empty: { before: 'Las estadísticas salen de las partidas terminadas. ', link: 'Registra una' },
    games: 'Partidas',
    last10: 'Últimas 10',
    resultLetters: { win: 'V', loss: 'D', tie: 'E' },
    currentStreak: 'Racha actual',
    bestStreak: 'Mejor racha',
    streakSince: (date: string) => `desde el ${date}`,
    streakTie: 'La última partida fue un empate',
    noWinStreak: 'Aún sin victorias',
    streakDates: (from: string, to: string) => (from === to ? from : `del ${from} al ${to}`),
    detection: 'Detección acertada',
    detectionDetail: (correct: number, checked: number) => `${correct} de ${checked} sin corregir`,
    byArchetype: 'Contra cada mazo rival',
    byDeck: 'Con cada uno de mis mazos',
    byTurnOrder: 'Según quién empieza',
    noDeck: 'Sin mazo',
    first: 'Empezando primero',
    second: 'Empezando segundo',
    firstRate: 'Empiezo primero',
    firstRateDetail: (first: number, known: number) => `${first} de ${known} partidas`,
    turnOrderMissing: (n: number) =>
      n === 1
        ? '1 partida no tiene el dato de quién empezó y no cuenta en estas tablas.'
        : `${n} partidas no tienen el dato de quién empezó y no cuentan en estas tablas.`,
    turnOrderByDeck: 'Primero o segundo con cada mazo',
    turnOrderByArchetype: 'Primero o segundo contra cada mazo rival',
    turnOrderHint:
      'El % de victorias yendo primero y yendo segundo, y cuántos puntos más ganas yendo primero.',
    difference: 'Diferencia',
    points: (n: string) => `${n} pts`,
    matchups: 'Matriz de enfrentamientos',
    matchupsHint:
      'Mis mazos en filas y los mazos rivales en columnas. Pulsa una celda para ver esas partidas en el historial.',
    matchupsLowSample: (n: number) =>
      `Las celdas atenuadas y con * tienen menos de ${n} partidas: aún son poco fiables.`,
    total: 'Total',
    matchupCell: (deck: string, rival: string, percent: string, record: string, games: string) =>
      `${deck} contra ${rival}: ${percent} victorias (${record}), ${games}`,
  },
  winRateChart: {
    title: '% de victorias en el tiempo',
    hint: (n: number) =>
      `La línea continua es el % acumulado de todas las partidas hasta ese momento; la discontinua, el de las últimas ${n}, que reacciona antes a los cambios.`,
    show: 'Qué mazo mostrar en la gráfica',
    general: 'General (todos mis mazos)',
    cumulative: 'Acumulado',
    rolling: (n: number) => `Últimas ${n}`,
    game: 'Partida',
    lowSample: (games: number, min: number) =>
      `Hacen falta al menos ${min} partidas terminadas para dibujar la gráfica (de momento, ${games}).`,
    summary: (games: string, cumulative: string, rolling: string, n: number) =>
      `% de victorias en ${games}: ${cumulative} acumulado y ${rolling} en las últimas ${n}.`,
    point: (
      index: number,
      date: string,
      result: string,
      cumulative: string,
      rolling: string,
      n: number,
    ) =>
      `Partida ${index} · ${date} · ${result} · acumulado ${cumulative} · últimas ${n}: ${rolling}`,
    hintTap: 'Pasa el ratón o toca la gráfica para ver cada partida.',
  },
  tournament: {
    title: 'Torneo',
    notFound: 'Este torneo no existe.',
    back: 'Volver a los torneos',
    confirmDelete: (name: string, games: number) =>
      `¿Borrar el torneo "${name}"?` +
      (games > 0
        ? ` ${games === 1 ? 'Su partida pasará' : `Sus ${games} partidas pasarán`} a ser normales.`
        : ''),
    active: 'Modo torneo activo',
    closeEdit: 'Cerrar edición',
    finish: 'Terminar torneo',
    result: 'Resultado',
    games: 'Partidas',
    noGames: 'Aún no hay partidas.',
    noGamesActive: 'Las que crees ahora se guardarán aquí.',
    noGamesInactive: 'Activa el torneo para jugarlas.',
    notesPlaceholder: 'Formato, número de jugadores, puesto final...',
    summary: 'Resumen',
    roundRecord: 'por rondas',
    gameRecord: (record: string) => `${record} en partidas`,
    placement: 'Puesto final',
    placementPlaceholder: 'Por ejemplo, 3',
    placementValue: (n: number) => `${n}.º`,
    placementLong: (n: number) => `${n}.º puesto`,
    hideNames: 'Ocultar los nombres de los rivales en la imagen',
    hiddenName: (n: number) => `Rival ${n}`,
    share: 'Compartir resumen',
    sharing: 'Creando la imagen…',
    shared: 'Resumen compartido.',
    downloaded: 'Imagen descargada.',
    shareError: 'No se pudo crear la imagen.',
  },
  tournaments: {
    title: 'Torneos',
    new: 'Nuevo torneo',
    help: {
      before: 'Al crearlo se activa el ',
      mode: 'modo torneo',
      after:
        ': las partidas nuevas se guardan en él, con su ronda, hasta que lo termines. Se ven aparte en el historial, pero siguen contando en las estadísticas.',
    },
    namePlaceholder: 'Liga local de diciembre',
    start: 'Empezar torneo',
    activeNow: { before: 'Ahora mismo estás en ', after: ': se terminará el modo torneo de ese.' },
    yours: 'Tus torneos',
    empty: 'Todavía no has jugado ningún torneo.',
    status: 'Estado',
    actions: 'Acciones',
    active: 'Activo',
    unfinished: 'Sin terminar',
    finish: 'Terminar',
  },
  profiles: {
    title: 'Perfiles',
    intro:
      'Tu ficha, la de tus amigos y una por cada persona contra la que has jugado más de una vez.',
    hidden: (n: number) =>
      n === 1
        ? 'No sale 1 persona contra la que solo has jugado una vez.'
        : `No salen ${n} personas contra las que solo has jugado una vez.`,
    empty: 'Aún no hay perfiles. Se crean al guardar partidas con el nombre del rival.',
    you: 'Tú',
    username: 'Usuario',
    games: 'Partidas',
    lastDeck: 'Último mazo',
    lastGame: 'Última partida',
    notFound: 'Este perfil no existe.',
    backToList: 'Ver todos los perfiles',
    myIntro: 'Tus partidas, tu récord y tus rachas.',
    theirIntro:
      'Las partidas que jugaste contra esta persona; el récord y las rachas son los tuyos contra ella.',
    since: (date: string) => `Perfil creado el ${date}.`,
    myLastDeck: 'Último mazo que jugaste',
    theirLastDeck: 'Último mazo que le viste',
    noDeck: 'Sin datos todavía',
    myRecord: 'Tu récord',
    recordVs: 'Récord contra esta persona',
    noFinished: 'Sin partidas terminadas',
    gamesTitle: 'Partidas',
    noGames: 'Todavía no hay partidas con este perfil.',
    viewProfileOf: (name: string) => `Ver el perfil de ${name}`,
    friend: 'Amigo',
    filterLabel: 'Qué perfiles mostrar',
    filterAll: 'Todos',
    filterFriends: 'Amigos',
    noFriends:
      'Todavía no tienes amigos. Ábrelos desde su perfil y pulsa «Añadir a amigos», o escribe su nombre aquí arriba.',
    addFriend: 'Añadir amigo',
    addFriendLabel: 'Nombre de TCG Live del amigo',
    addFriendPlaceholder: 'Nombre de TCG Live',
    addFriendError: 'Escribe el nombre de otra persona (no el tuyo).',
    addToFriends: 'Añadir a amigos',
    removeFriend: 'Quitar de amigos',
  },
  settings: {
    title: 'Ajustes',
    language: 'Idioma',
    languageHelp: 'El idioma de la app. Los nombres de las cartas y el log siguen en español.',
    languageAuto: 'Automático',
    theme: 'Tema',
    themeHelp: 'Los colores de la app. En automático se usa el modo claro u oscuro del sistema.',
    themeAuto: 'Automático',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    sectionsLabel: 'Secciones de ajustes',
    tabs: {
      general: 'General',
      appearance: 'Apariencia',
      sound: 'Sonido',
      data: 'Datos',
    },
    font: 'Tipo de letra',
    fontHelp:
      'Atkinson Hyperlegible distingue bien las letras que se parecen, como I, l y 1. OpenDyslexic tiene la parte de abajo de cada letra más gruesa para que no «bailen» al leer, y puede ayudar si tienes dislexia.',
    fontSystem: 'La del sistema',
    fontSample: 'Il1 O0 bd pq: coge 6 premios',
    fontSize: 'Tamaño de letra',
    fontSizeHelp: 'Agranda o reduce todos los textos de la app.',
    fontSizes: {
      small: 'Pequeña',
      normal: 'Normal',
      large: 'Grande',
      xlarge: 'Muy grande',
    },
    sound: 'Sonidos',
    soundHelp:
      'Efectos cortos al guardar una partida (distintos si ganas, pierdes o empatas), al elegir premios y cuando algo falla.',
    soundVolume: 'Volumen',
    soundTest: 'Probar',
    playerName: 'Tu nombre en TCG Live',
    playerNameHelp: 'Con él se sabe en el log qué jugador eres tú y cuál es el rival.',
    disk: 'Guardar en el ordenador',
    diskHelp: {
      before: 'Guarda también tus datos en el archivo ',
      middle:
        ' de la carpeta del proyecto, que se actualiza solo con cada cambio. Así no dependen del navegador: si cambias de navegador o borras su historial, al activarlo otra vez se cargan del archivo. La versión anterior queda en ',
      after: '.',
    },
    on: 'Activado',
    off: 'Desactivado',
    lastSaved: (date: string) => `Último guardado: ${date}.`,
    confirmDisk: (date: string, diskGames: number, browserGames: number) =>
      `En el ordenador ya hay datos guardados el ${date} con ${partidas(diskGames)}, y en este navegador hay ${browserGames}.\n\n` +
      'Aceptar: usar los del ordenador.\nCancelar: sustituirlos por los de este navegador.',
    backup: 'Copia de seguridad',
    backupHelp:
      'Descarga todos tus datos en un archivo para guardarlo donde quieras o llevarlo a otro ordenador, y restáuralo cuando lo necesites.',
    download: 'Descargar copia',
    restore: 'Restaurar copia',
    downloaded: (games: number) => `Copia descargada con ${partidas(games)}.`,
    confirmRestore: 'Esto sustituye todos tus datos por los de la copia. ¿Seguir?',
    restored: 'Copia restaurada.',
    invalidJson: 'El archivo no es un JSON válido.',
    notBackup: 'El archivo no es una copia de seguridad de esta app.',
    backupFile: 'partidas-ptcg',
  },
};

export type Messages = typeof es;
