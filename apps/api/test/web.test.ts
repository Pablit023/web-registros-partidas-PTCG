import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import { registerErrorHandlers } from '../src/http/errors';
import { registerWeb } from '../src/http/web';

describe('la API sirve la web compilada', () => {
  let app: FastifyInstance;
  let dir: string;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'pokehub-web-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'index.html'), '<title>PokeHub</title>');
    writeFileSync(join(dir, 'assets/app-1234.js'), 'export {};');
    app = Fastify();
    registerErrorHandlers(app, { servesWeb: true });
    await registerWeb(app, dir);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    rmSync(dir, { recursive: true });
  });

  it('da la página en la portada y en cualquier dirección de la app', async () => {
    for (const url of ['/', '/mazos', '/u/ana', '/cartas?q=pikachu']) {
      const response = await app.inject(url);
      expect(response.statusCode, url).toBe(200);
      expect(response.body).toContain('PokeHub');
      expect(response.headers['cache-control']).toBe('no-cache');
    }
  });

  it('deja guardar para siempre los archivos con resumen en el nombre', async () => {
    const response = await app.inject('/assets/app-1234.js');
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('immutable');
  });

  it('no disfraza de página lo que no existe', async () => {
    for (const url of [
      '/api/v1/nada',
      '/assets/no.js',
      '/.env',
      '/../package.json',
      '/..%2f..%2fetc%2fpasswd.txt',
    ])
      expect((await app.inject(url)).statusCode, url).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/mazos' })).statusCode).toBe(404);
  });
});
