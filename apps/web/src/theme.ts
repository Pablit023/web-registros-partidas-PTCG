// Tema de la app: claro, oscuro o el del sistema. Se elige en Ajustes y se guarda en la base local.
// Como el idioma, se apunta también en localStorage para que la app arranque ya con sus colores:
// el script public/arranque.js lo lee antes de pintar nada, y así no hay un parpadeo del otro tema.

import { type Theme, THEMES } from '@pokehub/domain/settings';

export { THEMES };
export type { Theme };

const STORAGE_KEY = 'tema';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme);
}

/** El tema que se ve: el elegido o, si no hay, el del sistema. */
export function resolveTheme(choice: Theme | null, systemLight: boolean): Theme {
  return choice ?? (systemLight ? 'light' : 'dark');
}

function systemQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(LIGHT_QUERY) : null;
}

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

let choice: Theme | null = storedTheme();

function updateDocument() {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = resolveTheme(choice, systemQuery()?.matches ?? false);
}
updateDocument();
// Si el sistema no dice nada, oscuro, que es como nació la app. Con el tema automático, la app cambia en cuanto cambia el sistema.
systemQuery()?.addEventListener('change', updateDocument);

/** Cambia el tema. `null` vuelve al del sistema. */
export function applyTheme(next: Theme | null): void {
  try {
    if (next) localStorage.setItem(STORAGE_KEY, next);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin localStorage el tema se aplica igual; al volver a abrir lo trae la base local.
  }
  choice = next;
  updateDocument();
}
