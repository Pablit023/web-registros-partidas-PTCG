// Avisa por correo a quien lleva la app cuando algo va mal: errores del servidor o muchos intentos
// sospechosos seguidos. Solo cuenta cuántos ha habido; los detalles están en el registro.

import type { SendMail } from '../auth/mailer';
import type { SecurityEvent } from './securityLog';

export type AlertKind = SecurityEvent | 'server_error';

/** Cambios que hace la gente con su propia cuenta: se registran, pero no son para alarmarse. */
const NORMAL: readonly AlertKind[] = ['password_changed', 'password_reset', 'account_deleted'];
const MANY_ATTEMPTS = 50;
/** Como mucho un correo por hora, para que un ataque no llene el buzón. */
const HOUR = 60 * 60 * 1000;

const LABELS: Partial<Record<AlertKind, string>> = {
  server_error: 'Errores del servidor',
  wrong_credentials: 'Contraseñas equivocadas',
  invalid_token: 'Enlaces de correo no válidos',
  forbidden_origin: 'Peticiones desde otras webs',
  too_many_requests: 'Límites de peticiones pasados',
};

export function createAlerts(to: string, sendMail: SendMail, now: () => number = Date.now) {
  const counts = new Map<AlertKind, number>();
  let since = now();
  let lastMail = -Infinity;

  return {
    count(kind: AlertKind): void {
      if (!NORMAL.includes(kind)) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    },
    /** Se llama cada pocos minutos: manda el aviso si toca. */
    async check(): Promise<void> {
      if (now() - lastMail < HOUR) return;
      const errors = counts.get('server_error') ?? 0;
      const attempts = [...counts.values()].reduce((sum, n) => sum + n, 0) - errors;
      if (errors > 0 || attempts >= MANY_ATTEMPTS) {
        const lines = [...counts].map(([kind, n]) => `- ${LABELS[kind] ?? kind}: ${n}`);
        const text = `Desde ${new Date(since).toISOString()}:\n\n${lines.join('\n')}\n\nMira el registro de la app para ver qué ha pasado.`;
        lastMail = now();
        counts.clear();
        since = now();
        await sendMail({ to, subject: 'PokeHub: algo va mal', text });
      } else if (now() - since >= HOUR) {
        // Unos pocos intentos sueltos a lo largo del día son normales: no se acumulan.
        counts.clear();
        since = now();
      }
    },
  };
}
