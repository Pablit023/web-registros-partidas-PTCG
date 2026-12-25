// Los correos de las cuentas: verificar, recuperar la contraseña y avisar de un registro repetido.

import { isLanguage, type Language } from '@pokehub/domain/settings';
import nodemailer from 'nodemailer';
import type { Config } from '../config';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export type SendMail = (mail: Mail) => Promise<void>;

/**
 * Con smtp:// (puerto 587) la conexión empieza sin cifrar y se cifra después. Si hay contraseña, se
 * exige: sin esto, quien estuviera en medio podría quitar el cifrado y leerla.
 */
export function requireTls(smtpUrl: string): string {
  const url = new URL(smtpUrl);
  if (url.protocol === 'smtp:' && url.password) url.searchParams.set('requireTLS', 'true');
  return url.href;
}

/** Por SMTP o, sin servidor de correo (solo en desarrollo), por la consola. */
export function createMailer(config: Config): SendMail {
  if (!config.smtpUrl) {
    return async (mail) => {
      if (config.env === 'development')
        console.log(`\n--- Correo para ${mail.to} ---\n${mail.subject}\n\n${mail.text}\n---\n`);
    };
  }
  const transport = nodemailer.createTransport(requireTls(config.smtpUrl));
  return async (mail) => {
    await transport.sendMail({ from: config.mailFrom, ...mail });
  };
}

export type MailKind = 'verify' | 'reset' | 'existing' | 'changed';

