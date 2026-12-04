// Textos de la app en francés. Tiene las mismas claves que es.ts.

import type { Messages } from './es';

const games = (n: number) => (n <= 1 ? `${n} partie` : `${n} parties`);

export const fr: Messages = {
  htmlTitle: 'Journal de parties PTCG',
  common: {
    save: 'Enregistrer',
    saved: 'Enregistré.',
    cancel: 'Annuler',
    edit: 'Modifier',
    delete: 'Supprimer',
    activate: 'Activer',
    newGame: 'Nouvelle partie',
    name: 'Nom',
    date: 'Date',
    notes: 'Notes',
    unknown: 'Inconnu',
    finished: 'Terminé',
    games,
    winsShort: 'V-D-N',
    winRate: '% victoires',
    wins: 'Victoires',
    opponentDeck: 'Deck adverse',
    opponentName: "Nom de l'adversaire",
    myDeck: 'Mon deck',
    whoStarted: 'Qui a commencé ?',
    me: 'Moi',
    opponent: "L'adversaire",
    turns: 'Tours',
    round: 'Ronde',
    tournament: 'Tournoi',
    prize: (n: number) => `Récompense ${n}`,
    translating: 'Traduction…',
    cardsSummary: (distinct: number, total: number) =>
      `${distinct} cartes différentes, ${total} au total.`,
  },
  categories: { pokemon: 'Pokémon', trainer: 'Dresseur', energy: 'Énergie' },
  results: { win: 'Victoire', loss: 'Défaite', tie: 'Égalité', pending: 'En cours' },
  resultLabel: 'Résultat',
  nav: {
    label: 'Principal',
    brand: 'Journal PTCG',
    history: 'Historique',
    newGame: 'Nouvelle partie',
    tournaments: 'Tournois',
    stats: 'Statistiques',
    profiles: 'Profils',
    decks: 'Mes decks',
    meta: 'Méta',
    settings: 'Réglages',
    tournamentMode: 'Mode tournoi',
  },
  disk: {
    loading: "Chargement depuis l'ordinateur…",
    saving: "Enregistrement sur l'ordinateur…",
    saved: (time: string) => `Enregistré sur l'ordinateur · ${time}`,
    error: "Impossible d'enregistrer sur l'ordinateur",
    unreachable:
      'Impossible de joindre le serveur local. Ouvrez l\'app avec "pnpm dev" ou "pnpm preview".',
  },
  history: {
    title: 'Historique',
    empty: {
      before: 'Aucune partie pour le moment. Importez votre deck dans ',
      link: 'Mes decks',
      after: ' et créez la première.',
    },
    filterResult: 'Filtrer par résultat',
    allResults: 'Tous les résultats',
    wins: 'Victoires',
    losses: 'Défaites',
    ties: 'Égalités',
    inProgress: 'En cours',
    filterArchetype: 'Filtrer par deck adverse',
    allArchetypes: 'Tous les decks adverses',
    filterDeck: 'Filtrer par mon deck',
    allDecks: 'Tous mes decks',
    search: 'Chercher un adversaire, un deck ou des notes',
    winsSuffix: (percent: string) => ` · ${percent} de victoires`,
    noMatches: 'Aucune partie ne correspond aux filtres.',
  },
  gamesTable: {
    result: 'Résultat',
    turnOrder: 'Ordre',
    opponent: 'Adversaire',
    prizes: 'Récompenses',
    first: '1er',
    second: '2e',
    roundShort: (n: number) => `R${n}`,
  },
  scope: {
    label: 'Quelles parties afficher',
    casual: 'Parties normales',
    tournaments: 'Toutes les parties de tournoi',
    all: 'Toutes les parties',
    group: 'Tournois',
  },
  tournamentFields: {
    none: 'Aucun (partie normale)',
    finished: ' (terminé)',
  },
  prizes: {
    chosen: 'Récompenses choisies',
    remove: 'Retirer des récompenses',
  },
  decks: {
    title: 'Mes decks',
    saved: 'Decks enregistrés',
    empty: "Vous n'avez encore importé aucun deck.",
    current: 'Actuel',
    cardCount: (n: number) => (n <= 1 ? `${n} carte` : `${n} cartes`),
    makeCurrent: 'Définir comme actuel',
    importTitle: 'Importer un deck',
    importHelp: {
      before: 'Dans TCG Live, ouvrez le deck, appuyez sur ',
      button: 'Exporter',
      after:
        " et collez ici le texte copié. À l'enregistrement, les noms des cartes sont traduits en espagnol pour correspondre au journal de partie.",
    },
    deckName: 'Nom du deck',
    list: 'Liste',
    makeCurrentCheck: 'En faire mon deck actuel',
    saveDeck: 'Enregistrer le deck',
    unnamed: 'Deck sans nom',
    translationError: {
      before: ' Le deck a été enregistré ; traduisez-le plus tard depuis ',
      after: '.',
    },
    allTranslated: 'Toutes les cartes ont leur nom en espagnol.',
    missing: {
      before: (cards: string) => `Sans traduction : ${cards}. Saisissez-les dans `,
      after: ' si le journal les affiche sous un autre nom.',
    },
    tcgdexUnreachable: 'Impossible de se connecter à TCGdex pour traduire les cartes.',
    icons:
      "Icônes de l'historique : jusqu'à 2 Pokémon en anglais, séparés par des virgules. Vide pour les choisir automatiquement",
    listEdit: 'Liste : collez un nouvel export ou changez les quantités',
    logNames: 'Nom de chaque carte dans le journal',
    deckCard: 'Carte du deck',
    logName: 'Nom dans le journal (espagnol)',
    logNameOf: (card: string) => `Nom dans le journal de ${card}`,
    translateMissing: 'Traduire celles qui manquent',
    saveChanges: 'Enregistrer les modifications',
    confirmDelete: (name: string) => `Supprimer le deck « ${name} » ? Ses parties sont conservées.`,
    images: (stored: number, total: number) =>
      `Images des cartes enregistrées : ${stored} sur ${total}`,
    imagesComplete: ', elles s’affichent même sans connexion.',
    downloading: 'Téléchargement…',
    downloadMissing: (n: number) =>
      n === 1 ? 'Télécharger celle qui manque' : `Télécharger les ${n} qui manquent`,
    imagesFailed:
      "Certaines n'ont pas pu être téléchargées : il n'y a peut-être pas de connexion, ou TCGdex n'a pas leur image.",
  },
  deckWarning: (w) =>
    w.type === 'unreadableLine'
      ? `Ligne non comprise : « ${w.line} »`
      : `Le deck a ${w.total} cartes au lieu de 60.`,
  meta: {
    title: 'Decks du méta',
    newDeck: 'Nouveau deck',
    restore: (n: number) => `Récupérer ${n} decks de la liste initiale`,
    add: 'Ajouter un deck',
    help: {
      before: 'La détection cherche dans le journal les ',
      keyCards: 'cartes clés',
      middle:
        " de chaque deck. Écrivez-en une par ligne précédée de son poids : 3 pour la carte principale, 2 pour sa lignée d'évolution, 1 pour les cartes de soutien. Utilisez le nom espagnol du Pokémon sans son propriétaire (« Zoroark ex » trouve « Zoroark ex de N »). Les ",
      icons: 'icônes',
      after:
        " sont jusqu'à 2 Pokémon en anglais, comme sur Limitless : « dragapult » ou « kangaskhan-mega ». Liste initiale basée sur Limitless TCG, novembre 2026.",
    },
    search: 'Chercher un deck',
    noMatches: 'Aucun deck avec ce nom.',
    confirmDelete: (name: string, count: number) =>
      `Supprimer « ${name} » ?` +
      (count > 0 ? ` Ses ${games(count)} passeront à « Inconnu ».` : ''),
    deckName: 'Nom du deck',
    icons: 'Icônes',
    iconsPlaceholder: 'Icônes : dragapult, dusknoir',
    iconsHelp: "Jusqu'à 2 Pokémon en anglais, séparés par des virgules",
    keyCards: 'Cartes clés',
  },
  game: {
    title: 'Partie',
    notFound: "Cette partie n'existe pas.",
    backToHistory: "Retour à l'historique",
    winReasons: ['Récompenses', 'Abandon', 'Plus de Pokémon en jeu', 'Deck vide', 'Temps'],
    confirmDelete: 'Supprimer cette partie ? Cette action est irréversible.',
    save: 'Enregistrer la partie',
    saveInProgress: 'Enregistrer en cours',
    saved: 'Partie enregistrée.',
    prizes: 'Récompenses',
    taken: (taken: number, total: number) => `(${taken} sur ${total} prises)`,
    prizesHelp: 'Appuyez sur une récompense pour la marquer ou non comme prise.',
    prizesMissingHelp:
      ' Celles qui manquent sont complétées avec celles que le journal dit que vous avez prises, ou ajoutez-les ci-dessous.',
    addMissingPrizes: 'Ajouter les récompenses manquantes',
    unmatchedPrizes: (cards: string) =>
      `Le journal dit que vous avez pris ${cards}, qui ne faisait pas partie des récompenses choisies.`,
    log: 'Journal de la partie',
    optional: ' (facultatif)',
    logHelp:
      'Dans TCG Live, à la fin, copiez le journal et collez-le ici. Il est lu dès que vous le collez. Le journal doit être en espagnol : mettez TCG Live en espagnol pour jouer.',
    logPlaceholder: 'Preparación\nPablolo23 ha robado 7 cartas de la mano inicial...',
    logSummary: (turns: number, cards: number) => `${turns} tours · ${cards} cartes adverses`,
    readLog: 'Lire le journal',
    unknownOrder: 'Je ne sais pas',
    howItEnded: 'Comment elle a fini',
    candidates: "Decks qui correspondent à ce qu'a joué l'adversaire :",
    keyCardsSeen: (cards: string) => `Cartes clés vues : ${cards}`,
    noCandidates: {
      before: "Aucune carte de l'adversaire ne correspond aux decks du ",
      link: 'méta',
      after: '. Choisissez le deck à la main ou ajoutez le sien.',
    },
    notesPlaceholder: "Ce qui s'est bien passé, ce que vous changeriez...",
    opponentCards: "Cartes montrées par l'adversaire",
  },
  logWarning: (w) =>
    w.type === 'noPlayers'
      ? 'Aucun joueur trouvé dans le journal.'
      : w.type === 'nameNotFound'
        ? `Votre nom « ${w.name} » n'apparaît pas dans le journal (joueurs : ${w.players.join(', ')}). Changez-le dans les Réglages.`
        : 'Impossible de trouver qui a gagné : choisissez le résultat à la main.',
  newGame: {
    title: 'Nouvelle partie',
    noDecks: { before: "D'abord, ", link: 'importez votre deck', after: ' depuis TCG Live.' },
    start: 'Commencer la partie',
    startWith: (n: number, total: number) => `Commencer avec ${n}/${total} récompenses`,
    tournamentBanner: {
      before: 'Mode tournoi : cette partie est enregistrée dans ',
      round: ', ronde ',
    },
    deck: 'Deck',
    current: ' (actuel)',
    game: 'Partie',
    quickHelp:
      "Choisissez le deck de l'adversaire et le résultat ; le reste est facultatif. Si vous la jouez dans TCG Live, vous pouvez la commencer sans résultat et coller le journal ensuite.",
    whoStartedOptional: 'Qui a commencé ? (facultatif)',
    notNoted: 'Non noté',
    opponentNameOptional: "Nom de l'adversaire (facultatif)",
    notesOptional: 'Notes (facultatif)',
    missingArchetype: {
      before: "Le deck de l'adversaire n'est pas dans la liste ? Ajoutez-le dans ",
      after: '.',
    },
    prizesOptional: 'Récompenses (facultatif)',
    prizesTitle: 'Vos 6 cartes Récompense',
    prizesHelp:
      'Appuyez sur les cartes devenues récompenses. À la fin, le journal marquera celles que vous avez prises et vous pourrez les corriger.',
  },
  stats: {
    title: 'Statistiques',
    empty: {
      before: 'Les statistiques viennent des parties terminées. ',
      link: 'Enregistrez-en une',
    },
    games: 'Parties',
    last10: '10 dernières',
    resultLetters: { win: 'V', loss: 'D', tie: 'N' },
    currentStreak: 'Série en cours',
    bestStreak: 'Meilleure série',
    streakSince: (date: string) => `depuis le ${date}`,
    streakTie: 'La dernière partie était un match nul',
    noWinStreak: 'Pas encore de victoire',
    streakDates: (from: string, to: string) => (from === to ? from : `du ${from} au ${to}`),
    detection: 'Détection correcte',
    detectionDetail: (correct: number, checked: number) =>
      `${correct} sur ${checked} non corrigées`,
    byArchetype: 'Contre chaque deck adverse',
    byDeck: 'Avec chacun de mes decks',
    byTurnOrder: 'Selon qui commence',
    noDeck: 'Sans deck',
    first: 'En commençant',
    second: 'En second',
    firstRate: 'Je commence',
    firstRateDetail: (first: number, known: number) => `${first} sur ${known} parties`,
    turnOrderMissing: (n: number) =>
      n <= 1
        ? `${n} partie n'indique pas qui a commencé et ne compte pas dans ces tableaux.`
        : `${n} parties n'indiquent pas qui a commencé et ne comptent pas dans ces tableaux.`,
    turnOrderByDeck: 'En premier ou en second avec chaque deck',
    turnOrderByArchetype: 'En premier ou en second contre chaque deck adverse',
    turnOrderHint:
      'Le % de victoires en commençant et en second, et combien de points de plus vous gagnez en commençant.',
    difference: 'Écart',
    points: (n: string) => `${n} pts`,
    matchups: 'Matrice des matchups',
    matchupsHint:
      "Mes decks en lignes et les decks adverses en colonnes. Touchez une case pour voir ces parties dans l'historique.",
    matchupsLowSample: (n: number) =>
      `Les cases estompées avec * ont moins de ${n} parties : encore peu fiables.`,
    total: 'Total',
    matchupCell: (deck: string, rival: string, percent: string, record: string, games: string) =>
      `${deck} contre ${rival} : ${percent} de victoires (${record}), ${games}`,
  },
  winRateChart: {
    title: '% de victoires dans le temps',
    hint: (n: number) =>
      `La ligne continue est le % cumulé de toutes les parties jusque-là ; la ligne pointillée porte sur les ${n} dernières et réagit plus vite aux changements.`,
    show: 'Quel deck afficher dans le graphique',
    general: 'Global (tous mes decks)',
    cumulative: 'Cumulé',
    rolling: (n: number) => `${n} dernières`,
    game: 'Partie',
    lowSample: (games: number, min: number) =>
      `Il faut au moins ${min} parties terminées pour tracer le graphique (${games} pour l’instant).`,
    summary: (games: string, cumulative: string, rolling: string, n: number) =>
      `% de victoires sur ${games} : ${cumulative} cumulé et ${rolling} sur les ${n} dernières.`,
    point: (
      index: number,
      date: string,
      result: string,
      cumulative: string,
      rolling: string,
      n: number,
    ) =>
      `Partie ${index} · ${date} · ${result} · cumulé ${cumulative} · ${n} dernières : ${rolling}`,
    hintTap: 'Survolez ou touchez le graphique pour voir chaque partie.',
  },
  tournament: {
    title: 'Tournoi',
    notFound: "Ce tournoi n'existe pas.",
    back: 'Retour aux tournois',
    confirmDelete: (name: string, count: number) =>
      `Supprimer le tournoi « ${name} » ?` +
      (count > 0 ? ` Ses ${games(count)} deviendront normales.` : ''),
    active: 'Mode tournoi actif',
    closeEdit: 'Fermer la modification',
    finish: 'Terminer le tournoi',
    result: 'Bilan',
    games: 'Parties',
    noGames: 'Aucune partie pour le moment.',
    noGamesActive: 'Celles que vous créez maintenant seront enregistrées ici.',
    noGamesInactive: 'Activez le tournoi pour les jouer.',
    notesPlaceholder: 'Format, nombre de joueurs, classement final...',
  },
  tournaments: {
    title: 'Tournois',
    new: 'Nouveau tournoi',
    help: {
      before: 'Le créer active le ',
      mode: 'mode tournoi',
      after:
        " : les nouvelles parties y sont enregistrées, avec leur ronde, jusqu'à ce que vous le terminiez. Elles apparaissent à part dans l'historique, mais comptent toujours dans les statistiques.",
    },
    namePlaceholder: 'Ligue locale de décembre',
    start: 'Commencer le tournoi',
    activeNow: {
      before: 'Vous êtes actuellement dans ',
      after: ' : son mode tournoi prendra fin.',
    },
    yours: 'Vos tournois',
    empty: "Vous n'avez encore joué aucun tournoi.",
    status: 'État',
    actions: 'Actions',
    active: 'Actif',
    unfinished: 'Non terminé',
    finish: 'Terminer',
  },
  profiles: {
    title: 'Profils',
    intro:
      'Votre fiche, celles de vos amis et une pour chaque personne contre qui vous avez joué plus d’une fois.',
    hidden: (n: number) =>
      n === 1
        ? '1 personne affrontée une seule fois n’apparaît pas.'
        : `${n} personnes affrontées une seule fois n’apparaissent pas.`,
    empty:
      'Pas encore de profils. Ils se créent quand vous enregistrez des parties avec le nom de l’adversaire.',
    you: 'Vous',
    username: 'Pseudo',
    games: 'Parties',
    lastDeck: 'Dernier deck',
    lastGame: 'Dernière partie',
    notFound: 'Ce profil n’existe pas.',
    backToList: 'Voir tous les profils',
    myIntro: 'Vos parties, votre bilan et vos séries.',
    theirIntro:
      'Les parties jouées contre cette personne ; le bilan et les séries sont les vôtres contre elle.',
    since: (date: string) => `Profil créé le ${date}.`,
    myLastDeck: 'Dernier deck que vous avez joué',
    theirLastDeck: 'Dernier deck que vous lui avez vu',
    noDeck: 'Pas encore de données',
    myRecord: 'Votre bilan',
    recordVs: 'Bilan contre cette personne',
    noFinished: 'Aucune partie terminée',
    gamesTitle: 'Parties',
    noGames: 'Pas encore de parties avec ce profil.',
    viewProfileOf: (name: string) => `Voir le profil de ${name}`,
    friend: 'Ami',
    filterLabel: 'Quels profils afficher',
    filterAll: 'Tous',
    filterFriends: 'Amis',
    noFriends:
      'Vous n’avez pas encore d’amis. Ouvrez leur profil et appuyez sur « Ajouter aux amis », ou saisissez leur nom ci-dessus.',
    addFriend: 'Ajouter un ami',
    addFriendLabel: 'Nom TCG Live de l’ami',
    addFriendPlaceholder: 'Nom TCG Live',
    addFriendError: 'Saisissez le nom d’une autre personne (pas le vôtre).',
    addToFriends: 'Ajouter aux amis',
    removeFriend: 'Retirer des amis',
    searchLabel: 'Rechercher un profil par nom d’utilisateur',
    searchPlaceholder: 'Rechercher par nom',
    filterArchetype: 'Filtrer par deck adverse que vous leur avez vu',
    allArchetypes: 'N’importe quel deck adverse',
    sortLabel: 'Trier les profils',
    sorts: {
      recent: 'Dernière partie',
      games: 'Plus de parties',
      winRate: 'Meilleur % de victoires',
      name: 'Nom (A-Z)',
    },
    noResults: 'Aucun profil ne correspond à la recherche.',
  },
  settings: {
    title: 'Réglages',
    language: 'Langue',
    languageHelp:
      "La langue de l'app. Les noms des cartes et le journal de partie restent en espagnol.",
    languageAuto: 'Automatique',
    theme: 'Thème',
    themeHelp:
      "Les couleurs de l'app. En automatique, le mode clair ou sombre du système est utilisé.",
    themeAuto: 'Automatique',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    sectionsLabel: 'Sections des paramètres',
    tabs: {
      general: 'Général',
      appearance: 'Apparence',
      sound: 'Son',
      data: 'Données',
    },
    font: 'Police',
    fontHelp:
      'Atkinson Hyperlegible distingue bien les caractères qui se ressemblent, comme I, l et 1. OpenDyslexic a le bas de chaque lettre plus épais pour qu’elles ne « bougent » pas à la lecture, et peut aider en cas de dyslexie.',
    fontSystem: 'Police du système',
    fontSample: 'Il1 O0 bd pq : prends 6 récompenses',
    fontSize: 'Taille du texte',
    fontSizeHelp: 'Agrandit ou réduit tous les textes de l’app.',
    fontSizes: {
      small: 'Petite',
      normal: 'Normale',
      large: 'Grande',
      xlarge: 'Très grande',
    },
    sound: 'Sons',
    soundHelp:
      "Effets courts quand tu enregistres une partie (différents selon victoire, défaite ou égalité), quand tu choisis les récompenses et en cas d'erreur.",
    soundVolume: 'Volume',
    soundTest: 'Tester',
    playerName: 'Votre nom dans TCG Live',
    playerNameHelp:
      "Il permet de savoir quel joueur du journal est vous et lequel est l'adversaire.",
    disk: "Enregistrer sur l'ordinateur",
    diskHelp: {
      before: 'Enregistre aussi vos données dans le fichier ',
      middle:
        ' du dossier du projet, mis à jour à chaque modification. Ainsi, elles ne dépendent pas du navigateur : si vous changez de navigateur ou effacez son historique, elles sont rechargées depuis le fichier en le réactivant. La version précédente reste dans ',
      after: '.',
    },
    on: 'Activé',
    off: 'Désactivé',
    lastSaved: (date: string) => `Dernier enregistrement : ${date}.`,
    confirmDisk: (date: string, diskGames: number, browserGames: number) =>
      `L'ordinateur a déjà des données enregistrées le ${date} avec ${games(diskGames)}, et ce navigateur en a ${browserGames}.\n\n` +
      "OK : utiliser celles de l'ordinateur.\nAnnuler : les remplacer par celles de ce navigateur.",
    backup: 'Sauvegarde',
    backupHelp:
      "Téléchargez toutes vos données dans un fichier pour le garder où vous voulez ou l'emporter sur un autre ordinateur, et restaurez-le quand vous en avez besoin.",
    download: 'Télécharger la sauvegarde',
    restore: 'Restaurer la sauvegarde',
    downloaded: (count: number) => `Sauvegarde téléchargée avec ${games(count)}.`,
    confirmRestore: 'Cela remplace toutes vos données par celles de la sauvegarde. Continuer ?',
    restored: 'Sauvegarde restaurée.',
    invalidJson: "Le fichier n'est pas un JSON valide.",
    notBackup: "Le fichier n'est pas une sauvegarde de cette app.",
    backupFile: 'parties-ptcg',
  },
};
