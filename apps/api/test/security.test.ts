import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkQuotas } from '../src/data/store';
import { cleanUp } from '../src/db/cleanup';
import { session, user } from '../src/db/schema';
import { ipKey } from '../src/http/clientIp';
import { game } from './fixtures';
import { APP_URL, Client, lastToken, PASSWORD, signedIn, testApp, type TestApp } from './helpers';

/** Las únicas rutas que se pueden usar sin haber entrado. Una nueva tiene que añadirse aquí a propósito. */
const PUBLIC = [
  'GET /api/v1/auth/session',
  'GET /api/v1/health',
  'GET /api/v1/icons/{name}',
  'GET /api/v1/users/{username}',
  'GET /api/v1/users/{username}/replays/{id}',
  'POST /api/v1/auth/request-password-reset',
  'POST /api/v1/auth/resend-verification',
  'POST /api/v1/auth/reset-password',
  'POST /api/v1/auth/sign-in',
  'POST /api/v1/auth/sign-out',
  'POST /api/v1/auth/sign-up',
  'POST /api/v1/auth/verify-email',
];
/** Miran la sesión dentro, después de comprobar los datos. */
const CHECKED_INSIDE = {
  'POST /api/v1/auth/change-password': { currentPassword: PASSWORD, password: 'otra clave larga' },
  'POST /api/v1/auth/delete-account': { password: PASSWORD },
};

describe('acceso a las rutas', () => {
  let t: TestApp;
  let routes: { method: string; path: string }[];
  beforeAll(async () => {
    t = await testApp();
    await t.app.ready();
    routes = Object.entries(t.app.swagger().paths ?? {}).flatMap(([path, methods]) =>
      Object.keys(methods ?? {}).map((method) => ({ method: method.toUpperCase(), path })),
    );
  });
  afterAll(() => t.close());

  it('sin entrar, todas las rutas que no son públicas responden 401', async () => {
    const open: string[] = [];
    for (const { method, path } of routes) {
      const name = `${method} ${path}`;
      const response = await t.app.inject({
        method: method as 'GET',
        url: path.replace('{username}', 'alguien').replace('{table}', 'games').replace('{id}', 'x'),
        headers: { origin: APP_URL },
        payload:
          method === 'GET'
            ? undefined
            : (CHECKED_INSIDE[name as keyof typeof CHECKED_INSIDE] ?? {}),
      });
      if (response.statusCode !== 401) open.push(name);
    }
    expect(open.sort()).toEqual(PUBLIC);
    expect(routes.length).toBeGreaterThan(25);
  });

  it('ningún cambio vale si lo pide otra página', async () => {
    const ana = await signedIn(t, 'Ana');
    const cookie = String(
      (
        await ana.post('/auth/sign-in', {
          email: ana.email,
          password: PASSWORD,
        })
      ).headers['set-cookie'],
    ).split(';')[0];
    for (const { method, path } of routes.filter((route) => route.method !== 'GET')) {
      const response = await t.app.inject({
        method: method as 'POST',
        url: path,
        headers: { cookie, origin: 'https://otra.example' },
        payload: {},
      });
      expect([method, path, response.statusCode]).toEqual([method, path, 403]);
    }
  });

  it('una sesión inventada o cambiada no vale', async () => {
    for (const cookie of ['pokehub.session_token=inventado', 'pokehub.session_token=a.b']) {
      const response = await t.app.inject({ url: '/api/v1/me/state', headers: { cookie } });
      expect(response.statusCode).toBe(401);
    }
  });
});

describe('límites', () => {
  it('detrás de un proxy, una dirección inventada no da más intentos', async () => {
    const t = await testApp({ config: { trustedProxies: 1 }, requestsPerMinute: 2 });
    const statuses: number[] = [];
    for (const invented of ['1.1.1.1', '2.2.2.2', '3.3.3.3']) {
      const headers = { 'x-forwarded-for': `${invented}, 9.9.9.9` };
      statuses.push((await t.app.inject({ url: '/api/v1/health', headers })).statusCode);
    }
    expect(statuses).toEqual([200, 200, 429]);
    await t.close();
  });

  it('en IPv6 cuenta la red entera', () => {
    expect(ipKey('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2::/64');
    expect(ipKey('2001:0db8:1:2::9')).toBe('2001:db8:1:2::/64');
    expect(ipKey('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(ipKey('::ffff:10.0.0.1')).toBe('10.0.0.1');
    expect(ipKey('10.0.0.1')).toBe('10.0.0.1');
  });

  it('una cuenta no puede llenar el disco', async () => {
    const t = await testApp();
    const ana = await signedIn(t, 'Ana');
    const { id } = (await ana.get('/auth/session')).json().user;
    const log = Array.from({ length: 5000 }, (_, i) => `turno ${i * 7919}`).join('\n');
    await ana.post('/me/changes', {
      changes: [{ op: 'put', table: 'games', value: game({ log }) }],
    });
    await expect(checkQuotas(t.database.db, id, ['games'])).resolves.toBeUndefined();
    await expect(checkQuotas(t.database.db, id, ['games'], 10_000)).rejects.toThrow('too_large');
    await t.close();
  });
});

describe('registro y limpieza', () => {
  it('apunta lo que puede ser un ataque, sin datos personales', async () => {
    const lines: string[] = [];
    const t = await testApp({ logStream: { write: (line) => void lines.push(line) } });
    const ana = await signedIn(t, 'Ana');
    await ana.post('/auth/sign-in', { email: ana.email, password: 'clave equivocada' });
    await ana.post('/auth/change-password', {
      currentPassword: PASSWORD,
      password: 'clave nueva 1',
    });
    await ana.post('/auth/request-password-reset', { email: ana.email });
    const token = lastToken(t, ana.email);
    await ana.post('/auth/reset-password', { token, password: 'clave nueva 2' });
    await ana.get('/users/ana?as=me');
    const events = lines.flatMap(
      (line) => (JSON.parse(line) as { security?: string }).security ?? [],
    );
    expect(events).toEqual(['wrong_credentials', 'password_changed', 'password_reset']);
    const all = lines.join('');
    for (const secret of [ana.email, PASSWORD, 'clave', token, '127.0.0.1', 'pokehub.session'])
      expect(all).not.toContain(secret);
    await t.close();
  });

  it('avisa por correo de un cambio de contraseña', async () => {
    const t = await testApp();
    const ana = await signedIn(t, 'Ana');
    await ana.post('/auth/change-password', {
      currentPassword: PASSWORD,
      password: 'clave nueva 1',
    });
    expect(t.mails.at(-1)).toMatchObject({ to: ana.email });
    expect(t.mails.at(-1)?.text).toContain('/recuperar');
    await t.close();
  });

  it('borra lo caducado y las cuentas sin confirmar, y nada más', async () => {
    const t = await testApp();
    const { db } = t.database;
    await signedIn(t, 'Ana');
    const nadie = new Client(t, 'Nadie');
    await nadie.post('/auth/sign-up', {
      email: nadie.email,
      username: 'Nadie',
      password: PASSWORD,
    });
    await cleanUp(db);
    expect(await db.select().from(user)).toHaveLength(2);
    await cleanUp(db, new Date(Date.now() + 25 * 60 * 60 * 1000));
    expect((await db.select().from(user)).map((row) => row.username)).toEqual(['ana']);
    expect(await db.select().from(session)).toHaveLength(1);
    await db.update(session).set({ expiresAt: new Date(0) });
    await cleanUp(db);
    expect(await db.select().from(session)).toHaveLength(0);
    expect(await db.select().from(user).where(eq(user.username, 'ana'))).toHaveLength(1);
    await t.close();
  });
});
