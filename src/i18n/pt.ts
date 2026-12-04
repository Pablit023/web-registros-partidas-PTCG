// Textos de la app en portugués. Tiene las mismas claves que es.ts.

import type { Messages } from './es';

const games = (n: number) => (n === 1 ? '1 partida' : `${n} partidas`);

export const pt: Messages = {
  htmlTitle: 'Registo de partidas PTCG',
  common: {
    save: 'Guardar',
    saved: 'Guardado.',
    cancel: 'Cancelar',
    edit: 'Editar',
    delete: 'Apagar',
    activate: 'Ativar',
    newGame: 'Nova partida',
    name: 'Nome',
    date: 'Data',
    notes: 'Notas',
    unknown: 'Desconhecido',
    finished: 'Terminado',
    games,
    winsShort: 'V-D-E',
    winRate: '% vitórias',
    wins: 'Vitórias',
    opponentDeck: 'Baralho rival',
    opponentName: 'Nome do rival',
    myDeck: 'O meu baralho',
    whoStarted: 'Quem começou?',
    me: 'Eu',
    opponent: 'O rival',
    turns: 'Turnos',
    round: 'Ronda',
    tournament: 'Torneio',
    prize: (n: number) => `Prémio ${n}`,
    translating: 'A traduzir…',
    cardsSummary: (distinct: number, total: number) =>
      `${distinct} cartas diferentes, ${total} no total.`,
  },
  categories: { pokemon: 'Pokémon', trainer: 'Treinador', energy: 'Energia' },
  results: { win: 'Vitória', loss: 'Derrota', tie: 'Empate', pending: 'Em curso' },
  resultLabel: 'Resultado',
  nav: {
    label: 'Principal',
    brand: 'Registo PTCG',
    history: 'Histórico',
    newGame: 'Nova partida',
    tournaments: 'Torneios',
    stats: 'Estatísticas',
    profiles: 'Perfis',
    decks: 'Os meus baralhos',
    meta: 'Meta',
    settings: 'Definições',
    tournamentMode: 'Modo torneio',
  },
  disk: {
    loading: 'A carregar do computador…',
    saving: 'A guardar no computador…',
    saved: (time: string) => `Guardado no computador · ${time}`,
    error: 'Não foi possível guardar no computador',
    unreachable:
      'Não é possível falar com o servidor local. Abra a app com "pnpm dev" ou "pnpm preview".',
  },
  history: {
    title: 'Histórico',
    empty: {
      before: 'Ainda não há partidas. Importe o seu baralho em ',
      link: 'Os meus baralhos',
      after: ' e crie a primeira.',
    },
    filterResult: 'Filtrar por resultado',
    allResults: 'Todos os resultados',
    wins: 'Vitórias',
    losses: 'Derrotas',
    ties: 'Empates',
    inProgress: 'Em curso',
    filterArchetype: 'Filtrar por baralho rival',
    allArchetypes: 'Todos os baralhos rivais',
    filterDeck: 'Filtrar pelo meu baralho',
    allDecks: 'Todos os meus baralhos',
    search: 'Procurar rival, baralho ou notas',
    winsSuffix: (percent: string) => ` · ${percent} vitórias`,
    noMatches: 'Nenhuma partida corresponde aos filtros.',
  },
  gamesTable: {
    result: 'Resultado',
    turnOrder: 'Ordem',
    opponent: 'Rival',
    prizes: 'Prémios',
    first: '1.º',
    second: '2.º',
    roundShort: (n: number) => `R${n}`,
  },
  scope: {
    label: 'Que partidas mostrar',
    casual: 'Partidas normais',
    tournaments: 'Todas as de torneio',
    all: 'Todas as partidas',
    group: 'Torneios',
  },
  tournamentFields: {
    none: 'Nenhum (partida normal)',
    finished: ' (terminado)',
  },
  prizes: {
    chosen: 'Prémios escolhidos',
    remove: 'Tirar dos prémios',
  },
  decks: {
    title: 'Os meus baralhos',
    saved: 'Baralhos guardados',
    empty: 'Ainda não importou nenhum baralho.',
    current: 'Atual',
    cardCount: (n: number) => (n === 1 ? '1 carta' : `${n} cartas`),
    makeCurrent: 'Marcar como atual',
    importTitle: 'Importar baralho',
    importHelp: {
      before: 'No TCG Live abra o baralho, toque em ',
      button: 'Exportar',
      after:
        ' e cole aqui o texto copiado. Ao guardá-lo, os nomes das cartas são traduzidos para espanhol para coincidirem com o registo do jogo.',
    },
    deckName: 'Nome do baralho',
    list: 'Lista',
    makeCurrentCheck: 'Marcar como baralho atual',
    saveDeck: 'Guardar baralho',
    unnamed: 'Baralho sem nome',
    translationError: {
      before: ' O baralho foi guardado; traduza-o depois em ',
      after: '.',
    },
    allTranslated: 'Todas as cartas têm o seu nome em espanhol.',
    missing: {
      before: (cards: string) => `Sem tradução: ${cards}. Escreva-as à mão em `,
      after: ' se no registo aparecerem com outro nome.',
    },
    tcgdexUnreachable: 'Não foi possível ligar ao TCGdex para traduzir as cartas.',
    icons:
      'Ícones do histórico: até 2 Pokémon em inglês, separados por vírgulas. Vazio para os escolher automaticamente',
    listEdit: 'Lista: cole uma nova exportação ou mude as quantidades',
    logNames: 'Nome de cada carta no registo',
    deckCard: 'Carta do baralho',
    logName: 'Nome no registo (espanhol)',
    logNameOf: (card: string) => `Nome no registo de ${card}`,
    translateMissing: 'Traduzir as que faltam',
    saveChanges: 'Guardar alterações',
    confirmDelete: (name: string) => `Apagar o baralho "${name}"? As suas partidas mantêm-se.`,
    images: (stored: number, total: number) =>
      `Imagens das cartas guardadas: ${stored} de ${total}`,
    imagesComplete: ', já aparecem mesmo sem ligação.',
    downloading: 'A transferir…',
    downloadMissing: (n: number) =>
      n === 1 ? 'Transferir a que falta' : `Transferir as ${n} que faltam`,
    imagesFailed:
      'Algumas não foram transferidas: pode não haver ligação ou o TCGdex não ter a sua imagem.',
  },
  deckWarning: (w) =>
    w.type === 'unreadableLine'
      ? `Não se percebeu a linha: "${w.line}"`
      : `O baralho tem ${w.total} cartas em vez de 60.`,
  meta: {
    title: 'Baralhos do meta',
    newDeck: 'Novo baralho',
    restore: (n: number) => `Recuperar ${n} baralhos da lista inicial`,
    add: 'Adicionar baralho',
    help: {
      before: 'A deteção procura no registo as ',
      keyCards: 'cartas-chave',
      middle:
        ' de cada baralho. Escreva uma por linha com o seu peso à frente: 3 para a carta principal, 2 para a sua linha evolutiva, 1 para cartas de apoio. Use o nome espanhol do Pokémon sem dono ("Zoroark ex" encontra "Zoroark ex de N"). Os ',
      icons: 'ícones',
      after:
        ' são até 2 Pokémon em inglês, como no Limitless: "dragapult" ou "kangaskhan-mega". Lista inicial baseada no Limitless TCG, novembro de 2026.',
    },
    search: 'Procurar baralho',
    noMatches: 'Não há baralhos com esse nome.',
    confirmDelete: (name: string, count: number) =>
      `Apagar "${name}"?` +
      (count > 0
        ? ` ${count === 1 ? 'A sua partida passará' : `As suas ${count} partidas passarão`} a "Desconhecido".`
        : ''),
    deckName: 'Nome do baralho',
    icons: 'Ícones',
    iconsPlaceholder: 'Ícones: dragapult, dusknoir',
    iconsHelp: 'Até 2 Pokémon em inglês, separados por vírgulas',
    keyCards: 'Cartas-chave',
  },
  game: {
    title: 'Partida',
    notFound: 'Esta partida não existe.',
    backToHistory: 'Voltar ao histórico',
    winReasons: ['Prémios', 'Desistência', 'Sem Pokémon em jogo', 'Sem cartas no baralho', 'Tempo'],
    confirmDelete: 'Apagar esta partida? Não se pode desfazer.',
    save: 'Guardar partida',
    saveInProgress: 'Guardar em curso',
    saved: 'Partida guardada.',
    prizes: 'Prémios',
    taken: (taken: number, total: number) => `(${taken} de ${total} apanhados)`,
    prizesHelp: 'Toque num prémio para o marcar ou desmarcar como apanhado.',
    prizesMissingHelp:
      ' Os que faltam preenchem-se com os que o registo diz que apanhou, ou adicione-os abaixo.',
    addMissingPrizes: 'Adicionar os prémios que faltam',
    unmatchedPrizes: (cards: string) =>
      `O registo diz que apanhou ${cards}, que não estava entre os prémios escolhidos.`,
    log: 'Registo da partida',
    optional: ' (opcional)',
    logHelp:
      'No TCG Live, no fim, copie o registo e cole-o aqui. É lido assim que o cola. O registo tem de estar em espanhol: ponha o TCG Live em espanhol para jogar.',
    logPlaceholder: 'Preparación\nPablolo23 ha robado 7 cartas de la mano inicial...',
    logSummary: (turns: number, cards: number) => `${turns} turnos · ${cards} cartas do rival`,
    readLog: 'Ler registo',
    unknownOrder: 'Não sei',
    howItEnded: 'Como terminou',
    candidates: 'Baralhos que encaixam no que o rival jogou:',
    keyCardsSeen: (cards: string) => `Cartas-chave vistas: ${cards}`,
    noCandidates: {
      before: 'Nenhuma carta do rival coincide com os baralhos do ',
      link: 'meta',
      after: '. Escolha o baralho à mão ou adicione o dele.',
    },
    notesPlaceholder: 'O que correu bem, o que mudaria...',
    opponentCards: 'Cartas que o rival mostrou',
  },
  logWarning: (w) =>
    w.type === 'noPlayers'
      ? 'Não foram encontrados jogadores no registo.'
      : w.type === 'nameNotFound'
        ? `O seu nome "${w.name}" não aparece no registo (jogadores: ${w.players.join(', ')}). Altere-o nas Definições.`
        : 'Não se encontrou quem ganhou: escolha o resultado à mão.',
  newGame: {
    title: 'Nova partida',
    noDecks: { before: 'Primeiro ', link: 'importe o seu baralho', after: ' do TCG Live.' },
    start: 'Começar partida',
    startWith: (n: number, total: number) => `Começar com ${n}/${total} prémios`,
    tournamentBanner: { before: 'Modo torneio: esta partida é guardada em ', round: ', ronda ' },
    deck: 'Baralho',
    current: ' (atual)',
    game: 'Partida',
    quickHelp:
      'Escolha o baralho do rival e o resultado; o resto é opcional. Se a jogar no TCG Live, pode começá-la sem resultado e colar o registo depois.',
    whoStartedOptional: 'Quem começou? (opcional)',
    notNoted: 'Sem anotar',
    opponentNameOptional: 'Nome do rival (opcional)',
    notesOptional: 'Notas (opcional)',
    missingArchetype: {
      before: 'O baralho do rival não está na lista? Adicione-o em ',
      after: '.',
    },
    prizesOptional: 'Prémios (opcional)',
    prizesTitle: 'As suas 6 cartas de Prémio',
    prizesHelp:
      'Toque nas cartas que ficaram como prémios. No fim, o registo marcará as que apanhou e poderá corrigi-las.',
  },
  stats: {
    title: 'Estatísticas',
    empty: { before: 'As estatísticas vêm das partidas terminadas. ', link: 'Registe uma' },
    games: 'Partidas',
    last10: 'Últimas 10',
    resultLetters: { win: 'V', loss: 'D', tie: 'E' },
    currentStreak: 'Sequência atual',
    bestStreak: 'Melhor sequência',
    streakSince: (date: string) => `desde ${date}`,
    streakTie: 'O último jogo foi um empate',
    noWinStreak: 'Ainda sem vitórias',
    streakDates: (from: string, to: string) => (from === to ? from : `de ${from} a ${to}`),
    detection: 'Deteção certa',
    detectionDetail: (correct: number, checked: number) => `${correct} de ${checked} sem corrigir`,
    byArchetype: 'Contra cada baralho rival',
    byDeck: 'Com cada um dos meus baralhos',
    byTurnOrder: 'Conforme quem começa',
    noDeck: 'Sem baralho',
    first: 'A começar primeiro',
    second: 'A começar segundo',
    firstRate: 'Começo primeiro',
    firstRateDetail: (first: number, known: number) => `${first} de ${known} partidas`,
    turnOrderMissing: (n: number) =>
      n === 1
        ? '1 partida não indica quem começou e não conta nestas tabelas.'
        : `${n} partidas não indicam quem começou e não contam nestas tabelas.`,
    turnOrderByDeck: 'Primeiro ou segundo com cada baralho',
    turnOrderByArchetype: 'Primeiro ou segundo contra cada baralho rival',
    turnOrderHint:
      'A % de vitórias a começar primeiro e segundo, e quantos pontos a mais ganha a começar primeiro.',
    difference: 'Diferença',
    points: (n: string) => `${n} p.p.`,
    matchups: 'Matriz de confrontos',
    matchupsHint:
      'Os meus baralhos nas linhas e os baralhos rivais nas colunas. Toque numa célula para ver essas partidas no histórico.',
    matchupsLowSample: (n: number) =>
      `As células esbatidas e com * têm menos de ${n} partidas: ainda pouco fiáveis.`,
    total: 'Total',
    matchupCell: (deck: string, rival: string, percent: string, record: string, games: string) =>
      `${deck} contra ${rival}: ${percent} vitórias (${record}), ${games}`,
  },
  winRateChart: {
    title: '% de vitórias ao longo do tempo',
    hint: (n: number) =>
      `A linha contínua é a % acumulada de todas as partidas até esse momento; a tracejada abrange as últimas ${n} e reage mais depressa às mudanças.`,
    show: 'Que baralho mostrar no gráfico',
    general: 'Geral (todos os meus baralhos)',
    cumulative: 'Acumulada',
    rolling: (n: number) => `Últimas ${n}`,
    game: 'Partida',
    lowSample: (games: number, min: number) =>
      `São precisos pelo menos ${min} partidas terminadas para desenhar o gráfico (para já, ${games}).`,
    summary: (games: string, cumulative: string, rolling: string, n: number) =>
      `% de vitórias em ${games}: ${cumulative} acumulada e ${rolling} nas últimas ${n}.`,
    point: (
      index: number,
      date: string,
      result: string,
      cumulative: string,
      rolling: string,
      n: number,
    ) =>
      `Partida ${index} · ${date} · ${result} · acumulada ${cumulative} · últimas ${n}: ${rolling}`,
    hintTap: 'Passe o rato ou toque no gráfico para ver cada partida.',
  },
  tournament: {
    title: 'Torneio',
    notFound: 'Este torneio não existe.',
    back: 'Voltar aos torneios',
    confirmDelete: (name: string, count: number) =>
      `Apagar o torneio "${name}"?` +
      (count > 0
        ? ` ${count === 1 ? 'A sua partida passará' : `As suas ${count} partidas passarão`} a ser normais.`
        : ''),
    active: 'Modo torneio ativo',
    closeEdit: 'Fechar edição',
    finish: 'Terminar torneio',
    result: 'Balanço',
    games: 'Partidas',
    noGames: 'Ainda não há partidas.',
    noGamesActive: 'As que criar agora serão guardadas aqui.',
    noGamesInactive: 'Ative o torneio para as jogar.',
    notesPlaceholder: 'Formato, número de jogadores, posição final...',
  },
  tournaments: {
    title: 'Torneios',
    new: 'Novo torneio',
    help: {
      before: 'Ao criá-lo ativa-se o ',
      mode: 'modo torneio',
      after:
        ': as partidas novas são guardadas nele, com a sua ronda, até o terminar. Aparecem à parte no histórico, mas continuam a contar nas estatísticas.',
    },
    namePlaceholder: 'Liga local de dezembro',
    start: 'Começar torneio',
    activeNow: { before: 'Neste momento está em ', after: ': o seu modo torneio vai terminar.' },
    yours: 'Os seus torneios',
    empty: 'Ainda não jogou nenhum torneio.',
    status: 'Estado',
    actions: 'Ações',
    active: 'Ativo',
    unfinished: 'Por terminar',
    finish: 'Terminar',
  },
  profiles: {
    title: 'Perfis',
    intro:
      'A sua ficha, as dos seus amigos e uma para cada pessoa contra quem jogou mais de uma vez.',
    hidden: (n: number) =>
      n === 1
        ? '1 pessoa contra quem só jogou uma vez não aparece.'
        : `${n} pessoas contra quem só jogou uma vez não aparecem.`,
    empty: 'Ainda não há perfis. São criados ao guardar partidas com o nome do rival.',
    you: 'Você',
    username: 'Utilizador',
    games: 'Partidas',
    lastDeck: 'Último baralho',
    lastGame: 'Última partida',
    notFound: 'Este perfil não existe.',
    backToList: 'Ver todos os perfis',
    myIntro: 'As suas partidas, o seu registo e as suas sequências.',
    theirIntro:
      'As partidas que jogou contra esta pessoa; o registo e as sequências são os seus contra ela.',
    since: (date: string) => `Perfil criado a ${date}.`,
    myLastDeck: 'Último baralho que jogou',
    theirLastDeck: 'Último baralho que lhe viu',
    noDeck: 'Ainda sem dados',
    myRecord: 'O seu registo',
    recordVs: 'Registo contra esta pessoa',
    noFinished: 'Sem partidas terminadas',
    gamesTitle: 'Partidas',
    noGames: 'Ainda não há partidas com este perfil.',
    viewProfileOf: (name: string) => `Ver o perfil de ${name}`,
    friend: 'Amigo',
    filterLabel: 'Que perfis mostrar',
    filterAll: 'Todos',
    filterFriends: 'Amigos',
    noFriends:
      'Ainda não tem amigos. Abra o perfil deles e carregue em «Adicionar aos amigos», ou escreva o nome aqui em cima.',
    addFriend: 'Adicionar amigo',
    addFriendLabel: 'Nome do amigo no TCG Live',
    addFriendPlaceholder: 'Nome no TCG Live',
    addFriendError: 'Escreva o nome de outra pessoa (não o seu).',
    addToFriends: 'Adicionar aos amigos',
    removeFriend: 'Remover dos amigos',
  },
  settings: {
    title: 'Definições',
    language: 'Idioma',
    languageHelp: 'O idioma da app. Os nomes das cartas e o registo do jogo continuam em espanhol.',
    languageAuto: 'Automático',
    theme: 'Tema',
    themeHelp: 'As cores da app. Em automático, usa-se o modo claro ou escuro do sistema.',
    themeAuto: 'Automático',
    themeLight: 'Claro',
    themeDark: 'Escuro',
    sectionsLabel: 'Secções das definições',
    tabs: {
      general: 'Geral',
      appearance: 'Aspeto',
      sound: 'Som',
      data: 'Dados',
    },
    font: 'Tipo de letra',
    fontHelp:
      'Atkinson Hyperlegible distingue bem os caracteres parecidos, como I, l e 1. OpenDyslexic tem a parte de baixo de cada letra mais grossa para que não «dancem» ao ler, e pode ajudar se tiveres dislexia.',
    fontSystem: 'Do sistema',
    fontSample: 'Il1 O0 bd pq: apanha 6 prémios',
    fontSize: 'Tamanho do texto',
    fontSizeHelp: 'Aumenta ou reduz todos os textos da app.',
    fontSizes: {
      small: 'Pequeno',
      normal: 'Normal',
      large: 'Grande',
      xlarge: 'Muito grande',
    },
    sound: 'Sons',
    soundHelp:
      'Efeitos curtos ao guardar uma partida (diferentes para vitória, derrota ou empate), ao escolher prémios e quando algo falha.',
    soundVolume: 'Volume',
    soundTest: 'Testar',
    playerName: 'O seu nome no TCG Live',
    playerNameHelp: 'Com ele sabe-se no registo que jogador é você e qual é o rival.',
    disk: 'Guardar no computador',
    diskHelp: {
      before: 'Guarda também os seus dados no ficheiro ',
      middle:
        ' da pasta do projeto, que se atualiza sozinho a cada alteração. Assim não dependem do navegador: se mudar de navegador ou apagar o histórico, ao ativá-lo de novo são carregados do ficheiro. A versão anterior fica em ',
      after: '.',
    },
    on: 'Ativado',
    off: 'Desativado',
    lastSaved: (date: string) => `Último guardado: ${date}.`,
    confirmDisk: (date: string, diskGames: number, browserGames: number) =>
      `No computador já há dados guardados a ${date} com ${games(diskGames)}, e neste navegador há ${browserGames}.\n\n` +
      'OK: usar os do computador.\nCancelar: substituí-los pelos deste navegador.',
    backup: 'Cópia de segurança',
    backupHelp:
      'Transfira todos os seus dados para um ficheiro para o guardar onde quiser ou levar para outro computador, e restaure-o quando precisar.',
    download: 'Transferir cópia',
    restore: 'Restaurar cópia',
    downloaded: (count: number) => `Cópia transferida com ${games(count)}.`,
    confirmRestore: 'Isto substitui todos os seus dados pelos da cópia. Continuar?',
    restored: 'Cópia restaurada.',
    invalidJson: 'O ficheiro não é um JSON válido.',
    notBackup: 'O ficheiro não é uma cópia de segurança desta app.',
    backupFile: 'partidas-ptcg',
  },
};
