import { describe, expect, it } from 'vitest';
import type { Mail } from '../src/auth/mailer';
import { createAlerts } from '../src/http/alerts';

const MINUTE = 60_000;

function setup() {
  const mails: Mail[] = [];
  const clock = { now: 0 };
  const alerts = createAlerts(
    'yo@example.com',
    async (mail) => {
      mails.push(mail);
    },
    () => clock.now,
  );
  return { mails, clock, alerts };
}

describe('avisos a quien lleva la app', () => {
  it('avisa de un error del servidor, y como mucho una vez por hora', async () => {
    const { mails, clock, alerts } = setup();
    alerts.count('server_error');
    await alerts.check();
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ to: 'yo@example.com' });
    expect(mails[0]?.text).toContain('Errores del servidor: 1');

    alerts.count('server_error');
    clock.now += 5 * MINUTE;
    await alerts.check();
    expect(mails).toHaveLength(1);
    clock.now += 60 * MINUTE;
    await alerts.check();
    expect(mails).toHaveLength(2);
  });

  it('avisa de muchos intentos seguidos, no de unos pocos', async () => {
    const { mails, clock, alerts } = setup();
    for (let i = 0; i < 49; i++) alerts.count('wrong_credentials');
    await alerts.check();
    expect(mails).toHaveLength(0);

    // Los de la hora anterior ya no cuentan.
    clock.now += 60 * MINUTE;
    await alerts.check();
    alerts.count('wrong_credentials');
    await alerts.check();
    expect(mails).toHaveLength(0);

    for (let i = 0; i < 49; i++) alerts.count('too_many_requests');
    await alerts.check();
    expect(mails).toHaveLength(1);
  });

  it('no avisa de los cambios normales de una cuenta', async () => {
    const { mails, alerts } = setup();
    for (let i = 0; i < 100; i++) alerts.count('password_changed');
    await alerts.check();
    expect(mails).toHaveLength(0);
  });
});