const TEXTS: Record<Language, Record<MailKind, { subject: string; body: string; end: string }>> = {
  es: {
    verify: {
      subject: 'Confirma tu correo',
      body: 'Para terminar de crear tu cuenta, abre este enlace (vale 1 hora):',
      end: 'Si no has creado una cuenta, no hagas nada.',
    },
    reset: {
      subject: 'Cambia tu contraseña',
      body: 'Para poner una contraseña nueva, abre este enlace (vale 1 hora y una sola vez):',
      end: 'Si no lo has pedido tú, no hagas nada: tu contraseña sigue igual.',
    },
    existing: {
      subject: 'Ya tienes una cuenta',
      body: 'Alguien ha intentado crear una cuenta con este correo, que ya tiene una. Si eras tú, entra o recupera la contraseña aquí:',
      end: 'Si no eras tú, no hagas nada.',
    },
    changed: {
      subject: 'Tu contraseña ha cambiado',
      body: 'Se ha cambiado la contraseña de tu cuenta. Si no has sido tú, pon otra ahora mismo aquí:',
      end: 'Si has sido tú, no hagas nada.',
    },
  },
  en: {
    verify: {
      subject: 'Confirm your email',
      body: 'To finish creating your account, open this link (valid for 1 hour):',
      end: "If you didn't create an account, do nothing.",
    },
    reset: {
      subject: 'Change your password',
      body: 'To set a new password, open this link (valid for 1 hour, once):',
      end: "If you didn't ask for this, do nothing: your password stays the same.",
    },
    existing: {
      subject: 'You already have an account',
      body: 'Someone tried to create an account with this email, which already has one. If it was you, sign in or reset your password here:',
      end: "If it wasn't you, do nothing.",
    },
    changed: {
      subject: 'Your password has changed',
      body: "The password of your account has been changed. If it wasn't you, set a new one right away here:",
      end: 'If it was you, do nothing.',
    },
  },
  de: {
    verify: {
      subject: 'Bestätige deine E-Mail-Adresse',
      body: 'Öffne diesen Link, um dein Konto fertig anzulegen (1 Stunde gültig):',
      end: 'Falls du kein Konto angelegt hast, musst du nichts tun.',
    },
    reset: {
      subject: 'Ändere dein Passwort',
      body: 'Öffne diesen Link, um ein neues Passwort zu setzen (1 Stunde und einmal gültig):',
      end: 'Falls du das nicht angefordert hast, musst du nichts tun: Dein Passwort bleibt gleich.',
    },
    existing: {
      subject: 'Du hast bereits ein Konto',
      body: 'Jemand wollte mit dieser Adresse ein Konto anlegen, sie hat aber schon eins. Falls du es warst, melde dich hier an oder setze dein Passwort zurück:',
      end: 'Falls du es nicht warst, musst du nichts tun.',
    },
    changed: {
      subject: 'Dein Passwort wurde geändert',
      body: 'Das Passwort deines Kontos wurde geändert. Falls du es nicht warst, setze hier sofort ein neues:',
      end: 'Falls du es warst, musst du nichts tun.',
    },
  },
  fr: {
    verify: {
      subject: 'Confirmez votre adresse e-mail',
      body: 'Pour terminer la création de votre compte, ouvrez ce lien (valable 1 heure) :',
      end: "Si vous n'avez pas créé de compte, ne faites rien.",
    },
    reset: {
      subject: 'Changez votre mot de passe',
      body: 'Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure, une seule fois) :',
      end: "Si vous n'avez rien demandé, ne faites rien : votre mot de passe ne change pas.",
    },
    existing: {
      subject: 'Vous avez déjà un compte',
      body: "Quelqu'un a essayé de créer un compte avec cette adresse, qui en a déjà un. Si c'était vous, connectez-vous ou réinitialisez votre mot de passe ici :",
      end: "Si ce n'était pas vous, ne faites rien.",
    },
    changed: {
      subject: 'Votre mot de passe a changé',
      body: "Le mot de passe de votre compte a été modifié. Si ce n'était pas vous, choisissez-en un autre tout de suite ici :",
      end: "Si c'était vous, ne faites rien.",
    },
  },
  it: {
    verify: {
      subject: 'Conferma la tua e-mail',
      body: "Per finire di creare l'account, apri questo link (valido 1 ora):",
      end: 'Se non hai creato un account, non fare nulla.',
    },
    reset: {
      subject: 'Cambia la password',
      body: 'Per impostare una nuova password, apri questo link (valido 1 ora e una sola volta):',
      end: "Se non l'hai chiesto tu, non fare nulla: la password resta la stessa.",
    },
    existing: {
      subject: 'Hai già un account',
      body: 'Qualcuno ha provato a creare un account con questa e-mail, che ne ha già uno. Se eri tu, accedi o reimposta la password qui:',
      end: 'Se non eri tu, non fare nulla.',
    },
    changed: {
      subject: 'La tua password è cambiata',
      body: "La password del tuo account è stata cambiata. Se non sei stato tu, impostane subito un'altra qui:",
      end: 'Se sei stato tu, non fare nulla.',
    },
  },
  pt: {
    verify: {
      subject: 'Confirme o seu e-mail',
      body: 'Para acabar de criar a conta, abra esta ligação (válida durante 1 hora):',
      end: 'Se não criou uma conta, não faça nada.',
    },
    reset: {
      subject: 'Mude a sua palavra-passe',
      body: 'Para definir uma nova palavra-passe, abra esta ligação (válida 1 hora e uma só vez):',
      end: 'Se não foi o próprio a pedir, não faça nada: a palavra-passe continua igual.',
    },
    existing: {
      subject: 'Já tem uma conta',
      body: 'Alguém tentou criar uma conta com este e-mail, que já tem uma. Se foi o próprio, entre ou recupere a palavra-passe aqui:',
      end: 'Se não foi o próprio, não faça nada.',
    },
    changed: {
      subject: 'A sua palavra-passe mudou',
      body: 'A palavra-passe da sua conta foi alterada. Se não foi o próprio, defina já outra aqui:',
      end: 'Se foi o próprio, não faça nada.',
    },
  },
};

/** El idioma de la web llega en Accept-Language. Si no es uno de los suyos, inglés. */
export function mailLanguage(header: string | null | undefined): Language {
  const code = header?.slice(0, 2).toLowerCase();
  return isLanguage(code) ? code : 'en';
}

export function composeMail(kind: MailKind, language: Language, to: string, url: string): Mail {
  const { subject, body, end } = TEXTS[language][kind];
  return { to, subject: `PokeHub: ${subject}`, text: `${body}\n\n${url}\n\n${end}` };
}

export type AccountMail = (
  kind: MailKind,
  to: string,
  path: string,
  acceptLanguage: string | null | undefined,
) => void;

/**
 * Manda los correos de las cuentas sin esperar a que salgan: si se esperase, lo que tarda la respuesta
 * diría si el correo está registrado.
 */
export function createAccountMail(
  config: Config,
  sendMail: SendMail,
  onError: () => void,
): AccountMail {
  return (kind, to, path, acceptLanguage) => {
    const language = mailLanguage(acceptLanguage);
    sendMail(composeMail(kind, language, to, `${config.appUrl}${path}`)).catch(onError);
  };
}
