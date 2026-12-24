import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBreachCheck } from '../src/auth/passwords';
import { account, verification } from '../src/db/schema';
import { APP_URL, Client, lastToken, PASSWORD, signedIn, testApp, type TestApp } from './helpers';

const code = (response: { json: () => { error?: { code: string } } }) =>
  response.json().error?.code;

describe('cuentas', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await testApp();
  });
  afterAll(() => t.close());

  it('registro, verificación, entrada y salida', async () => {
    const ana = new Client(t, 'Ana_1');
    const credentials = { email: ana.email, password: PASSWORD };
    expect(
      (await ana.post('/auth/sign-up', { ...credentials, username: 'Ana_1' })).statusCode,
    ).toBe(200);

    // Sin verificar no se entra.
    expect(code(await ana.post('/auth/sign-in', credentials))).toBe('email_not_verified');
    expect((await ana.get('/auth/session')).json()).toEqual({ user: null });

    await ana.post('/auth/verify-email', { token: lastToken(t, ana.email) });
    expect((await ana.post('/auth/sign-in', credentials)).statusCode).toBe(200);
    expect((await ana.get('/auth/session')).json().user).toMatchObject({
      username: 'Ana_1',
      email: ana.email,
    });

    await ana.post('/auth/sign-out');
    expect((await ana.get('/auth/session')).json()).toEqual({ user: null });
  });

  it('la cookie de sesión no se puede leer desde la página', async () => {
    const eva = await signedIn(t, 'Eva_1');
    const response = await eva.post('/auth/sign-in', { email: eva.email, password: PASSWORD });
    const cookie = String(response.headers['set-cookie']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(response.body).toBe('{"ok":true}');
  });

  it('con https la cookie solo viaja cifrada', async () => {
    const secure = await testApp({ config: { appUrl: 'https://pokehub.example' } });
    const headers = { origin: 'https://pokehub.example' };
    const post = (url: string, payload: object) =>
      secure.app.inject({ method: 'POST', url: `/api/v1/auth${url}`, headers, payload });
    const email = 'leo@example.com';
    await post('/sign-up', { email, username: 'Leo', password: PASSWORD });
    await post('/verify-email', { token: lastToken(secure, email) });
    const response = await post('/sign-in', { email, password: PASSWORD });
    expect(String(response.headers['set-cookie'])).toContain('Secure');
    await secure.close();
  });

  it('no dice si un correo ya está registrado', async () => {
    const luz = await signedIn(t, 'Luz_1');
    const other = new Client(t, 'Otra');
    const fresh = await other.post('/auth/sign-up', {
      email: 'nueva@example.com',
      username: 'Nueva',
      password: PASSWORD,
    });
    const repeated = await other.post('/auth/sign-up', {
      email: luz.email,
      username: 'Repetida',
      password: PASSWORD,
    });
    expect([repeated.statusCode, repeated.body]).toEqual([fresh.statusCode, fresh.body]);
    // Quien tiene la cuenta sí se entera, por correo.
    expect(t.mails.at(-1)).toMatchObject({ to: luz.email });

    for (const path of ['/auth/request-password-reset', '/auth/resend-verification']) {
      const known = await other.post(path, { email: luz.email });
      const unknown = await other.post(path, { email: 'nadie@example.com' });
      expect([path, known.statusCode, known.body]).toEqual([
        path,
        unknown.statusCode,
        unknown.body,
      ]);
    }

    const wrong = await other.post('/auth/sign-in', { email: luz.email, password: 'no es esta' });
    const nobody = await other.post('/auth/sign-in', {
      email: 'nadie@example.com',
      password: 'no es esta',
    });
    expect([wrong.statusCode, wrong.body]).toEqual([nobody.statusCode, nobody.body]);
    expect(code(wrong)).toBe('wrong_credentials');
  });

  it('el nombre de usuario es único sin contar mayúsculas y tiene que valer', async () => {
    await signedIn(t, 'Pedro');
    const other = new Client(t, 'x');
    const signUp = (username: string) =>
      other.post('/auth/sign-up', { email: 'otro@example.com', username, password: PASSWORD });
    expect(code(await signUp('pEDRO'))).toBe('username_taken');
    for (const bad of ['ab', 'con espacio', '<script>', 'a'.repeat(21)])
      expect((await signUp(bad)).statusCode).toBe(400);
  });

  it('rechaza contraseñas cortas o filtradas', async () => {
    const x = new Client(t, 'x');
    const signUp = (password: string) =>
      x.post('/auth/sign-up', { email: 'x@example.com', username: 'equis', password });
    expect((await signUp('corta')).statusCode).toBe(400);
    expect(code(await signUp('contraseña-filtrada'))).toBe('password_breached');
  });

  it('recuperar la contraseña cierra las sesiones y el código vale una vez', async () => {
    const noa = await signedIn(t, 'Noa_1');
    await noa.post('/auth/request-password-reset', { email: noa.email });
    const token = lastToken(t, noa.email);
    const reset = () =>
      new Client(t).post('/auth/reset-password', { token, password: 'otra clave de prueba' });
    expect((await reset()).statusCode).toBe(200);
    expect((await noa.get('/auth/session')).json()).toEqual({ user: null });
    expect(code(await reset())).toBe('invalid_token');
    const signIn = (password: string) => noa.post('/auth/sign-in', { email: noa.email, password });
    expect((await signIn(PASSWORD)).statusCode).toBe(401);
    expect((await signIn('otra clave de prueba')).statusCode).toBe(200);
  });

  it('cambiar la contraseña pide la actual y cierra las demás sesiones', async () => {
    const iris = await signedIn(t, 'Iris_1');
    const tablet = new Client(t, 'Iris_1');
    await tablet.post('/auth/sign-in', { email: iris.email, password: PASSWORD });
    const change = (currentPassword: string) =>
      iris.post('/auth/change-password', { currentPassword, password: 'clave nueva de iris' });
    expect(code(await change('no es esta'))).toBe('wrong_credentials');
    expect((await change(PASSWORD)).statusCode).toBe(200);
    expect((await iris.get('/auth/session')).json().user).not.toBeNull();
    expect((await tablet.get('/auth/session')).json().user).toBeNull();
  });

  it('cerrar todas las sesiones las cierra todas', async () => {
    const teo = await signedIn(t, 'Teo_1');
    const tablet = new Client(t, 'Teo_1');
    await tablet.post('/auth/sign-in', { email: teo.email, password: PASSWORD });
    expect((await teo.post('/auth/sign-out-everywhere')).statusCode).toBe(200);
    expect((await teo.get('/auth/session')).json().user).toBeNull();
    expect((await tablet.get('/auth/session')).json().user).toBeNull();
  });

  it('en la base de datos no hay contraseñas ni códigos legibles', async () => {
    const sol = await signedIn(t, 'Sol_1');
    await sol.post('/auth/request-password-reset', { email: sol.email });
    const token = lastToken(t, sol.email);
    const stored = JSON.stringify([
      await t.database.db.select().from(account),
      await t.database.db.select().from(verification),
    ]);
    expect(stored).not.toContain(PASSWORD);
    expect(stored).not.toContain(token);
  });

  it('las demás rutas de Better Auth no están abiertas', async () => {
    const x = await signedIn(t, 'Zoe_1');
    for (const path of [
      '/update-user',
      '/sign-in/username',
      '/is-username-available',
      '/list-sessions',
    ])
      expect((await x.post(`/auth${path}`, { username: 'otra' })).statusCode).toBe(404);
  });

  it('no acepta entrar desde otra página', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/api/v1/auth/sign-in',
      headers: { origin: 'https://otra.example' },
      payload: { email: 'a@example.com', password: 'x' },
    });
    expect(response.statusCode).toBe(403);
    expect(APP_URL).not.toBe('https://otra.example');
  });
});

