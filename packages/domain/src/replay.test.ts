import { describe, expect, it } from 'vitest';
import log from './__fixtures__/log-ejemplo.txt?raw';
import {
  buildReplay,
  hasReplay,
  HIDDEN_RIVAL,
  logOwner,
  type PokemonInPlay,
  type Replay,
  replayPlayers,
  shareableLog,
} from './replay';

/** Una partida de Ana (que exporta el log) contra Leo, a partir del primer turno. */
function game(...lines: string[]): Replay {
  const replay = buildReplay(
    [
      'Preparación',
      'Leo ha robado 7 cartas de la mano inicial.',
      '- 7 cartas robadas.',
      'Ana ha robado 7 cartas de la mano inicial.',
      '- 7 cartas robadas.',
      '   • Dreepy, Dreepy, Drakloak, Juez, Energía Fuego Básica, Ultra Ball, Cambio',
      'Leo ha puesto en juego a Mew ex en el Puesto Activo.',
      'Ana ha puesto en juego a Dreepy en el Puesto Activo.',
      'Ana ha puesto en juego a Dreepy en la Banca.',
      '',
      ...lines,
    ].join('\n'),
  );
  if (!replay) throw new Error('No se ha podido leer');
  return replay;
}

const last = (replay: Replay) => {
  const step = replay.steps.at(-1);
  if (!step) throw new Error('Sin jugadas');
  return step;
};

const show = (pokemon: PokemonInPlay | null | undefined) =>
  pokemon && [pokemon.name, pokemon.damage, ...pokemon.attached].join(' ');

