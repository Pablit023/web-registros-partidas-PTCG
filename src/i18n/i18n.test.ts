import { describe, expect, it } from 'vitest';
import { de } from './de';
import { en } from './en';
import { es, type Messages } from './es';
import { fr } from './fr';
import { it as itMessages } from './it';
import { pt } from './pt';

const ALL = { en, de, fr, it: itMessages, pt };
import { browserLanguage } from './index';

/** Las rutas de todos los textos fijos de un idioma, como "nav.history". */
function textKeys(messages: object, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
      ? textKeys(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('browserLanguage', () => {
  it('usa el primer idioma del navegador que tiene la app', () => {
    expect(browserLanguage(['es-ES', 'en'])).toBe('es');
    expect(browserLanguage(['ru-RU', 'en-US', 'es'])).toBe('en');
    expect(browserLanguage(['pt-BR', 'en'])).toBe('pt');
    expect(browserLanguage(['de-AT'])).toBe('de');
    expect(browserLanguage(['es-419'])).toBe('es');
  });

  it('usa el inglés si el navegador no tiene ninguno de la app', () => {
    expect(browserLanguage(['ru-RU', 'ja'])).toBe('en');
    expect(browserLanguage([])).toBe('en');
  });
});

describe('textos', () => {
  it('cada idioma tiene las mismas claves que el español', () => {
    for (const messages of Object.values(ALL)) expect(textKeys(messages)).toEqual(textKeys(es));
  });

  it('ningún texto está vacío', () => {
    for (const messages of [es, ...Object.values(ALL)] as Messages[]) {
      const empty = textKeys(messages).filter((path) => {
        const value = path
          .split('.')
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], messages);
        return value === '';
      });
      expect(empty).toEqual([]);
    }
  });

  it('cuenta en singular y en plural', () => {
    expect(es.common.games(1)).toBe('1 partida');
    expect(en.common.games(3)).toBe('3 games');
    expect(en.meta.confirmDelete('Gardevoir ex', 1)).toContain('Its 1 game will');
  });

  it('traduce los avisos de la lectura de la lista y del log', () => {
    expect(en.deckWarning({ type: 'wrongSize', total: 59 })).toBe(
      'The deck has 59 cards instead of 60.',
    );
    expect(es.logWarning({ type: 'nameNotFound', name: 'Yo', players: ['Ana', 'Luis'] })).toContain(
      'jugadores: Ana, Luis',
    );
  });
});
