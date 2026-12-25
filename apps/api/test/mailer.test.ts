import { createServer, type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMailer } from '../src/auth/mailer';
import type { Config } from '../src/config';

/** Un servidor de correo que dice que no sabe cifrar, como haría alguien en medio. */
describe('correo por SMTP', () => {
  const received: string[] = [];
  let server: Server;

  beforeAll(async () => {
    server = createServer((socket) => {
      socket.write('220 pruebas\r\n');
      socket.on('error', () => {});
      socket.on('data', (data) => {
        const line = data.toString();
        received.push(line);
        if (line.startsWith('EHLO')) socket.write('250-pruebas\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (line.startsWith('QUIT')) socket.end('221 adios\r\n');
        else if (line.startsWith('STARTTLS')) socket.write('502 no\r\n');
        else socket.write('250 ok\r\n');
      });
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  });

  afterAll(() => new Promise((done) => server.close(done)));

  it('no manda la contraseña si la conexión no se puede cifrar', async () => {
    const { port } = server.address() as AddressInfo;
    const send = createMailer({
      env: 'production',
      smtpUrl: `smtp://usuario:clave@127.0.0.1:${port}`,
      mailFrom: 'PokeHub <no-reply@example.com>',
    } as Config);
    await expect(send({ to: 'a@example.com', subject: 'Hola', text: 'Hola' })).rejects.toThrow();
    expect(received.some((line) => line.startsWith('EHLO'))).toBe(true);
    expect(received.join('')).not.toMatch(/AUTH/);
  });
});