it('tras varios intentos fallidos hay que esperar', async () => {
  const t = await testApp({ limitFactor: 1 });
  const x = new Client(t, 'x');
  const attempt = (email: string) => x.post('/auth/sign-in', { email, password: 'mala' });
  for (let i = 0; i < 10; i++) expect((await attempt('a@example.com')).statusCode).toBe(401);
  expect(code(await attempt('A@example.com'))).toBe('too_many_requests');
  // Otra cuenta desde el mismo sitio todavía puede.
  expect((await attempt('b@example.com')).statusCode).toBe(401);
  await t.close();
});

describe('contraseñas filtradas', () => {
  // SHA-1 de "password": 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8
  const answer = (body: string) => async () => new Response(body);

  it('solo manda el principio del resumen y reconoce las que salen', async () => {
    let asked = '';
    const check = createBreachCheck(async (url) => {
      asked = url;
      return new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824');
    });
    expect(await check('password')).toBe(true);
    expect(asked).toBe('https://api.pwnedpasswords.com/range/5BAA6');
  });

  it('no cuenta el relleno ni falla si el servicio no contesta', async () => {
    const padding = createBreachCheck(answer('1E4C9B93F3F0682250B6CF8331B7EE68FD8:0'));
    expect(await padding('password')).toBe(false);
    const down = createBreachCheck(() => Promise.reject(new Error('sin red')));
    expect(await down('password')).toBe(false);
  });
});
