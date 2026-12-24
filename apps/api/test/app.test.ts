import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ConfigError, loadConfig } from '../src/config';
import { APP_URL, testApp, type TestApp } from './helpers';

describe('API base', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await testApp();
    t.app
      .withTypeProvider<ZodTypeProvider>()
      .post('/api/v1/_prueba', { schema: { body: z.object({ n: z.number() }) } }, async () => ({
        ok: true,
      }));
    t.app.get('/api/v1/_fallo', () => {
      throw new Error('select secreto from tabla');
    });
  });
  afterAll(() => t.close());

  it('responde que está bien', async () => {
    const response = await t.app.inject('/api/v1/health');
    expect(response.json()).toEqual({ ok: true });
  });

  it('pone las cabeceras de seguridad y no deja guardar las respuestas', async () => {
    const { headers } = await t.app.inject('/api/v1/health');
    expect(headers['content-security-policy']).toContain("script-src 'self'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['cache-control']).toBe('no-store');
    expect(headers['access-control-allow-origin']).toBeUndefined();
  });

  it('con datos no válidos devuelve 400 y solo dice qué campo está mal', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/api/v1/_prueba',
      headers: { origin: APP_URL },
      payload: { n: 'texto-raro' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: { code: 'invalid_data', fields: ['/n'] } });
  });

  it('un error interno no enseña ningún detalle', async () => {
    const response = await t.app.inject('/api/v1/_fallo');
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: { code: 'internal' } });
  });

  it('rechaza los cambios que no vienen de la web', async () => {
    for (const origin of [undefined, 'https://otra.example', 'null']) {
      const response = await t.app.inject({
        method: 'POST',
        url: '/api/v1/_prueba',
        headers: origin ? { origin } : {},
        payload: { n: 1 },
      });
      expect(response.statusCode).toBe(403);
    }
  });

  it('rechaza un cuerpo demasiado grande', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/api/v1/_prueba',
      headers: { origin: APP_URL, 'content-type': 'application/json' },
      payload: JSON.stringify({ n: 1, relleno: 'x'.repeat(1024 * 1024) }),
    });
    expect(response.statusCode).toBe(413);
  });
});

it('limita cuántas peticiones se pueden hacer', async () => {
  const t = await testApp({ requestsPerMinute: 2 });
  await t.app.inject('/api/v1/health');
  await t.app.inject('/api/v1/health');
  const response = await t.app.inject('/api/v1/health');
  expect(response.statusCode).toBe(429);
  expect(response.json()).toEqual({ error: { code: 'too_many_requests' } });
  await t.close();
});

describe('configuración', () => {
  it('en producción exige base de datos y https', () => {
    const base = { NODE_ENV: 'production' };
    expect(() => loadConfig({ ...base, APP_URL: 'https://a.example' })).toThrow(ConfigError);
    expect(() =>
      loadConfig({ ...base, DATABASE_URL: 'postgres://x', APP_URL: 'http://a.example' }),
    ).toThrow(ConfigError);
  });

  it('el error nombra la variable, pero no su valor', () => {
    expect(() => loadConfig({ PORT: 'clave-secreta' })).toThrow(/PORT/);
    expect(() => loadConfig({ PORT: 'clave-secreta' })).not.toThrow(/clave-secreta/);
  });
});
