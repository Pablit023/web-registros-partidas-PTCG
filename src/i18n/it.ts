// Textos de la app en italiano. Tiene las mismas claves que es.ts.

import type { Messages } from './es';

const games = (n: number) => (n === 1 ? '1 partita' : `${n} partite`);

export const it: Messages = {
  htmlTitle: 'Registro partite PTCG',
  common: {
    save: 'Salva',
    saved: 'Salvato.',
    cancel: 'Annulla',
    edit: 'Modifica',
    delete: 'Elimina',
    activate: 'Attiva',
    newGame: 'Nuova partita',
    name: 'Nome',
    date: 'Data',
    notes: 'Note',
    unknown: 'Sconosciuto',
    finished: 'Terminato',
    games,
    winsShort: 'V-S-P',
    winRate: '% vittorie',
    wins: 'Vittorie',
    opponentDeck: 'Mazzo avversario',
    opponentName: "Nome dell'avversario",
    myDeck: 'Il mio mazzo',
    whoStarted: 'Chi ha iniziato?',
    me: 'Io',
    opponent: "L'avversario",
    turns: 'Turni',
    round: 'Round',
    tournament: 'Torneo',
    prize: (n: number) => `Premio ${n}`,
    translating: 'Traduzione…',
    cardsSummary: (distinct: number, total: number) =>
      `${distinct} carte diverse, ${total} in totale.`,
  },
  categories: { pokemon: 'Pokémon', trainer: 'Allenatore', energy: 'Energia' },
  results: { win: 'Vittoria', loss: 'Sconfitta', tie: 'Pareggio', pending: 'In corso' },
  resultLabel: 'Risultato',
  nav: {
    label: 'Principale',
    brand: 'Registro PTCG',
    history: 'Cronologia',
    newGame: 'Nuova partita',
    tournaments: 'Tornei',
    stats: 'Statistiche',
    profiles: 'Profili',
    decks: 'I miei mazzi',
    meta: 'Meta',
    settings: 'Impostazioni',
    tournamentMode: 'Modalità torneo',
  },
  disk: {
    loading: 'Caricamento dal computer…',
    saving: 'Salvataggio sul computer…',
    saved: (time: string) => `Salvato sul computer · ${time}`,
    error: 'Impossibile salvare sul computer',
    unreachable:
      'Impossibile raggiungere il server locale. Apri l\'app con "pnpm dev" o "pnpm preview".',
  },
  history: {
    title: 'Cronologia',
    empty: {
      before: 'Ancora nessuna partita. Importa il tuo mazzo in ',
      link: 'I miei mazzi',
      after: ' e crea la prima.',
    },
    filterResult: 'Filtra per risultato',
    allResults: 'Tutti i risultati',
    wins: 'Vittorie',
    losses: 'Sconfitte',
    ties: 'Pareggi',
    inProgress: 'In corso',
    filterArchetype: 'Filtra per mazzo avversario',
    allArchetypes: 'Tutti i mazzi avversari',
    filterDeck: 'Filtra per il mio mazzo',
    allDecks: 'Tutti i miei mazzi',
    search: 'Cerca avversario, mazzo o note',
    winsSuffix: (percent: string) => ` · ${percent} vittorie`,
    noMatches: 'Nessuna partita corrisponde ai filtri.',
  },
  gamesTable: {
    result: 'Risultato',
    turnOrder: 'Ordine',
    opponent: 'Avversario',
    prizes: 'Premi',
    first: '1º',
    second: '2º',
    roundShort: (n: number) => `R${n}`,
  },
  scope: {
    label: 'Quali partite mostrare',
    casual: 'Partite normali',
    tournaments: 'Tutte quelle di torneo',
    all: 'Tutte le partite',
    group: 'Tornei',
  },
  tournamentFields: {
    none: 'Nessuno (partita normale)',
    finished: ' (terminato)',
  },
  prizes: {
    chosen: 'Premi scelti',
    remove: 'Togli dai premi',
  },
  decks: {
    title: 'I miei mazzi',
    saved: 'Mazzi salvati',
    empty: 'Non hai ancora importato nessun mazzo.',
    current: 'Attuale',
    cardCount: (n: number) => (n === 1 ? '1 carta' : `${n} carte`),
    makeCurrent: 'Segna come attuale',
    importTitle: 'Importa mazzo',
    importHelp: {
      before: 'In TCG Live apri il mazzo, premi ',
      button: 'Esporta',
      after:
        ' e incolla qui il testo copiato. Al salvataggio i nomi delle carte vengono tradotti in spagnolo per coincidere con il registro di gioco.',
    },
    deckName: 'Nome del mazzo',
    list: 'Lista',
    makeCurrentCheck: 'Segna come mazzo attuale',
    saveDeck: 'Salva mazzo',
    unnamed: 'Mazzo senza nome',
    translationError: {
      before: ' Il mazzo è stato salvato; traducilo più tardi da ',
      after: '.',
    },
    allTranslated: 'Tutte le carte hanno il loro nome in spagnolo.',
    missing: {
      before: (cards: string) => `Senza traduzione: ${cards}. Scrivile a mano in `,
      after: ' se nel registro compaiono con un altro nome.',
    },
    tcgdexUnreachable: 'Impossibile collegarsi a TCGdex per tradurre le carte.',
    icons:
      'Icone della cronologia: fino a 2 Pokémon in inglese, separati da virgole. Vuoto per sceglierle in automatico',
    listEdit: 'Lista: incolla una nuova esportazione o cambia le quantità',
    logNames: 'Nome di ogni carta nel registro',
    deckCard: 'Carta del mazzo',
    logName: 'Nome nel registro (spagnolo)',
    logNameOf: (card: string) => `Nome nel registro di ${card}`,
    translateMissing: 'Traduci quelle mancanti',
    saveChanges: 'Salva modifiche',
    confirmDelete: (name: string) => `Eliminare il mazzo "${name}"? Le sue partite restano.`,
    images: (stored: number, total: number) =>
      `Immagini delle carte salvate: ${stored} su ${total}`,
    imagesComplete: ', si vedono anche senza connessione.',
    downloading: 'Download…',
    downloadMissing: (n: number) =>
      n === 1 ? 'Scarica quella mancante' : `Scarica le ${n} mancanti`,
    imagesFailed:
      'Alcune non sono state scaricate: forse manca la connessione o TCGdex non ha la loro immagine.',
  },
  deckWarning: (w) =>
    w.type === 'unreadableLine'
      ? `Riga non compresa: "${w.line}"`
      : `Il mazzo ha ${w.total} carte invece di 60.`,
  meta: {
    title: 'Mazzi del meta',
    newDeck: 'Nuovo mazzo',
    restore: (n: number) => `Recupera ${n} mazzi dalla lista iniziale`,
    add: 'Aggiungi mazzo',
    help: {
      before: 'Il rilevamento cerca nel registro le ',
      keyCards: 'carte chiave',
      middle:
        ' di ogni mazzo. Scrivine una per riga con il suo peso davanti: 3 per la carta principale, 2 per la sua linea evolutiva, 1 per le carte di supporto. Usa il nome spagnolo del Pokémon senza proprietario ("Zoroark ex" trova "Zoroark ex de N"). Le ',
      icons: 'icone',
      after:
        ' sono fino a 2 Pokémon in inglese, come su Limitless: "dragapult" o "kangaskhan-mega". Lista iniziale basata su Limitless TCG, novembre 2026.',
    },
    search: 'Cerca mazzo',
    noMatches: 'Nessun mazzo con quel nome.',
    confirmDelete: (name: string, count: number) =>
      `Eliminare "${name}"?` +
      (count > 0
        ? ` ${count === 1 ? 'La sua partita passerà' : `Le sue ${count} partite passeranno`} a "Sconosciuto".`
        : ''),
    deckName: 'Nome del mazzo',
    icons: 'Icone',
    iconsPlaceholder: 'Icone: dragapult, dusknoir',
    iconsHelp: 'Fino a 2 Pokémon in inglese, separati da virgole',
    keyCards: 'Carte chiave',
  },
  game: {
    title: 'Partita',
    notFound: 'Questa partita non esiste.',
    backToHistory: 'Torna alla cronologia',
    winReasons: ['Premi', 'Resa', 'Nessun Pokémon in gioco', 'Mazzo finito', 'Tempo'],
    confirmDelete: 'Eliminare questa partita? Non si può annullare.',
    save: 'Salva partita',
    saveInProgress: 'Salva in corso',
    saved: 'Partita salvata.',
    prizes: 'Premi',
    taken: (taken: number, total: number) => `(${taken} su ${total} presi)`,
    prizesHelp: 'Premi un premio per segnarlo o non segnarlo come preso.',
    prizesMissingHelp:
      ' Quelli mancanti si completano con quelli che il registro dice che hai preso, oppure aggiungili qui sotto.',
    addMissingPrizes: 'Aggiungi i premi mancanti',
    unmatchedPrizes: (cards: string) =>
      `Il registro dice che hai preso ${cards}, che non era tra i premi scelti.`,
    log: 'Registro della partita',
    optional: ' (facoltativo)',
    logHelp:
      'In TCG Live, alla fine, copia il registro e incollalo qui. Viene letto appena lo incolli. Il registro deve essere in spagnolo: imposta TCG Live in spagnolo per giocare.',
    logPlaceholder: 'Preparación\nPablolo23 ha robado 7 cartas de la mano inicial...',
    logSummary: (turns: number, cards: number) => `${turns} turni · ${cards} carte dell'avversario`,
    readLog: 'Leggi registro',
    unknownOrder: 'Non so',
    howItEnded: "Com'è finita",
    candidates: "Mazzi che corrispondono a ciò che ha giocato l'avversario:",
    keyCardsSeen: (cards: string) => `Carte chiave viste: ${cards}`,
    noCandidates: {
      before: "Nessuna carta dell'avversario corrisponde ai mazzi del ",
      link: 'meta',
      after: '. Scegli il mazzo a mano o aggiungi il suo.',
    },
    notesPlaceholder: 'Cosa è andato bene, cosa cambieresti...',
    opponentCards: "Carte mostrate dall'avversario",
  },
  logWarning: (w) =>
    w.type === 'noPlayers'
      ? 'Nessun giocatore trovato nel registro.'
      : w.type === 'nameNotFound'
        ? `Il tuo nome "${w.name}" non compare nel registro (giocatori: ${w.players.join(', ')}). Cambialo nelle Impostazioni.`
        : 'Non si è trovato chi ha vinto: scegli il risultato a mano.',
  newGame: {
    title: 'Nuova partita',
    noDecks: { before: 'Prima ', link: 'importa il tuo mazzo', after: ' da TCG Live.' },
    start: 'Inizia partita',
    startWith: (n: number, total: number) => `Inizia con ${n}/${total} premi`,
    tournamentBanner: {
      before: 'Modalità torneo: questa partita viene salvata in ',
      round: ', round ',
    },
    deck: 'Mazzo',
    current: ' (attuale)',
    game: 'Partita',
    quickHelp:
      "Scegli il mazzo dell'avversario e il risultato; il resto è facoltativo. Se la giochi in TCG Live, puoi iniziarla senza risultato e incollare il registro dopo.",
    whoStartedOptional: 'Chi ha iniziato? (facoltativo)',
    notNoted: 'Non annotato',
    opponentNameOptional: "Nome dell'avversario (facoltativo)",
    notesOptional: 'Note (facoltativo)',
    missingArchetype: {
      before: "Il mazzo dell'avversario non è nella lista? Aggiungilo in ",
      after: '.',
    },
    prizesOptional: 'Premi (facoltativo)',
    prizesTitle: 'Le tue 6 carte Premio',
    prizesHelp:
      'Premi le carte rimaste come premi. Alla fine, il registro segnerà quelle che hai preso e potrai correggerle.',
  },
  stats: {
    title: 'Statistiche',
    empty: { before: 'Le statistiche vengono dalle partite terminate. ', link: 'Registrane una' },
    games: 'Partite',
    last10: 'Ultime 10',
    resultLetters: { win: 'V', loss: 'S', tie: 'P' },
    currentStreak: 'Serie attuale',
    bestStreak: 'Serie migliore',
    streakSince: (date: string) => `dal ${date}`,
    streakTie: 'L’ultima partita è finita in pareggio',
    noWinStreak: 'Ancora nessuna vittoria',
    streakDates: (from: string, to: string) => (from === to ? from : `dal ${from} al ${to}`),
    detection: 'Rilevamento corretto',
    detectionDetail: (correct: number, checked: number) => `${correct} su ${checked} non corretti`,
    byArchetype: 'Contro ogni mazzo avversario',
    byDeck: 'Con ciascuno dei miei mazzi',
    byTurnOrder: 'In base a chi inizia',
    noDeck: 'Senza mazzo',
    first: 'Iniziando per primo',
    second: 'Iniziando per secondo',
    firstRate: 'Inizio per primo',
    firstRateDetail: (first: number, known: number) => `${first} su ${known} partite`,
    turnOrderMissing: (n: number) =>
      n === 1
        ? '1 partita non indica chi ha iniziato e non conta in queste tabelle.'
        : `${n} partite non indicano chi ha iniziato e non contano in queste tabelle.`,
    turnOrderByDeck: 'Primo o secondo con ogni mazzo',
    turnOrderByArchetype: 'Primo o secondo contro ogni mazzo avversario',
    turnOrderHint:
      'La % di vittorie iniziando per primo e per secondo, e quanti punti in più vinci iniziando per primo.',
    difference: 'Differenza',
    points: (n: string) => `${n} pt`,
    matchups: 'Matrice dei matchup',
    matchupsHint:
      'I miei mazzi nelle righe e i mazzi avversari nelle colonne. Tocca una cella per vedere quelle partite nella cronologia.',
    matchupsLowSample: (n: number) =>
      `Le celle sbiadite con * hanno meno di ${n} partite: ancora poco affidabili.`,
    total: 'Totale',
    matchupCell: (deck: string, rival: string, percent: string, record: string, games: string) =>
      `${deck} contro ${rival}: ${percent} vittorie (${record}), ${games}`,
  },
  winRateChart: {
    title: '% di vittorie nel tempo',
    hint: (n: number) =>
      `La linea continua è la % cumulata di tutte le partite fino a quel momento; quella tratteggiata riguarda le ultime ${n} e reagisce prima ai cambiamenti.`,
    show: 'Quale mazzo mostrare nel grafico',
    general: 'Generale (tutti i miei mazzi)',
    cumulative: 'Cumulata',
    rolling: (n: number) => `Ultime ${n}`,
    game: 'Partita',
    lowSample: (games: number, min: number) =>
      `Servono almeno ${min} partite concluse per disegnare il grafico (finora ${games}).`,
    summary: (games: string, cumulative: string, rolling: string, n: number) =>
      `% di vittorie in ${games}: ${cumulative} cumulata e ${rolling} nelle ultime ${n}.`,
    point: (
      index: number,
      date: string,
      result: string,
      cumulative: string,
      rolling: string,
      n: number,
    ) =>
      `Partita ${index} · ${date} · ${result} · cumulata ${cumulative} · ultime ${n}: ${rolling}`,
    hintTap: 'Passa il mouse o tocca il grafico per vedere ogni partita.',
  },
  tournament: {
    title: 'Torneo',
    notFound: 'Questo torneo non esiste.',
    back: 'Torna ai tornei',
    confirmDelete: (name: string, count: number) =>
      `Eliminare il torneo "${name}"?` +
      (count > 0
        ? ` ${count === 1 ? 'La sua partita diventerà normale' : `Le sue ${count} partite diventeranno normali`}.`
        : ''),
    active: 'Modalità torneo attiva',
    closeEdit: 'Chiudi modifica',
    finish: 'Termina torneo',
    result: 'Bilancio',
    games: 'Partite',
    noGames: 'Ancora nessuna partita.',
    noGamesActive: 'Quelle che crei ora verranno salvate qui.',
    noGamesInactive: 'Attiva il torneo per giocarle.',
    notesPlaceholder: 'Formato, numero di giocatori, posizione finale...',
  },
  tournaments: {
    title: 'Tornei',
    new: 'Nuovo torneo',
    help: {
      before: 'Creandolo si attiva la ',
      mode: 'modalità torneo',
      after:
        ': le nuove partite vengono salvate lì, con il loro round, finché non lo termini. Si vedono a parte nella cronologia, ma contano ancora nelle statistiche.',
    },
    namePlaceholder: 'Lega locale di dicembre',
    start: 'Inizia torneo',
    activeNow: {
      before: 'In questo momento sei in ',
      after: ': la sua modalità torneo terminerà.',
    },
    yours: 'I tuoi tornei',
    empty: 'Non hai ancora giocato nessun torneo.',
    status: 'Stato',
    actions: 'Azioni',
    active: 'Attivo',
    unfinished: 'Non terminato',
    finish: 'Termina',
  },
  profiles: {
    title: 'Profili',
    intro:
      'La tua scheda, quelle dei tuoi amici e una per ogni persona contro cui hai giocato più di una volta.',
    hidden: (n: number) =>
      n === 1
        ? '1 persona affrontata una sola volta non compare.'
        : `${n} persone affrontate una sola volta non compaiono.`,
    empty: 'Ancora nessun profilo. Si creano quando salvi partite con il nome dell’avversario.',
    you: 'Tu',
    username: 'Nome utente',
    games: 'Partite',
    lastDeck: 'Ultimo mazzo',
    lastGame: 'Ultima partita',
    notFound: 'Questo profilo non esiste.',
    backToList: 'Vedi tutti i profili',
    myIntro: 'Le tue partite, il tuo record e le tue serie.',
    theirIntro:
      'Le partite giocate contro questa persona; record e serie sono i tuoi contro di lei.',
    since: (date: string) => `Profilo creato il ${date}.`,
    myLastDeck: 'Ultimo mazzo che hai giocato',
    theirLastDeck: 'Ultimo mazzo che le hai visto',
    noDeck: 'Ancora nessun dato',
    myRecord: 'Il tuo record',
    recordVs: 'Record contro questa persona',
    noFinished: 'Nessuna partita finita',
    gamesTitle: 'Partite',
    noGames: 'Ancora nessuna partita con questo profilo.',
    viewProfileOf: (name: string) => `Vedi il profilo di ${name}`,
    friend: 'Amico',
    filterLabel: 'Quali profili mostrare',
    filterAll: 'Tutti',
    filterFriends: 'Amici',
    noFriends:
      'Non hai ancora amici. Apri il loro profilo e premi «Aggiungi agli amici», oppure scrivi il loro nome qui sopra.',
    addFriend: 'Aggiungi amico',
    addFriendLabel: 'Nome TCG Live dell’amico',
    addFriendPlaceholder: 'Nome TCG Live',
    addFriendError: 'Scrivi il nome di un’altra persona (non il tuo).',
    addToFriends: 'Aggiungi agli amici',
    removeFriend: 'Rimuovi dagli amici',
    searchLabel: 'Cerca un profilo per nome utente',
    searchPlaceholder: 'Cerca per nome',
    filterArchetype: 'Filtra per mazzo avversario che gli hai visto',
    allArchetypes: 'Qualsiasi mazzo avversario',
    sortLabel: 'Ordina profili',
    sorts: {
      recent: 'Ultima partita',
      games: 'Più partite',
      winRate: 'Miglior % di vittorie',
      name: 'Nome (A-Z)',
    },
    noResults: 'Nessun profilo corrisponde alla ricerca.',
  },
  settings: {
    title: 'Impostazioni',
    language: 'Lingua',
    languageHelp:
      "La lingua dell'app. I nomi delle carte e il registro di gioco restano in spagnolo.",
    languageAuto: 'Automatica',
    theme: 'Tema',
    themeHelp: "I colori dell'app. In automatico si usa la modalità chiara o scura del sistema.",
    themeAuto: 'Automatico',
    themeLight: 'Chiaro',
    themeDark: 'Scuro',
    sectionsLabel: 'Sezioni delle impostazioni',
    tabs: {
      general: 'Generale',
      appearance: 'Aspetto',
      sound: 'Suono',
      data: 'Dati',
    },
    font: 'Carattere',
    fontHelp:
      'Atkinson Hyperlegible distingue bene i caratteri simili, come I, l e 1. OpenDyslexic ha la parte bassa di ogni lettera più spessa perché non «ballino» durante la lettura, e può aiutare in caso di dislessia.',
    fontSystem: 'Carattere di sistema',
    fontSample: 'Il1 O0 bd pq: prendi 6 premi',
    fontSize: 'Dimensione del testo',
    fontSizeHelp: 'Ingrandisce o riduce tutti i testi dell’app.',
    fontSizes: {
      small: 'Piccola',
      normal: 'Normale',
      large: 'Grande',
      xlarge: 'Molto grande',
    },
    sound: 'Suoni',
    soundHelp:
      'Effetti brevi quando salvi una partita (diversi per vittoria, sconfitta o pareggio), quando scegli i premi e quando qualcosa va storto.',
    soundVolume: 'Volume',
    soundTest: 'Prova',
    playerName: 'Il tuo nome in TCG Live',
    playerNameHelp: "Serve a capire nel registro quale giocatore sei tu e quale è l'avversario.",
    disk: 'Salva sul computer',
    diskHelp: {
      before: 'Salva i tuoi dati anche nel file ',
      middle:
        ' della cartella del progetto, aggiornato a ogni modifica. Così non dipendono dal browser: se cambi browser o cancelli la cronologia, riattivandolo vengono caricati dal file. La versione precedente resta in ',
      after: '.',
    },
    on: 'Attivo',
    off: 'Disattivo',
    lastSaved: (date: string) => `Ultimo salvataggio: ${date}.`,
    confirmDisk: (date: string, diskGames: number, browserGames: number) =>
      `Sul computer ci sono già dati salvati il ${date} con ${games(diskGames)}, e in questo browser ce ne sono ${browserGames}.\n\n` +
      'OK: usa quelli del computer.\nAnnulla: sostituiscili con quelli di questo browser.',
    backup: 'Backup',
    backupHelp:
      'Scarica tutti i tuoi dati in un file da conservare dove vuoi o portare su un altro computer, e ripristinalo quando ti serve.',
    download: 'Scarica backup',
    restore: 'Ripristina backup',
    downloaded: (count: number) => `Backup scaricato con ${games(count)}.`,
    confirmRestore: 'Questo sostituisce tutti i tuoi dati con quelli del backup. Continuare?',
    restored: 'Backup ripristinato.',
    invalidJson: 'Il file non è un JSON valido.',
    notBackup: "Il file non è un backup di quest'app.",
    backupFile: 'partite-ptcg',
  },
};
