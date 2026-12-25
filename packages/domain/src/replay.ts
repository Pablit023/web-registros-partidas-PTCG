// Convierte el log de una partida en una repetición: una lista de jugadas, cada una con el tablero tal
// como queda después. El log solo cuenta lo que ve quien lo exportó, así que hay cosas que no se pueden
// saber: las cartas que roba el rival o cuál de dos Pokémon iguales de la Banca recibe algo. En ese caso
// se elige el más probable. Una línea que no se entiende se enseña como texto y no cambia el tablero.

import { findPlayers } from './logParser';
import { PRIZE_COUNT } from './prizes';

/** 0 es de quien es el log (sale abajo) y 1, su rival. */
export type Side = 0 | 1;

export interface PokemonInPlay {
  /** El mismo durante toda la partida, aunque evolucione o cambie de sitio. */
  id: number;
  name: string;
  /** Las cartas que tiene debajo, de la primera a la última. */
  stages: string[];
  attached: string[];
  damage: number;
  /** Condición Especial, como «Confundido». */
  condition: string | null;
  /** Acaba de quedar Fuera de Combate: en la jugada siguiente ya no está. */
  knockedOut: boolean;
}

export interface ReplaySide {
  active: PokemonInPlay | null;
  bench: PokemonInPlay[];
  /** Una entrada por carta; null si el log no dice cuál es. */
  hand: (string | null)[];
  /** Las que quedan por coger. */
  prizes: number;
  discard: string[];
}

export interface ReplayBoard {
  sides: [ReplaySide, ReplaySide];
  stadium: { name: string; side: Side } | null;
}

export type StepKind =
  | 'setup'
  | 'turn'
  | 'play'
  | 'stadium'
  | 'bench'
  | 'evolve'
  | 'attach'
  | 'retreat'
  | 'promote'
  | 'ability'
  | 'attack'
  | 'effect'
  | 'knockout'
  | 'prize'
  | 'result'
  | 'other';

export interface ReplayStep {
  kind: StepKind;
  /** De quién es la jugada, o null si no es de nadie. */
  side: Side | null;
  /** 0 en la preparación. */
  turn: number;
  /** De quién es el turno; null en la preparación. */
  turnSide: Side | null;
  /** La línea del log. */
  text: string;
  /** Lo que pasó a raíz de la jugada. */
  details: string[];
  /** La carta que se juega, para enseñarla en grande. */
  card: string | null;
  /** El Pokémon que hace algo. */
  actor: number | null;
  /** Los que reciben daño, con cuánto, o algo (0). */
  targets: { id: number; damage: number }[];
  board: ReplayBoard;
}

export interface Replay {
  /** Quién exportó el log y su rival. */
  players: [string, string];
  turns: number;
  winner: Side | null;
  steps: ReplayStep[];
  /** Las líneas que no se han entendido. */
  unread: string[];
}

/**
 * Cómo se llama el rival en un log compartido. Lleva un signo que no puede llevar un nombre de usuario,
 * así que no se confunde con el de nadie.
 */
export const HIDDEN_RIVAL = 'Rival·';

const HAND_SIZE = 7;

/** Lo que solo repite la línea de encima. */
const HIDDEN = /^\d+ cartas robadas/;
/** Une Energías que saca de la baraja; las demás cartas y habilidades, del descarte. */
const ATTACHES_FROM_DECK = /^Denis$/;
/** Las une de la mano. */
const ATTACHES_FROM_HAND = /^Llama Dorada$/;
/** Baraja cartas del descarte, no de la mano. */
const RECYCLES = /^Reciclaje de Energía$/;
/** Pasa una Energía de un Pokémon a otro. */
const MOVES_ENERGY = /^Interruptor de Energía$/;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const numberOf = (text: string) => (/^una?$/i.test(text) ? 1 : Number(text));

const linesOf = (log: string) =>
  log
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');

/**
 * Quién exportó el log: el único del que se ve la mano inicial. Null si no se puede saber, por ejemplo
 * porque el log está cortado.
 */
export function logOwner(log: string): string | null {
  const lines = linesOf(log);
  const owners = lines.flatMap((line, i) => {
    const player = /^(\S+) ha robado \d+ cartas de la mano inicial/.exec(line)?.[1];
    return player && /^[•·*]/.test(lines[i + 2] ?? '') ? [player] : [];
  });
  return owners.length === 1 ? (owners[0] ?? null) : null;
}

/**
 * Los dos jugadores, primero el dueño del log. Null si no son dos o si no se sabe cuál es: `playerName`
 * solo hace falta cuando el log no lo deja claro.
 */
export function replayPlayers(log: string, playerName = ''): [string, string] | null {
  const players = findPlayers(log);
  if (players.length !== 2) return null;
  const wanted = playerName.trim().toLowerCase();
  const owner = logOwner(log) ?? players.find((name) => name.toLowerCase() === wanted);
  const rival = players.find((name) => name !== owner);
  return owner && rival ? [owner, rival] : null;
}

/** Si de una partida se puede hacer una repetición: hacen falta los dos jugadores y algún turno. */
export function hasReplay(log: string, playerName = ''): boolean {
  return /^\s*Turno de \S+\s*$/m.test(log) && replayPlayers(log, playerName) !== null;
}

/**
 * El log para enseñárselo a otra persona: el dueño sale con `owner` y el rival con HIDDEN_RIVAL, en todos
 * los sitios donde aparezcan. Null si no se sabe quién es quién, para no enseñar nunca un nombre por error.
 * `alsoRival` es el nombre del rival apuntado en la partida, por si es otro.
 */