describe('buildReplay', () => {
  it('lee la partida de ejemplo entera', () => {
    const replay = buildReplay(log);
    expect(replay).toMatchObject({
      players: ['Pablolo23', 'RivalDePrueba'],
      turns: 8,
      winner: 0,
      unread: [],
    });
    const { board, kind } = last(replay as Replay);
    expect(kind).toBe('result');
    const [mine, theirs] = board.sides;
    expect(show(mine.active)).toBe('Dreepy 10');
    expect(mine.bench.map(show)).toEqual(['Drakloak 10 Energía Fuego Básica', 'Budew 10']);
    expect(mine.prizes).toBe(5);
    expect(show(theirs.active)).toBe('Dreepy 0 Energía Psíquica Básica Energía Fuego Básica');
    expect(theirs.bench.map(show)).toEqual(['Dreepy 0']);
    expect(theirs.discard).toContain('Budew');
  });

  it('la preparación es una sola jugada, con la mano de quien exportó el log', () => {
    const [setup, turn] = game('Turno de Leo', 'Leo ha robado una carta.').steps;
    expect(setup).toMatchObject({ kind: 'setup', turn: 0, turnSide: null });
    expect(setup?.board.sides[0].hand).toEqual([
      'Drakloak',
      'Juez',
      'Energía Fuego Básica',
      'Ultra Ball',
      'Cambio',
    ]);
    expect(setup?.board.sides[1].hand).toEqual(Array.from({ length: 6 }, () => null));
    // Robar al empezar el turno va con el turno.
    expect(turn).toMatchObject({ kind: 'turn', side: 1, details: ['Leo ha robado una carta.'] });
    expect(turn?.board.sides[1].hand).toHaveLength(7);
  });

  it('tras un mulligan no se sabe la mano nueva', () => {
    const replay = buildReplay(
      [
        'Ana ha robado 7 cartas de la mano inicial.',
        '- 7 cartas robadas.',
        '• Juez, Juez, Juez, Juez, Cambio, Cambio, Cambio',
        'Leo ha robado 7 cartas de la mano inicial.',
        '- 7 cartas robadas.',
        'Ana ha declarado un mulligan.',
        '- Cartas mostradas por el mulligan número 1',
        '• Juez, Juez, Juez, Juez, Cambio, Cambio, Cambio',
        'Leo ha robado una carta más porque Ana ha declarado al menos un mulligan.',
        '- Leo ha robado una carta.',
        'Turno de Ana',
      ].join('\n'),
    );
    const [mine, theirs] = (replay as Replay).steps[0]?.board.sides ?? [];
    expect(mine?.hand).toEqual(Array.from({ length: 7 }, () => null));
    expect(theirs?.hand).toHaveLength(8);
  });

  it('tras un mulligan, una carta que sale estaba en la mano desde el principio', () => {
    const replay = buildReplay(
      [
        'Ana ha robado 7 cartas de la mano inicial.',
        'Leo ha robado 7 cartas de la mano inicial.',
        'Ana ha declarado un mulligan.',
        'Turno de Ana',
        'Ana ha robado Cambio.',
        'Ana ha jugado Juez.',
      ].join('\n'),
      'Ana',
    );
    const hands = replay?.steps.map((step) => step.board.sides[0].hand.filter(Boolean));
    expect(hands).toEqual([['Juez'], ['Juez', 'Cambio'], ['Cambio']]);
  });

  it('la mano cambia al jugar, buscar, descartar y barajar', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha robado Budew.',
      'Ana ha jugado Ultra Ball.',
      '- Ana ha descartado 2 cartas.',
      '   • Cambio, Energía Fuego Básica',
      '- Ana ha robado Dragapult ex.',
      '- Ana ha barajado su baraja.',
      'Ana ha jugado Juez.',
      '- Ana ha puesto 3 cartas en su baraja y ha barajado todas las cartas.',
      '   • Drakloak, Budew, Dragapult ex',
      '- Leo ha puesto 6 cartas en su baraja y ha barajado todas las cartas.',
      '- Ana ha robado 4 cartas.',
      '   • Pokégear 3.0, Liza, Denis, Budew',
      '- Leo ha robado 4 cartas.',
    );
    const ultraBall = replay.steps.at(-2);
    expect(ultraBall?.board.sides[0].hand).toEqual(['Drakloak', 'Juez', 'Budew', 'Dragapult ex']);
    expect(ultraBall?.board.sides[0].discard).toEqual([
      'Ultra Ball',
      'Cambio',
      'Energía Fuego Básica',
    ]);
    expect(ultraBall?.details).toEqual([
      'Ana ha descartado 2 cartas: Cambio, Energía Fuego Básica',
      'Ana ha robado Dragapult ex.',
      'Ana ha barajado su baraja.',
    ]);
    const [mine, theirs] = last(replay).board.sides;
    expect(mine.hand).toEqual(['Pokégear 3.0', 'Liza', 'Denis', 'Budew']);
    expect(theirs.hand).toHaveLength(4);
  });

  it('evoluciona el que puede y conserva lo que llevaba', () => {
    const replay = game(
      'Turno de Leo',
      'Leo ha terminado su turno.',
      'Turno de Ana',
      'Ana ha unido Energía Fuego Básica al Dreepy en la Banca.',
      'Ana ha robado Dreepy y lo ha puesto en juego en la Banca.',
      'Ana ha hecho que el Dreepy en Banca evolucione a Drakloak.',
    );
    expect(last(replay).board.sides[0].bench.map(show)).toEqual([
      'Drakloak 0 Energía Fuego Básica',
      'Dreepy 0',
    ]);
    expect(last(replay).board.sides[0].bench[0]?.stages).toEqual(['Dreepy']);
  });

  it('retirarse es una jugada, con quien sale en su lugar', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha unido Energía Fuego Básica al Dreepy en el Puesto Activo.',
      'Ana ha retirado a Dreepy a la Banca.',
      '- Se ha descartado Energía Fuego Básica del Dreepy de Ana.',
      'El Dreepy de Ana pasa a estar en el Puesto Activo.',
    );
    const before = replay.steps.at(-2)?.board.sides[0];
    const { kind, board } = last(replay);
    expect(kind).toBe('retreat');
    expect(board.sides[0].active?.id).toBe(before?.bench[0]?.id);
    expect(board.sides[0].bench[0]?.id).toBe(before?.active?.id);
    expect(board.sides[0].bench[0]?.attached).toEqual([]);
  });

  it('un cambio pone delante al que dice el log', () => {
    const replay = game(
      'Turno de Leo',
      'Leo ha puesto en juego a Budew en la Banca.',
      'Turno de Ana',
      'Ana ha jugado Órdenes de Jefes.',
      '- El Budew de Leo se ha intercambiado con el Mew ex de Leo y pasa a ser el Pokémon Activo.',
      'El Budew de Leo pasa a estar en el Puesto Activo.',
    );
    expect(last(replay).kind).toBe('play');
    const [, theirs] = last(replay).board.sides;
    expect(show(theirs.active)).toBe('Budew 0');
    expect(theirs.bench.map(show)).toEqual(['Mew ex 0']);
  });

  it('ataque, baja, premio y sustituto son jugadas distintas', () => {
    const replay = game(
      'Turno de Leo',
      'El Mew ex de Leo ha infligido 70 puntos de daño usando Hechizo contra el Dreepy de Ana.',
      '- Resumen del daño:',
      '   • Daño base: 20 puntos de daño',
      '   • 5 Energías unidas: 50 puntos de daño',
      '',
      '¡El Dreepy de Ana ha quedado Fuera de Combate!',
      'Se ha descartado Capa del Dreepy de Ana.',
      'Leo ha cogido una carta de Premio.',
      'Se ha añadido Una carta a la mano de Leo.',
      'El Dreepy de Ana pasa a estar en el Puesto Activo.',
    );
    const [attack, knockout, prize, promote] = replay.steps.slice(-4);
    expect(replay.steps.slice(-4).map((step) => step.kind)).toEqual([
      'attack',
      'knockout',
      'prize',
      'promote',
    ]);
    expect(attack?.targets).toEqual([{ id: attack?.board.sides[0].active?.id, damage: 70 }]);
    expect(attack?.details).toEqual([
      'Resumen del daño: Daño base: 20 puntos de daño, 5 Energías unidas: 50 puntos de daño',
    ]);
    // El que cae se ve en esa jugada y en la siguiente ya está en el descarte con lo que llevaba.
    expect(knockout?.board.sides[0].active).toMatchObject({ knockedOut: true, damage: 70 });
    expect(prize?.board.sides[0]).toMatchObject({ active: null, discard: ['Dreepy', 'Capa'] });
    expect(prize?.board.sides[1].prizes).toBe(5);
    expect(show(promote?.board.sides[0].active)).toBe('Dreepy 0');
  });

  it('los contadores van al dueño de verdad, aunque el log diga el otro', () => {
    const replay = game(
      'Turno de Leo',
      'Leo ha puesto en juego la carta de Estadio Ruinas Peligrosas.',
      'Leo ha puesto en juego a Dreepy en la Banca.',
      'Se ha activado Ruinas Peligrosas.',
      '- El Dreepy de Ana ha recibido 2 contadores de daño de Leo.',
      'El Mew ex de Leo ha usado Estallido.',
      '- El Dreepy de Leo ha recibido 5 contadores de daño de Leo.',
      '¡El Dreepy de Ana ha quedado Fuera de Combate!',
    );
    const [mine, theirs] = last(replay).board.sides;
    expect(theirs.bench.map(show)).toEqual(['Dreepy 20']);
    expect(mine.bench[0]).toMatchObject({ name: 'Dreepy', damage: 50, knockedOut: true });
    expect(show(mine.active)).toBe('Dreepy 0');
  });

  it('mueve contadores de un Pokémon propio a uno del rival', () => {
    const replay = game(
      'Turno de Leo',
      'El Mew ex de Leo ha infligido 30 puntos de daño usando Hechizo contra el Dreepy de Ana.',
      'Turno de Ana',
      'El Dreepy de Ana ha usado Adrenalina Mental.',
      '- Ana ha movido 3 contadores de daño del Dreepy de Ana al Mew ex de Ana.',
    );
    const [mine, theirs] = last(replay).board.sides;
    expect(show(mine.active)).toBe('Dreepy 0');
    expect(show(theirs.active)).toBe('Mew ex 30');
  });

  it('jugar un Pokémon que ya está en juego es usar su habilidad', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha hecho que el Dreepy del Puesto Activo evolucione a Dudunsparce.',
      'Ana ha jugado Dudunsparce.',
      '- Ana ha robado 3 cartas.',
      '   • Juez, Juez, Juez',
      '- Ana ha puesto 2 cartas en su baraja y ha barajado todas las cartas.',
      '   • Dudunsparce, Dreepy',
      'El Dreepy de Ana pasa a estar en el Puesto Activo.',
    );
    const { kind, board } = last(replay);
    expect(kind).toBe('ability');
    expect(show(board.sides[0].active)).toBe('Dreepy 0');
    expect(board.sides[0].bench).toEqual([]);
    expect(board.sides[0].hand).toHaveLength(8);
  });

  it('un Estadio daña a los que acaban de entrar, no a los de antes', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha puesto en juego la carta de Estadio Ruinas Peligrosas.',
      'Ana ha jugado Pokochos Gemelos.',
      '- Ana ha robado 2 cartas y las ha puesto en juego en la Banca.',
      '   • Dreepy, Dreepy',
      'Se ha activado Ruinas Peligrosas.',
      '- El Dreepy de Ana ha recibido 2 contadores de daño de Ana.',
      '- El Dreepy de Ana ha recibido 2 contadores de daño de Ana.',
    );
    const [mine] = last(replay).board.sides;
    expect(show(mine.active)).toBe('Dreepy 0');
    // Ana ya tenía uno en la Banca, que entró antes de empezar.
    expect(mine.bench.map(show)).toEqual(['Dreepy 0', 'Dreepy 20', 'Dreepy 20']);
  });

  it('entre iguales cae el que llevaba las cartas que dice el log', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha unido Energía del Team Rocket al Dreepy en el Puesto Activo.',
      'Turno de Leo',
      'El Mew ex de Leo ha usado Estallido.',
      '- El Dreepy de Leo ha recibido 5 contadores de daño de Leo.',
      '¡El Dreepy de Ana ha quedado Fuera de Combate!',
      'Se ha descartado Energía del Team Rocket del Dreepy de Ana.',
      'Leo ha cogido una carta de Premio.',
      'Se ha añadido Una carta a la mano de Leo.',
      'El Dreepy de Ana pasa a estar en el Puesto Activo.',
    );
    const knockout = replay.steps.find((step) => step.kind === 'knockout');
    expect(knockout?.board.sides[0].active).toMatchObject({ knockedOut: true, damage: 50 });
    expect(knockout?.board.sides[0].bench.map(show)).toEqual(['Dreepy 0']);
    expect(last(replay).board.sides[0].discard).toEqual(['Dreepy', 'Energía del Team Rocket']);
  });

  it('el retroceso es para el que ataca', () => {
    const replay = game(
      'Turno de Ana',
      'El Dreepy de Ana ha infligido 30 puntos de daño usando Derribo contra el Mew ex de Leo.',
      '- El Dreepy de Ana ha recibido 10 puntos de daño.',
    );
    expect(show(last(replay).board.sides[0].active)).toBe('Dreepy 10');
  });

  it('una habilidad que une Energía se la une a quien la usa, uno por turno', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha jugado Ultra Ball.',
      '- Ana ha descartado 2 cartas.',
      '   • Energía Fuego Básica, Cambio',
      'Ana ha puesto en juego a Dreepy en la Banca.',
      'El Dreepy de Ana ha usado Cargando.',
      '- Ana ha unido Energía Fuego Básica al Dreepy en la Banca.',
      'El Dreepy de Ana ha usado Cargando.',
      '- Ana ha unido Energía Fuego Básica al Dreepy en la Banca.',
    );
    const [mine] = last(replay).board.sides;
    expect(mine.bench.map(show)).toEqual([
      'Dreepy 0 Energía Fuego Básica',
      'Dreepy 0 Energía Fuego Básica',
    ]);
    // Venía del descarte.
    expect(mine.discard).toEqual(['Ultra Ball', 'Cambio']);
  });

  it('reciclar Energías no toca la mano', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha jugado Ultra Ball.',
      '- Ana ha descartado 2 cartas.',
      '   • Energía Fuego Básica, Cambio',
      'Ana ha jugado Reciclaje de Energía.',
      '- Ana ha puesto una carta en su baraja y ha barajado todas las cartas.',
      '   • Energía Fuego Básica',
    );
    const [mine] = last(replay).board.sides;
    expect(mine.hand).toEqual(['Drakloak', 'Juez']);
    expect(mine.discard).toEqual(['Ultra Ball', 'Cambio', 'Reciclaje de Energía']);
  });

  it('un Estadio sustituye al anterior', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha puesto en juego la carta de Estadio Ruinas Peligrosas.',
      'Turno de Leo',
      'Leo ha unido Pueblo Yarda a Pueblo Yarda.',
      'Leo ha puesto en juego la carta de Estadio Pueblo Yarda.',
      '- Ana ha descartado Ruinas Peligrosas.',
      'Leo ha jugado Pueblo Yarda.',
      '- Leo ha robado una carta.',
    );
    const { board } = last(replay);
    expect(board.stadium).toEqual({ name: 'Pueblo Yarda', side: 1 });
    expect(board.sides[0].discard).toEqual(['Ruinas Peligrosas']);
    expect(board.sides[1].discard).toEqual([]);
    expect(replay.unread).toEqual([]);
  });

  it('un Estadio de dos cartas gasta las dos', () => {
    const replay = game(
      'Turno de Leo',
      'Leo ha unido Piroducto Legendario a Piroducto Legendario.',
      'Leo ha puesto en juego la carta de Estadio Piroducto Legendario.',
      'Turno de Ana',
      'Ana ha puesto en juego la carta de Estadio Pueblo Yarda.',
      '- Leo ha descartado Piroducto Legendario.',
    );
    const [, theirs] = last(replay).board.sides;
    expect(theirs.hand).toHaveLength(4);
    expect(theirs.discard).toEqual(['Piroducto Legendario', 'Piroducto Legendario']);
  });

  it('dos bajas iguales en el mismo ataque son de dos Pokémon distintos', () => {
    const replay = game(
      'Turno de Ana',
      'Ana ha unido Energía Fuego Básica al Dreepy en el Puesto Activo.',
      'Turno de Leo',
      'El Mew ex de Leo ha infligido 200 puntos de daño usando Picado contra el Dreepy de Ana.',
      '- El Dreepy de Leo ha recibido 6 contadores de daño de Leo.',
      '¡El Dreepy de Ana ha quedado Fuera de Combate!',
      'Se ha descartado Energía Fuego Básica del Dreepy de Ana.',
      '¡El Dreepy de Ana ha quedado Fuera de Combate!',
      'Leo ha cogido 2 cartas de Premio.',
      'Fuera de Combate sin que queden Pokémon en Banca. Leo ha ganado.',
    );
    const attack = replay.steps.find((step) => step.kind === 'attack');
    expect(attack?.targets.map(({ damage }) => damage)).toEqual([200, 60]);
    const [mine] = last(replay).board.sides;
    expect([mine.active, ...mine.bench]).toEqual([null]);
    expect(mine.discard).toEqual(['Dreepy', 'Energía Fuego Básica', 'Dreepy']);
    expect(replay.winner).toBe(1);
  });

  it('una línea que no entiende sale como texto y no cambia nada', () => {
    const replay = game('Turno de Ana', 'Ana ha hecho algo muy raro.');
    expect(last(replay)).toMatchObject({ kind: 'other', text: 'Ana ha hecho algo muy raro.' });
    expect(last(replay).board).toEqual(replay.steps.at(-2)?.board);
    expect(replay.unread).toEqual(['Ana ha hecho algo muy raro.']);
  });

  it('un Pokémon que no estaba en el tablero no rompe nada', () => {
    const replay = game(
      'Turno de Leo',
      'El Celebi de Leo ha infligido 20 puntos de daño usando Hoja contra el Snorlax de Ana.',
      '¡El Snorlax de Ana ha quedado Fuera de Combate!',
      'Leo ha hecho que el Celebi en Banca evolucione a Mew ex.',
    );
    expect(replay.steps).toHaveLength(5);
  });
});

