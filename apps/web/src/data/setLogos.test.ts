import { describe, expect, it } from 'vitest';
import { setLogo } from './setLogos';

const tcgdex = (id: string) =>
  id === 'swsh12' || id === 'sv06' ? `https://t/${id}/logo` : undefined;
const files = Object.keys(import.meta.glob('../../public/logos/*.webp'));
const inApp = (path: string) => files.includes(`../../public${path}`);

describe('setLogo', () => {
  it('usa el de TCGdex si lo tiene', () => {
    expect(setLogo('sv06', 'es', tcgdex)).toBe('https://t/sv06/logo.webp');
    expect(setLogo('sv99', 'es', tcgdex)).toBeUndefined();
  });

  it('da a las colecciones el de su expansión', () => {
    expect(setLogo('swsh12tg', 'es', tcgdex)).toBe('https://t/swsh12/logo.webp');
    expect(setLogo('30th-c', 'es', tcgdex)).toBe('/logos/30th-es.webp');
  });

  it('los que pone la app existen, en todos los idiomas', () => {
    const ids = ['30th', 'me05', 'me06', 'mee', 'sm7.5', 'sm3.5', 'xy3', 'hgss3', 'svp', '2024sv']
      .concat(['2023sv', '2011bw', 'mfb', 'tk-ex-p', 'tk-dp-l', 'tk-hs-g', 'tk-bw-e', 'tk-xy-sy'])
      .concat(['tk-sm-r']);
    for (const language of ['es', 'en', 'fr', 'de', 'it', 'pt'] as const)
      for (const id of ids) expect(inApp(setLogo(id, language, tcgdex) ?? '/nada')).toBe(true);
  });
});