export function shareableLog(
  log: string,
  playerName: string,
  { owner, alsoRival = '' }: { owner: string; alsoRival?: string },
): string | null {
  const players = replayPlayers(log, playerName);
  if (!players) return null;
  const names = new Map([[players[0].toLowerCase(), owner]]);
  for (const name of [players[1], alsoRival.trim()]) {
    const key = name.toLowerCase();
    if (key && !names.has(key)) names.set(key, HIDDEN_RIVAL);
  }
  // Los más largos primero, por si uno empieza como otro.
  const alternatives = [...names.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}_])`,
    'giu',
  );
  return log.replace(pattern, (name) => names.get(name.toLowerCase()) ?? HIDDEN_RIVAL);
}

export function buildReplay(log: string, playerName = ''): Replay | null {
  const players = replayPlayers(log, playerName);
  if (!players) return null;
  const replay = new ReplayReader(players, linesOf(log)).read();
  return replay.turns > 0 ? replay : null;
}

const emptySide = (): ReplaySide => ({
  active: null,
  bench: [],
  hand: [],
  prizes: PRIZE_COUNT,
  discard: [],
});

const inPlay = (side: ReplaySide): PokemonInPlay[] =>
  (side.active ? [side.active, ...side.bench] : side.bench).filter((p) => !p.knockedOut);

const other = (side: Side): Side => (side === 0 ? 1 : 0);

/** El que cae: las cartas que llevaba, unidas o debajo, y si era el Activo. */
interface Fall {
  cards: string[];
  /** Null si la partida acaba ahí, porque ya no sale nadie en su lugar. */
  wasActive: boolean | null;
}

/** Lo que puede salir entre una baja y el nuevo Activo. */
const CONSEQUENCES =
  /^[-¡•·*]|^Se (?:ha|han) (?:añadido|descartado|activado)|ha cogido (?:una|\d+) cartas? de Premio/;

/** Lo que se está listando debajo de una línea, como «• Dreepy, Budew». */
type Listing = (cards: string[]) => void;

class ReplayReader {
  private readonly board: ReplayBoard = { sides: [emptySide(), emptySide()], stadium: null };
  private readonly steps: ReplayStep[] = [];
  private readonly unread: string[] = [];
  private readonly player: string;
  /** «El Clefairy ex de Lylia de Ana»: el nombre y su dueño. */
  private readonly owned: string;
  private readonly knockedOut: RegExp;
  private readonly promoted: RegExp;
  private readonly rules: [RegExp, (match: string[], isDetail: boolean) => void][];
  private index = 0;
  private lastId = 0;
  private turn = 0;
  private turnSide: Side | null = null;
  private winner: Side | null = null;
  private listing: Listing | null = null;
  /** Los que han caído en esta tanda: el log cuenta después qué cartas llevaban. */
  private fallen: { side: Side; name: string }[] = [];
  /** El que se acaba de retirar: el que ocupa su sitio es otro, aunque se llame igual. */
  private retreated: number | null = null;
  /** En qué turno entró en juego o evolucionó cada Pokémon: ese turno no puede evolucionar. */
  private readonly arrived = new Map<number, number>();
  /** En qué turno usó una habilidad cada uno: casi todas son de una vez por turno. */
  private readonly used = new Map<number, number>();

  constructor(
    private readonly players: [string, string],
    private readonly lines: string[],
  ) {
    const names = [...players].sort((a, b) => b.length - a.length).map(escapeRegExp);
    this.player = `(${names.join('|')})`;
    this.owned = `(?:[Ee]l|[Ll]a|[Ll]os|[Ll]as) (.+) de ${this.player}`;
    this.knockedOut = new RegExp(`^¡?${this.owned} ha quedado Fuera de Combate`);
    this.promoted = new RegExp(`^${this.owned} pasa a estar en el Puesto Activo`);
    this.rules = this.createRules();
  }

  read(): Replay {
    for (; this.index < this.lines.length; this.index += 1) {
      this.readLine(this.lines[this.index] ?? '');
      const step = this.steps.at(-1);
      if (step) step.board = structuredClone(this.board);
    }
    const { players, turn: turns, winner, steps, unread } = this;
    return { players, turns, winner, steps, unread };
  }

  private side(side: Side): ReplaySide {
    return this.board.sides[side];
  }

  private sideOf(player: string | undefined): Side {
    return player === this.players[0] ? 0 : 1;
  }

  private get step(): ReplayStep | undefined {
    return this.steps.at(-1);
  }

  private readLine(line: string) {
    const list = /^[•·*]\s*(.+)$/.exec(line)?.[1];
    if (list) {
      const cards = list.split(/,\s+/).map((name) => name.trim());
      this.addToDetail(list);
      this.listing?.(cards);
      return;
    }
    this.listing = null;
    const isDetail = line.startsWith('-');
    const text = line.replace(/^-\s*/, '');
    for (const [pattern, apply] of this.rules) {
      const match = pattern.exec(text);
      if (!match) continue;
      const step = this.step;
      apply([text, ...match.slice(1)], isDetail);
      // Lo que no abre una jugada nueva es parte de la anterior.
      if (this.step === step && !HIDDEN.test(text)) step?.details.push(text);
      return;
    }
    this.unread.push(line);
    if (isDetail && this.step) this.step.details.push(text);
    else this.open('other', null, text);
  }

  /** Una lista completa la frase que tiene encima. */
  private addToDetail(list: string) {
    const step = this.step;
    if (!step) return;
    const last = step.details.length - 1;
    const previous = step.details[last];
    if (previous === undefined) step.details.push(list);
    else if (/[.:]$/.test(previous) || !previous.includes(': '))
      step.details[last] = `${previous.replace(/[.:]$/, '')}: ${list}`;
    else step.details[last] = `${previous}, ${list}`;
  }

  /** Empieza una jugada. En la preparación todo va en una sola. */
  private open(kind: StepKind, side: Side | null, text: string, card: string | null = null) {
    if (this.turn === 0 && this.steps.length > 0 && kind !== 'result') return;
    if (kind !== 'knockout' && kind !== 'prize') this.fallen = [];
    if (kind !== 'promote') this.retreated = null;
    this.usedAbility = '';
    this.removeFallen();
    this.steps.push({
      kind: this.turn === 0 && kind !== 'result' ? 'setup' : kind,
      side,
      turn: this.turn,
      turnSide: this.turnSide,
      text,
      details: [],
      card,
      actor: null,
      targets: [],
      board: this.board,
    });
  }

  private removeFallen() {
    for (const side of this.board.sides) {
      const gone = [side.active, ...side.bench].filter((p) => p?.knockedOut);
      for (const pokemon of gone) {
        if (pokemon) side.discard.push(...cardsOf(pokemon));
      }
      if (side.active?.knockedOut) side.active = null;
      side.bench = side.bench.filter((p) => !p.knockedOut);
    }
  }

  private add(side: Side, name: string, isActive: boolean): PokemonInPlay {
    this.lastId += 1;
    const pokemon: PokemonInPlay = {
      id: this.lastId,
      name,
      stages: [],
      attached: [],
      damage: 0,
      condition: null,
      knockedOut: false,
    };
    this.arrived.set(pokemon.id, this.turn);
    const { bench, active } = this.side(side);
    if (isActive && !active) this.side(side).active = pokemon;
    else bench.push(pokemon);
    return pokemon;
  }

  /** El Pokémon de ese nombre. Si hay varios, el que más puntos saque en `score`. */
  private find(
    side: Side,
    name: string,
    score: (pokemon: PokemonInPlay) => number = () => 0,
  ): PokemonInPlay | undefined {
    let best: PokemonInPlay | undefined;
    for (const pokemon of inPlay(this.side(side))) {
      if (pokemon.name === name && (!best || score(pokemon) > score(best))) best = pokemon;
    }
    return best;
  }

  private isActive(side: Side, pokemon: PokemonInPlay): boolean {
    return this.side(side).active === pokemon;
  }

  /** El de la zona que dice el log. Si el tablero no cuadra y no está, se pone. */
  private at(
    side: Side,
    name: string,
    active: boolean,
    score: (pokemon: PokemonInPlay) => number = () => 0,
  ): PokemonInPlay {
    const found = this.find(
      side,
      name,
      (p) => (this.isActive(side, p) === active ? 1000 : 0) + score(p),
    );
    return found ?? this.add(side, name, active);
  }

  private draw(side: Side, count: number) {
    const { hand } = this.side(side);
    const start = hand.length;
    hand.push(...Array.from({ length: count }, () => null));
    // Si debajo salen sus nombres, sustituyen a las desconocidas.
    this.listing = (cards) => {
      cards.slice(0, count).forEach((card, i) => {
        hand[start + i] = card;
      });
    };
  }

  /** Quita una carta de la mano: la que se llama así o, si no se había visto, una desconocida. */
  private takeFromHand(side: Side, name: string | null) {
    const { hand } = this.side(side);
    const known = name === null ? -1 : hand.indexOf(name);
    const unknown = hand.indexOf(null);
    if (known >= 0) hand.splice(known, 1);
    else if (unknown >= 0) {
      hand.splice(unknown, 1);
      if (name !== null) this.reveal(side, name);
    }
    // De la propia se sabe todo: si no hay ninguna por conocer, la que se va no era de la mano.
    else if (name === null && side === 1) hand.pop();
  }

  /**
   * En la mano propia solo se desconocen las cartas que quedan tras un mulligan. Al salir una, ya se sabe
   * que estaba ahí desde el principio.
   */
  private reveal(side: Side, name: string) {
    if (side !== 0) return;
    for (const { board } of this.steps.slice(0, -1)) {
      const { hand } = board.sides[side];
      const unknown = hand.indexOf(null);
      if (unknown >= 0) hand[unknown] = name;
    }
  }

  /** Una carta que une otra carta no viene de la mano. */
  private takeFromPlay(side: Side, card: string, receiver: PokemonInPlay) {
    const played = this.step?.card ?? '';
    if (ATTACHES_FROM_DECK.test(played)) return;
    if (ATTACHES_FROM_HAND.test(this.usedAbility)) {
      this.takeFromHand(side, card);
      return;
    }
    let from = this.side(side).discard;
    if (MOVES_ENERGY.test(played)) {
      // El log no dice de cuál: lo normal es quitársela a uno de la Banca.
      const area = this.side(side);
      const giver = [...area.bench, ...(area.active ? [area.active] : [])].find(
        (p) => p !== receiver && p.attached.includes(card),
      );
      from = giver?.attached ?? [];
    }
    const index = from.lastIndexOf(card);
    if (index >= 0) from.splice(index, 1);
  }

  /** Quita `count` cartas de la mano. Si debajo salen sus nombres, se quitan esas. */
  private takeSome(side: Side, count: number, done: (cards: string[]) => void = () => undefined) {
    if (/^[•·*]/.test(this.lines[this.index + 1] ?? '')) {
      this.listing = (cards) => {
        for (const card of cards) this.takeFromHand(side, card);
        done(cards);
      };
      return;
    }
    for (let i = 0; i < count; i += 1) this.takeFromHand(side, null);
  }

  private promote(side: Side, name: string) {
    const area = this.side(side);
    if (area.active?.name === name && area.active.id !== this.retreated) return;
    const next = this.find(
      side,
      name,
      (p) => (p.id === this.retreated ? -1000 : 0) + p.attached.length,
    );
    const previous = area.active;
    area.bench = area.bench.filter((p) => p !== next);
    if (previous) this.toBench(area, previous);
    area.active = null;
    if (next) area.active = next;
    else this.add(side, name, true);
  }

  private toBench(area: ReplaySide, pokemon: PokemonInPlay) {
    pokemon.condition = null;
    area.bench.push(pokemon);
  }

  private evolve(side: Side, from: string, active: boolean, into: string) {
    this.takeFromHand(side, into);
    const pokemon = this.at(
      side,
      from,
      active,
      // El que acaba de entrar en juego no puede; entre los demás, el que tiene Energías.
      (p) => (this.arrived.get(p.id) === this.turn ? 0 : 100) + p.attached.length,
    );
    pokemon.stages.push(pokemon.name);
    pokemon.name = into;
    pokemon.condition = null;
    this.arrived.set(pokemon.id, this.turn);
    if (this.step) this.step.actor = pokemon.id;
  }

  /**
   * De quién es el Pokémon que recibe contadores. El log pone a veces a quien hace el efecto en vez de al
   * dueño, así que se mira quién tiene uno, quién cae después y qué efecto es.
   */
  private ownerOfHit(name: string, said: Side): Side {
    const has = ([0, 1] as const).filter((side) => this.find(side, name));
    if (has.length === 1) return has[0] ?? said;
    if (has.length === 0) return said;
    for (const line of this.lines.slice(this.index + 1)) {
      const fallen = this.knockedOut.exec(line);
      if (fallen?.[1] === name) return this.sideOf(fallen[2]);
      if (!fallen && !/^[-•·*]/.test(line)) break;
    }
    const step = this.step;
    // Lo que hace un Estadio cae sobre quien está jugando; un ataque o una habilidad, sobre el rival.
    if (step?.kind === 'effect' && this.board.stadium?.name === step.card)
      return this.turnSide ?? said;
    return step?.side == null ? said : other(step.side);
  }

  private hit(side: Side, name: string, damage: number, active = false) {
    const falls = active ? null : this.nextFall(side, name);
    const byStadium = this.kind === 'effect';
    const pokemon = this.find(side, name, (p) => {
      if (active) return this.isActive(side, p) ? 1 : 0;
      // Un Estadio daña a los que acaban de entrar, uno a cada uno.
      if (byStadium) return (this.arrived.get(p.id) === this.turn ? 1000 : 0) - p.damage;
      if (falls) return this.fits(side, p, falls) + (this.isActive(side, p) ? 0 : 1);
      return (this.isActive(side, p) ? 0 : 1000) + p.damage;
    });
    if (!pokemon) return;
    pokemon.damage = Math.max(0, pokemon.damage + damage);
    this.target(pokemon, damage);
  }

  private target(pokemon: PokemonInPlay, damage: number) {
    const known = this.step?.targets.find((target) => target.id === pokemon.id);
    if (known) known.damage += damage;
    else this.step?.targets.push({ id: pokemon.id, damage });
  }

  /**
   * Si con el golpe que se está leyendo cae uno de ese nombre, qué llevaba y si era el Activo. Así se
   * sabe a cuál de los iguales le ha dado.
   */
  private nextFall(side: Side, name: string): Fall | null {
    const falls: Fall[] = [];
    for (let i = this.index + 1; i < this.lines.length; i += 1) {
      const line = this.lines[i] ?? '';
      const fallen = this.knockedOut.exec(line);
      if (fallen?.[1] === name && this.sideOf(fallen[2]) === side) falls.push(this.fallAt(i));
      if (!fallen && !/^[-•·*]/.test(line) && !/^Se ha descartado /.test(line)) break;
    }
    // Si el ataque ya le ha dado a otro igual, una de las bajas es la suya.
    const already = inPlay(this.side(side)).find(
      (p) => p.name === name && this.step?.targets.some(({ id }) => id === p.id),
    );
    if (already && falls.length > 1) {
      const best = Math.max(...falls.map((fall) => this.fits(side, already, fall)));
      falls.splice(
        falls.findIndex((fall) => this.fits(side, already, fall) === best),
        1,
      );
    }
    return falls[0] ?? null;
  }

  /** Lo que el log cuenta del que cae en la línea `at`: sus cartas y si después sale otro Activo. */
  private fallAt(at: number): Fall {
    const fallen = this.knockedOut.exec(this.lines[at] ?? '');
    const side = this.sideOf(fallen?.[2]);
    const next = (this.lines[at + 1] ?? '').replace(/^-\s*/, '');
    const list = /^[•·*]\s*(.+)$/.exec(this.lines[at + 2] ?? '')?.[1];
    const single = this.splitDiscard(next, fallen?.[1]);
    const cards = /^Se han descartado \d+ cartas/.test(next)
      ? (list?.split(/,\s+/) ?? [])
      : single
        ? [single.card]
        : [];
    let wasActive: boolean | null = null;
    for (const line of this.lines.slice(at + 1)) {
      const promoted = this.promoted.exec(line);
      if (promoted) {
        wasActive = this.sideOf(promoted[2]) === side;
        break;
      }
      if (!CONSEQUENCES.test(line)) {
        wasActive = / ha ganado\.?$/.test(line) ? null : false;
        break;
      }
    }
    return { cards, wasActive };
  }

  /** Cuánto encaja un Pokémon con el que ha caído. */
  private fits(side: Side, pokemon: PokemonInPlay, { cards, wasActive }: Fall): number {
    return (
      (this.isActive(side, pokemon) === wasActive ? 5_000 : 0) +
      (sameCards(cards, [...pokemon.attached, ...pokemon.stages]) ? 10_000 : 0) +
      pokemon.damage
    );
  }

  /**
   * «Se ha descartado Energía del Team Rocket del Mimikyu del Team Rocket de Ana»: dónde acaba la carta
   * y empieza el Pokémon se sabe por los que hay en juego.
   */
  private splitDiscard(
    text: string,
    fallen?: string,
  ): { card: string; name: string; side: Side } | null {
    const match = new RegExp(`^Se ha descartado (.+) de ${this.player}\\.?$`).exec(text);
    const said = match?.[1];
    if (!said) return null;
    const side = this.sideOf(match[2]);
    const names = fallen
      ? [fallen]
      : [
          ...inPlay(this.side(side)).map((p) => p.name),
          ...this.fallen.filter((gone) => gone.side === side).map((gone) => gone.name),
        ].sort((a, b) => b.length - a.length);
    for (const name of names) {
      const card = new RegExp(`^(.+?) (?:del|de la) ${escapeRegExp(name)}$`).exec(said)?.[1];
      if (card) return { card, name, side };
    }
    return null;
  }

  /** Quita de un Pokémon las cartas que ha perdido. */
  private detach(side: Side, name: string, cards: string[]) {
    // Ya están en el descarte con el que ha caído.
    if (this.fallen.some((gone) => gone.side === side && gone.name === name)) return;
    for (const card of cards) {
      const pokemon = this.find(side, name, (p) =>
        p.attached.includes(card) ? (p.id === this.retreated ? 2 : 1) : 0,
      );
      const index = pokemon?.attached.indexOf(card) ?? -1;
      if (pokemon && index >= 0) {
        pokemon.attached.splice(index, 1);
        this.target(pokemon, 0);
      }
      this.side(side).discard.push(card);
    }
  }

  /** «Dudunsparce» y lo que lleva vuelven a la baraja con su habilidad. */
  private shuffleIntoDeck(side: Side, name: string) {
    const next = this.lines.slice(this.index + 1).find((line) => !/^[-•·*]/.test(line)) ?? '';
    const wasActive = this.promoted.exec(next);
    const active = wasActive !== null && this.sideOf(wasActive[2]) === side;
    const pokemon = this.find(side, name, (p) => (this.isActive(side, p) === active ? 1 : 0));
    const area = this.side(side);
    if (area.active === pokemon) area.active = null;
    area.bench = area.bench.filter((p) => p !== pokemon);
  }

  private createRules(): [RegExp, (match: string[], isDetail: boolean) => void][] {
    const { player, owned } = this;
    const from = `(?:del|de la|de los|de las|al|a la|a los|a las|a) (.+) de ${player}`;
    const place = '(?:en|del|de) (?:el |la )?(Puesto Activo|Banca)';
    return [
      [/^Preparación$/, ([text = '']) => this.open('setup', null, text)],
      [
        new RegExp(`^Turno de ${player}$`),
        ([text = '', who]) => {
          this.turn += 1;
          this.turnSide = this.sideOf(who);
          this.open('turn', this.turnSide, text);
        },
      ],

      // Robar cartas.
      [
        new RegExp(`^${player} ha robado (\\d+) cartas de la mano inicial`),
        ([text = '', who, count = HAND_SIZE]) => {
          this.open('setup', null, text);
          this.side(this.sideOf(who)).hand = [];
          this.draw(this.sideOf(who), Number(count));
          this.initialHand = this.listing;
        },
      ],
      [
        /^\d+ cartas robadas\.?$/,
        () => {
          this.listing = this.initialHand;
        },
      ],
      [
        new RegExp(`^${player} ha declarado (?:un|\\d+) mulligans?`),
        ([text = '', who]) => {
          this.open('setup', null, text);
          // La mano que sale es la que devuelve: de la nueva no se sabe nada.
          this.side(this.sideOf(who)).hand = Array.from({ length: HAND_SIZE }, () => null);
        },
      ],
      [/^Cartas mostradas por el mulligan/, () => undefined],
      [
        new RegExp(
          `^${player} ha robado (?:(una|\\d+) cartas?|(.+?)) y l[aoe]s? ha puesto en juego en la Banca`,
        ),
        ([text = '', who, count, card], isDetail) => {
          const side = this.sideOf(who);
          if (!isDetail) this.open('bench', side, text, card ?? null);
          const put = (cards: string[]) => {
            for (const name of cards) this.target(this.add(side, name, false), 0);
          };
          if (card) put([card]);
          else if (count) this.listing = put;
        },
      ],
      // Debajo sale el robo.
      [
        new RegExp(`^${player} ha robado (?:una|\\d+) cartas? más porque `),
        ([text = '']) => this.open('setup', null, text),
      ],
      [
        new RegExp(`^${player} ha robado (una|\\d+) cartas?\\.?$`),
        ([text = '', who, count = '1'], isDetail) => {
          if (!isDetail && !this.isFirstDraw()) this.open('other', this.sideOf(who), text);
          this.draw(this.sideOf(who), numberOf(count));
        },
      ],
      [
        new RegExp(`^${player} ha robado (.+?)\\.?$`),
        ([text = '', who, card = ''], isDetail) => {
          if (!isDetail && !this.isFirstDraw()) this.open('other', this.sideOf(who), text);
          this.side(this.sideOf(who)).hand.push(card);
        },
      ],
      [
        new RegExp(`^Se ha añadido (.+) a la mano de ${player}`),
        ([, card = '', who]) => {
          this.side(this.sideOf(who)).hand.push(/^una carta$/i.test(card) ? null : card);
        },
      ],
      [
        new RegExp(`^${player} ha movido (.+) de ${player} a su mano`),
        ([, who, card = '']) => {
          const side = this.sideOf(who);
          const { discard, hand } = this.side(side);
          const index = discard.lastIndexOf(card);
          if (index >= 0) discard.splice(index, 1);
          hand.push(card);
        },
      ],

      // Soltar cartas.
      [
        new RegExp(`^${player} ha descartado (una|\\d+) cartas?\\.?$`),
        ([, who, count = '1']) => {
          const side = this.sideOf(who);
          this.takeSome(side, numberOf(count), (cards) => this.side(side).discard.push(...cards));
        },
      ],
      [
        new RegExp(`^${player} ha descartado (.+?)\\.?$`),
        ([, who, card = '']) => {
          // Al poner un Estadio, el que había; ya se ha quitado.
          if (this.step?.kind === 'stadium') return;
          const side = this.sideOf(who);
          this.takeFromHand(side, card);
          this.side(side).discard.push(card);
        },
      ],
      [
        new RegExp(
          `^${player} ha puesto (?:(una|\\d+) cartas?|(.+?)) en (?:su baraja|la parte (?:inferior|superior) de su baraja)`,
        ),
        ([, who, count = '1', card]) => {
          const side = this.sideOf(who);
          const list = /^[•·*]\s*(.+)$/.exec(this.lines[this.index + 1] ?? '')?.[1];
          const cards = list?.split(/,\s+/) ?? (card ? [card] : []);
          // Dudunsparce vuelve a la baraja con lo que lleva.
          const user = this.step?.kind === 'ability' ? this.actorOf(side) : undefined;
          if (user && cards.includes(user.name)) {
            this.shuffleIntoDeck(side, user.name);
            return;
          }
          const { discard } = this.side(side);
          if (RECYCLES.test(this.step?.card ?? '')) {
            for (const name of cards) {
              const index = discard.lastIndexOf(name);
              if (index >= 0) discard.splice(index, 1);
            }
            return;
          }
          if (cards.length > 0) for (const name of cards) this.takeFromHand(side, name);
          else this.takeSome(side, numberOf(count));
          // Las demás cartas de Entrenador que barajan la mano la devuelven entera, así que con ellas se
          // corrige la cuenta si se había torcido.
          if (this.kind === 'play') this.side(side).hand = [];
        },
      ],
      [
        new RegExp(`^${player} ha barajado las cartas de su mano`),
        ([, who]) => {
          this.side(this.sideOf(who)).hand = [];
        },
      ],
      [new RegExp(`^${player} ha barajado `), () => undefined],
      [
        new RegExp(`^Se ha descartado (.+?) de la mano de ${player}`),
        ([, card = '', who]) => {
          const side = this.sideOf(who);
          this.takeFromHand(side, card);
          this.side(side).discard.push(card);
        },
      ],
      [
        new RegExp(`^Se ha descartado .+ (?:del|de la) .+ de ${player}\\.?$`),
        ([text = '']) => {
          const discarded = this.splitDiscard(text);
          if (discarded) this.detach(discarded.side, discarded.name, [discarded.card]);
        },
      ],
      [
        new RegExp(`^Se han descartado \\d+ cartas ${from}\\.?$`),
        ([, name = '', who]) => {
          this.listing = (cards) => this.detach(this.sideOf(who), name, cards);
        },
      ],

      // Jugar cartas.
      [
        new RegExp(`^${player} ha puesto en juego la carta de Estadio (.+?)\\.?$`),
        ([text = '', who, card = '']) => {
          const side = this.sideOf(who);
          this.open('stadium', side, text, card);
          this.takeFromHand(side, card);
          const { stadium } = this.board;
          if (stadium) {
            this.side(stadium.side).discard.push(stadium.name);
            if (stadium.name === this.doubleStadium)
              this.side(stadium.side).discard.push(stadium.name);
          }
          this.board.stadium = { name: card, side };
        },
      ],
      [
        new RegExp(`^${player} ha puesto en juego a (.+) en (?:el|la) (Puesto Activo|Banca)`),
        ([text = '', who, card = '', where], isDetail) => {
          const side = this.sideOf(who);
          if (!isDetail) this.open('bench', side, text, card);
          this.takeFromHand(side, card);
          const pokemon = this.add(side, card, where === 'Puesto Activo');
          if (this.step && this.turn > 0) this.step.actor = pokemon.id;
        },
      ],
      [
        new RegExp(`^${player} ha hecho que (?:el|la) (.+) ${place} evolucione a (.+?)\\.?$`),
        ([text = '', who, name = '', where, into = ''], isDetail) => {
          const side = this.sideOf(who);
          if (!isDetail) this.open('evolve', side, text, into);
          this.evolve(side, name, where === 'Puesto Activo', into);
        },
      ],
      [
        new RegExp(`^${player} ha unido (.+?) (?:al|a la|a) (.+) ${place}`),
        ([text = '', who, card = '', name = '', where], isDetail) => {
          const side = this.sideOf(who);
          if (!isDetail) {
            this.open('attach', side, text, card);
            this.takeFromHand(side, card);
          }
          // Entre iguales, el que más lleva sin repetir Energía; con una habilidad, el que no la ha usado.
          const byAbility = isDetail && this.actorOf(side)?.name === name;
          const pokemon = this.at(side, name, where === 'Puesto Activo', (p) =>
            byAbility
              ? this.used.get(p.id) === this.turn && p.id !== this.step?.actor
                ? 0
                : 1
              : (p.attached.includes(card) ? 0 : 10) + p.attached.length,
          );
          if (byAbility && this.step) {
            if (this.step.actor !== null && this.step.actor !== pokemon.id)
              this.used.delete(this.step.actor);
            this.step.actor = pokemon.id;
            this.used.set(pokemon.id, this.turn);
          }
          if (isDetail) this.takeFromPlay(side, card, pokemon);
          pokemon.attached.push(card);
          this.target(pokemon, 0);
        },
      ],
      [
        new RegExp(`^${player} ha jugado (.+?)\\.?$`),
        ([text = '', who, card = '']) => {
          const side = this.sideOf(who);
          const user = this.find(side, card);
          const isStadium = this.board.stadium?.name === card;
          this.open(user ? 'ability' : 'play', side, text, card);
          if (user && this.step) this.step.actor = user.id;
          // Usar un Pokémon o un Estadio que ya está en juego también sale como jugar la carta.
          if (user || isStadium) return;
          const name = /^una carta$/i.test(card) ? null : card;
          this.takeFromHand(side, name);
          if (name) this.side(side).discard.push(name);
          else if (this.step) this.step.card = null;
        },
      ],
      [
        new RegExp(`^${player} ha retirado a (.+) a la Banca`),
        ([text = '', who, name = '']) => {
          const side = this.sideOf(who);
          this.open('retreat', side, text);
          const area = this.side(side);
          const pokemon = area.active;
          if (!pokemon || pokemon.name !== name) return;
          area.active = null;
          this.toBench(area, pokemon);
          this.retreated = pokemon.id;
          if (this.step) this.step.actor = pokemon.id;
        },
      ],
      [
        new RegExp(`^${owned} se ha intercambiado con (?:el|la) (.+) de ${player} y pasa a ser`),
        ([, name = '', who]) => {
          const side = this.sideOf(who);
          const { active } = this.side(side);
          this.retreated = active?.id ?? null;
          this.promote(side, name);
          this.retreated = null;
          const next = this.side(side).active;
          if (next) this.target(next, 0);
        },
      ],
      [
        this.promoted,
        ([text = '', name = '', who], isDetail) => {
          const side = this.sideOf(who);
          // Tras retirarse o un cambio es la misma jugada; tras una baja, elegir sustituto es otra.
          const isConsequence =
            isDetail || !['turn', 'attack', 'knockout', 'prize', 'promote'].includes(this.kind);
          if (!isConsequence) this.open('promote', side, text, name);
          this.promote(side, name);
          const { active } = this.side(side);
          if (active) this.target(active, 0);
          this.retreated = null;
        },
      ],

      // Atacar y usar habilidades.
      [
        new RegExp(
          `^${owned} ha infligido (-?\\d+) puntos? de daño usando (.+?) contra (?:el|la|los|las) (.+?) de ${player}\\.`,
        ),
        ([text = '', name = '', who, damage = '0', , target = '', whose], isDetail) => {
          const side = this.sideOf(who);
          if (!isDetail) this.open('attack', side, text);
          if (this.side(side).active?.name !== name) this.promote(side, name);
          if (this.step) this.step.actor = this.side(side).active?.id ?? null;
          this.hit(this.sideOf(whose), target, Math.max(0, Number(damage)), true);
        },
      ],
      [
        new RegExp(`^${owned} ha usado (.+?)\\.?$`),
        ([text = '', name = '', who, ability = ''], isDetail) => {
          const side = this.sideOf(who);
          // Una habilidad que evita parte de un ataque se cuenta con él.
          const protects = /^- (?:Los efectos de|Se ha evitado)/.test(
            this.lines[this.index + 1] ?? '',
          );
          if (protects && this.kind === 'attack') return;
          if (!isDetail) this.open('ability', side, text);
          const user = this.find(
            side,
            name,
            (p) => (this.used.get(p.id) === this.turn ? 0 : 2) + (this.isActive(side, p) ? 1 : 0),
          );
          if (!user || !this.step || isDetail) return;
          this.usedAbility = ability;
          this.step.actor = user.id;
          this.used.set(user.id, this.turn);
        },
      ],
      [
        /^Se ha activado (.+?)\.?$/,
        ([text = '', card = '']) => {
          // De quien lo lleva unido; si no, es un Estadio y afecta a quien juega.
          const wearer = ([0, 1] as const).find((side) =>
            this.board.sides[side].bench
              .concat(this.board.sides[side].active ?? [])
              .some((pokemon) => pokemon.attached.includes(card)),
          );
          this.open('effect', wearer ?? this.turnSide, text, card);
        },
      ],
      [
        new RegExp(`^${owned} ha recibido (un|\\d+) contador(?:es)? de daño`),
        ([, name = '', who, count = '1']) => {
          const side = this.ownerOfHit(name, this.sideOf(who));
          this.hit(side, name, numberOf(count) * 10);
        },
      ],
      [
        new RegExp(`^${owned} ha recibido (\\d+) puntos de daño`),
        ([, name = '', who, damage = '0']) => {
          // El que ataca también puede hacerse daño.
          const attacker = this.kind === 'attack' ? this.actorOf(this.sideOf(who)) : undefined;
          if (attacker?.name === name) {
            attacker.damage += Number(damage);
            this.target(attacker, Number(damage));
            return;
          }
          this.hit(this.ownerOfHit(name, this.sideOf(who)), name, Number(damage));
        },
      ],
      [
        new RegExp(
          `^${player} ha movido (un|\\d+) contador(?:es)? de daño ${from} (?:al|a la) (.+) de ${player}`,
        ),
        ([, who, count = '1', source = '', , target = '']) => {
          const side = this.sideOf(who);
          const damage = numberOf(count) * 10;
          // Aquí el log tampoco acierta con el dueño: se pasa de uno propio a uno del rival.
          const giver = this.find(side, source, (p) => p.damage) ? side : other(side);
          const giving = this.find(giver, source, (p) => p.damage);
          if (giving) {
            giving.damage = Math.max(0, giving.damage - damage);
            this.target(giving, -damage);
          }
          this.hit(this.find(other(side), target) ? other(side) : side, target, damage);
        },
      ],
      [
        new RegExp(`^Se han curado (\\d+) puntos de daño ${from}`),
        ([, healed = '0', name = '', who]) => {
          const pokemon = this.find(this.sideOf(who), name, (p) => p.damage);
          if (!pokemon) return;
          pokemon.damage = Math.max(0, pokemon.damage - Number(healed));
          this.target(pokemon, -Number(healed));
        },
      ],
      [
        new RegExp(`^${owned} pasa a estar (?!en )(\\S+?)\\.?$`),
        ([, name = '', who, condition = '']) => {
          const said = this.sideOf(who);
          const affected = [other(this.step?.side ?? said), said, other(said)]
            .map((side) => this.side(side).active)
            .find((active) => active?.name === name);
          if (!affected) return;
          affected.condition = condition;
          this.target(affected, 0);
        },
      ],

      // Bajas, premios y final.
      [
        this.knockedOut,
        ([text = '', name = '', who]) => {
          const side = this.sideOf(who);
          const fall = this.fallAt(this.index);
          const pokemon = this.find(
            side,
            name,
            (p) =>
              (this.step?.targets.some(({ id }) => id === p.id) ? 100_000 : 0) +
              this.fits(side, p, fall),
          );
          this.open('knockout', side, text, name);
          this.fallen.push({ side, name });
          if (pokemon) {
            pokemon.knockedOut = true;
            // Las de debajo ya se saben; lo demás es lo que llevaba unido.
            const attached = [...fall.cards];
            for (const stage of pokemon.stages) {
              const index = attached.indexOf(stage);
              if (index >= 0) attached.splice(index, 1);
            }
            pokemon.attached = attached;
            this.target(pokemon, 0);
          }
        },
      ],
      [
        new RegExp(`^${player} ha cogido (una|\\d+) cartas? de Premio`),
        ([text = '', who, count = '1']) => {
          const side = this.sideOf(who);
          this.open('prize', side, text);
          const area = this.side(side);
          area.prizes = Math.max(0, area.prizes - numberOf(count));
        },
      ],
      [
        new RegExp(`(?:^|[\\s.])${player} ha ganado\\.?$`),
        ([text = '', who]) => {
          this.winner = this.sideOf(who);
          this.open('result', this.winner, text);
        },
      ],

      // Lo que se cuenta y no mueve nada.
      [new RegExp(`^${player} ha terminado su turno`), () => undefined],
      [new RegExp(`^${player} ha (?:lanzado una moneda|sacado cara|sacado cruz)`), () => undefined],
      [
        new RegExp(`^${player} (?:ha elegido|ha ganado el lanzamiento|ha decidido|no ha actuado)`),
        () => undefined,
      ],
      [/^Resumen del daño/, () => undefined],
      [/^(?:Los efectos de|Se ha evitado)/, () => undefined],
      // Un Estadio de dos cartas: esta es la primera, y la otra sale después al ponerlo.
      [
        new RegExp(`^${player} ha unido (.+) a \\2\\.$`),
        ([, who, card = '']) => {
          this.takeFromHand(this.sideOf(who), card);
          this.doubleStadium = card;
        },
      ],
    ];
  }

  private initialHand: Listing | null = null;
  private doubleStadium: string | null = null;
  /** La habilidad de la jugada, si lo es. */
  private usedAbility = '';

  private get kind(): StepKind {
    return this.step?.kind ?? 'other';
  }

  /** El Pokémon que hace la jugada, si es de ese lado. */
  private actorOf(side: Side): PokemonInPlay | undefined {
    return inPlay(this.side(side)).find((p) => p.id === this.step?.actor);
  }

  /** Robar al empezar el turno, que no hace falta enseñar aparte. */
  private isFirstDraw(): boolean {
    return this.kind === 'turn' && this.step?.details.length === 0;
  }
}

const sameCards = (a: string[], b: string[]) => [...a].sort().join('|') === [...b].sort().join('|');

const cardsOf = (pokemon: PokemonInPlay) => [pokemon.name, ...pokemon.stages, ...pokemon.attached];
