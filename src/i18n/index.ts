// Idioma de la app. Se elige en Ajustes y se guarda en la base local; sin elegir, se usa el del
// navegador. Además se apunta en localStorage para que la app arranque ya en ese idioma, antes de
// leer la base de datos.

import { useSyncExternalStore } from 'react';
import { de } from './de';
import { en } from './en';
import { es, type Messages } from './es';
import { fr } from './fr';
import { it } from './it';
import { pt } from './pt';

export type { Messages };

export const LANGUAGES = ['es', 'en', 'de', 'fr', 'it', 'pt'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Cada idioma se ofrece con su propio nombre, para que se encuentre aunque no se entienda el otro. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  es: 'Español',
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  pt: 'Português',
};

const MESSAGES: Record<Language, Messages> = { es, en, de, fr, it, pt };
const LOCALES: Record<Language, string> = {
  es: 'es-ES',
  en: 'en-GB',
  de: 'de-DE',
  fr: 'fr-FR',
  it: 'it-IT',
  pt: 'pt-PT',
};
const STORAGE_KEY = 'idioma';

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}

/** El primer idioma del navegador que tiene la app. Si no tiene ninguno, inglés. */
export function browserLanguage(preferred: readonly string[] = navigatorLanguages()): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLanguage(base)) return base;
  }
  return 'en';
}

function navigatorLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

function storedLanguage(): Language | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

let current: Language = storedLanguage() ?? browserLanguage();
const listeners = new Set<() => void>();

function updateDocument() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = MESSAGES[current].htmlTitle;
}
updateDocument();

/** Cambia el idioma. `null` vuelve al del navegador. */
export function applyLanguage(choice: Language | null): void {
  try {
    if (choice) localStorage.setItem(STORAGE_KEY, choice);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin localStorage (modo privado estricto) el idioma se aplica igual, solo que no se recuerda
    // hasta que la base local lo cargue.
  }
  const next = choice ?? browserLanguage();
  if (next === current) return;
  current = next;
  updateDocument();
  for (const listener of listeners) listener();
}

export function getLanguage(): Language {
  return current;
}

/** Los textos del idioma actual, para código que no es un componente (errores, avisos). */
export function getMessages(): Messages {
  return MESSAGES[current];
}

export function getLocale(): string {
  return LOCALES[current];
}

export function useLanguage(): Language {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}

/** Los textos del idioma actual. El componente se vuelve a pintar al cambiar de idioma. */
export function useT(): Messages {
  return MESSAGES[useLanguage()];
}
