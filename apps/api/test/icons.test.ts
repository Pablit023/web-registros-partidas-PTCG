import { describe, expect, it, vi } from 'vitest';
import { createIconLoader, iconSourceUrl, isIconName } from '../src/http/icons';

const png = (bytes = 4) =>
  new Response(new Uint8Array(bytes), { headers: { 'content-type': 'image/png' } });

describe('iconos de Pokémon', () => {
  it('solo acepta nombres de icono de Limitless', () => {
    expect(isIconName('dragapult')).toBe(true);
    expect(isIconName('kangaskhan-mega')).toBe(true);
    expect(isIconName('porygon2')).toBe(true);
    expect(isIconName('../secreto')).toBe(false);
    expect(isIconName('Dragapult')).toBe(false);
    expect(isIconName('a/b')).toBe(false);
    expect(isIconName('')).toBe(false);
    expect(isIconName('-mega')).toBe(false);
  });

  it('baja el icono de Limitless una sola vez', async () => {
    const fetchIcon = vi.fn(async () => png());
    const load = createIconLoader(fetchIcon);
    expect((await load('dragapult'))?.length).toBe(4);
    expect((await load('dragapult'))?.length).toBe(4);
    expect(fetchIcon).toHaveBeenCalledTimes(1);
    expect(fetchIcon).toHaveBeenCalledWith(iconSourceUrl('dragapult'));
  });

  it('devuelve null sin pedir nada si el nombre no vale', async () => {
    const fetchIcon = vi.fn(async () => png());
    expect(await createIconLoader(fetchIcon)('../../etc/passwd')).toBeNull();
    expect(fetchIcon).not.toHaveBeenCalled();
  });

  it('devuelve null si Limitless no lo tiene o no es un PNG', async () => {
    expect(await createIconLoader(async () => new Response('', { status: 404 }))('x')).toBeNull();
    expect(
      await createIconLoader(
        async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }),
      )('x'),
    ).toBeNull();
    expect(await createIconLoader(async () => png(600 * 1024))('x')).toBeNull();
  });
});
