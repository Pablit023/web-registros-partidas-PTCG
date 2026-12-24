// Junta la API en un solo archivo, dist/main.js. Las dependencias de npm se quedan fuera.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/main.js',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  packages: 'external',
  // El código común del repositorio sí va dentro: es TypeScript sin compilar.
  alias: { '@pokehub/domain': '../../packages/domain/src' },
});
