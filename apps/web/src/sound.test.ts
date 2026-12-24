import { describe, expect, it } from 'vitest';
import { notesOf, outputGain, soundForSavedGame, SOUNDS } from './sound';

describe('notesOf', () => {
  it('cada efecto tiene notas audibles y cortas', () => {
    for (const sound of SOUNDS) {
      const notes = notesOf(sound);
      expect(notes.length).toBeGreaterThan(0);
      for (const n of notes) {
        expect(n.freq).toBeGreaterThan(50);
        expect(n.gain).toBeGreaterThan(0);
        expect(n.gain).toBeLessThanOrEqual(1);
        expect(n.start + n.duration).toBeLessThan(1.5);
      }
    }
  });

  it('la victoria sube y la derrota baja', () => {
    const [winFirst, ...winRest] = notesOf('win').map((n) => n.freq);
    const lossFreqs = notesOf('loss').map((n) => n.freq);
    expect(Math.max(...winRest)).toBeGreaterThan(winFirst ?? Infinity);
    expect(Math.min(...lossFreqs.slice(1))).toBeLessThan(lossFreqs[0] ?? -Infinity);
  });
});

describe('outputGain', () => {
  it('va de 0 a 1 y recorta lo que se sale', () => {
    expect(outputGain(0)).toBe(0);
    expect(outputGain(1)).toBe(1);
    expect(outputGain(2)).toBe(1);
    expect(outputGain(-1)).toBe(0);
    expect(outputGain(0.5)).toBeCloseTo(0.25);
  });
});

describe('soundForSavedGame', () => {
  it('suena el resultado, o el de guardar si la partida sigue en juego', () => {
    expect(soundForSavedGame('win')).toBe('win');
    expect(soundForSavedGame('loss')).toBe('loss');
    expect(soundForSavedGame('tie')).toBe('tie');
    expect(soundForSavedGame(null)).toBe('save');
  });
});
