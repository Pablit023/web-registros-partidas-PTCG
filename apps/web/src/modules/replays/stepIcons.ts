import type { StepKind } from '@pokehub/domain/replay';

export const STEP_ICONS: Record<StepKind, string> = {
  setup: '🎬',
  turn: '🔄',
  play: '🃏',
  stadium: '🏟️',
  bench: '➕',
  evolve: '⬆️',
  attach: '🔗',
  retreat: '↩️',
  promote: '↪️',
  ability: '✨',
  attack: '⚔️',
  effect: '💫',
  knockout: '💥',
  prize: '🏆',
  result: '🏁',
  other: '•',
};