describe('de quién es el log', () => {
  it('de quien enseña su mano inicial', () => {
    expect(logOwner(log)).toBe('Pablolo23');
    expect(replayPlayers(log, 'RivalDePrueba')).toEqual(['Pablolo23', 'RivalDePrueba']);
  });

  it('si no se ve, de quien diga el nombre guardado', () => {
    const cut = 'Turno de Ana\nAna ha terminado su turno.\nTurno de Leo';
    expect(logOwner(cut)).toBeNull();
    expect(replayPlayers(cut, 'ana')).toEqual(['Ana', 'Leo']);
    expect(replayPlayers(cut, 'Otra')).toBeNull();
    expect(hasReplay(cut, 'Ana')).toBe(true);
    expect(hasReplay(cut)).toBe(false);
    expect(hasReplay('')).toBe(false);
  });
});

describe('shareableLog', () => {
  it('no deja el nombre del rival en ningún sitio', () => {
    const shared = shareableLog(`${log}\nNota: rivaldeprueba, alias Leo_1`, '', {
      owner: 'Ana',
      alsoRival: 'Leo_1',
    });
    expect(shared).not.toMatch(/rivaldeprueba|pablolo23|leo_1/i);
    // Y la repetición es la misma.
    const [original, anonymous] = [buildReplay(log), buildReplay(shared ?? '')];
    expect(anonymous?.players).toEqual(['Ana', HIDDEN_RIVAL]);
    expect(anonymous?.steps.at(-2)?.board).toEqual(original?.steps.at(-1)?.board);
  });

  it('no cambia los nombres de carta que contienen el del jugador', () => {
    const text = 'Turno de Ana\nAna ha jugado Anaconda.\nTurno de Leo';
    expect(shareableLog(text, 'Ana', { owner: 'Eva' })).toBe(
      `Turno de Eva\nEva ha jugado Anaconda.\nTurno de ${HIDDEN_RIVAL}`,
    );
  });

  it('si no se sabe quién es quién, no se comparte', () => {
    const text = 'Turno de Ana\nTurno de Leo';
    expect(shareableLog(text, 'Otra', { owner: 'Eva' })).toBeNull();
  });
});
