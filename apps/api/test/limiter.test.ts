import { expect, it } from 'vitest';
import { Limiter } from '../src/http/limiter';

it('cuenta por clave y vuelve a dejar al pasar la ventana', () => {
  let now = 0;
  const limiter = new Limiter(2, 1000, () => now);
  expect([limiter.hit('a'), limiter.hit('a'), limiter.hit('a')]).toEqual([true, true, false]);
  expect(limiter.hit('b')).toBe(true);
  now = 1000;
  expect(limiter.hit('a')).toBe(true);
});
