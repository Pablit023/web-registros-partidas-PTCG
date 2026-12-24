// Sonidos de la app. Son notas cortas que se generan en el navegador con Web Audio: no hay archivos
// de audio ni nada sacado del juego. Se activan o silencian en Ajustes, con su volumen, y eso se
// guarda en la base local; Layout lo aplica aquí al arrancar y cada vez que cambia.

export const SOUNDS = ['save', 'win', 'loss', 'tie', 'prize', 'unprize', 'error'] as const;
export type Sound = (typeof SOUNDS)[number];

/** Volumen de partida: a medias, para que no asuste la primera vez. */
export const DEFAULT_VOLUME = 0.5;

export interface Note {
  /** Frecuencia en Hz. */
  freq: number;
  /** Cuándo empieza, en segundos desde que suena el efecto. */
  start: number;
  /** Cuánto dura, en segundos. */
  duration: number;
  type: OscillatorType;
  /** Volumen de la nota, de 0 a 1, antes de aplicar el de Ajustes. */
  gain: number;
}

// Notas (Hz) de la escala, para que los efectos suenen afinados entre sí.
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const A4 = 440;
const F4 = 349.23;
const D4 = 293.66;
const G4 = 392;

const note = (
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gain = 0.6,
): Note => ({ freq, start, duration, type, gain });

/** Las notas de cada efecto. */
export function notesOf(sound: Sound): Note[] {
  switch (sound) {
    case 'save':
      // Dos notas rápidas hacia arriba: «hecho».
      return [note(G5, 0, 0.08, 'sine'), note(C6, 0.07, 0.14, 'sine')];
    case 'win':
      // Arpegio mayor que sube y se queda: una pequeña fanfarria.
      return [
        note(C5, 0, 0.12),
        note(E5, 0.11, 0.12),
        note(G5, 0.22, 0.12),
        note(C6, 0.33, 0.45),
        note(G5, 0.33, 0.45, 'sine', 0.3),
      ];
    case 'loss':
      // Tres notas que bajan despacio, sin dramatismo.
      return [note(A4, 0, 0.22), note(F4, 0.2, 0.22), note(D4, 0.4, 0.5)];
    case 'tie':
      // La misma nota dos veces: ni arriba ni abajo.
      return [note(G4, 0, 0.14), note(G4, 0.18, 0.3)];
    case 'prize':
      return [note(E5 * 2, 0, 0.05, 'sine', 0.4)];
    case 'unprize':
      return [note(C5, 0, 0.06, 'sine', 0.4)];
    case 'error':
      // Zumbido grave y corto.
      return [note(150, 0, 0.12, 'square', 0.25), note(120, 0.13, 0.18, 'square', 0.25)];
  }
}

/** Ajusta el volumen de Ajustes (0 a 1) a uno que se nota lineal al oído. */
export function outputGain(volume: number): number {
  const v = Math.min(1, Math.max(0, volume));
  return v * v;
}

let enabled = true;
let volume = DEFAULT_VOLUME;
let context: AudioContext | null = null;

/** Aplica lo elegido en Ajustes. Sin elegir, los sonidos están activados a medio volumen. */
export function applySound(on: boolean | null | undefined, level: number | null | undefined): void {
  enabled = on ?? true;
  volume = level ?? DEFAULT_VOLUME;
}

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  context ??= new AudioContext();
  // El navegador lo deja en pausa hasta que el usuario toca algo; los sonidos siempre van tras un clic.
  if (context.state === 'suspended') void context.resume();
  return context;
}

/**
 * Hace sonar un efecto. `force` suena aunque estén silenciados (para el botón de probar), y
 * `level` prueba un volumen antes de guardarlo.
 */
export function playSound(sound: Sound, { force = false, level = volume } = {}): void {
  if ((!enabled && !force) || level <= 0) return;
  let ctx: AudioContext | null;
  try {
    ctx = audioContext();
  } catch {
    return;
  }
  if (!ctx) return;
  const master = ctx.createGain();
  master.gain.value = outputGain(level);
  master.connect(ctx.destination);
  const now = ctx.currentTime + 0.01;
  for (const n of notesOf(sound)) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = n.type;
    osc.frequency.value = n.freq;
    // Entrada y salida suaves, para que no haga «clic».
    const start = now + n.start;
    const end = start + n.duration;
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(n.gain, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/** El efecto que corresponde a guardar una partida: su resultado si está terminada. */
export function soundForSavedGame(result: 'win' | 'loss' | 'tie' | null): Sound {
  return result ?? 'save';
}
