// Tarjeta del resumen de un torneo como imagen PNG, dibujada en un <canvas> sin librerías.

import { fit, loadImage, roundedRect, themeColors, toPng } from '../../canvas';
import { pokemonIconUrl } from '@pokehub/domain/pokemonIcons';
import { formatRecord, type TournamentSummary } from '@pokehub/domain/tournaments';
import type { GameResult } from '@pokehub/domain/types';

export interface TournamentImageTexts {
  brand: string;
  name: string;
  /** Fecha (o fechas) del torneo, ya formateada. */
  date: string;
  /** «3.º puesto», o null si no se apuntó. */
  placement: string | null;
  roundRecordLabel: string;
  gameRecord: string;
  myDeckLabel: string;
  unknownDeck: string;
  noOpponent: string;
  pending: string;
  roundLabel: (round: number | null, index: number) => string;
  /** Nombre que sale en lugar del rival cuando se ocultan los nombres. */
  hiddenName: (index: number) => string;
}

export interface TournamentImageOptions {
  summary: TournamentSummary;
  texts: TournamentImageTexts;
  myDeckIcons: string[];
  hideNames: boolean;
}

const WIDTH = 1080;
const PAD = 64;
const HEADER = 400;
const ROW = 104;
const FOOTER = 96;
const ICON = 64;

/**
 * Un icono que se pueda dibujar sin «manchar» el canvas (si no, no se podría exportar el PNG):
 * primero de Limitless con CORS y, si no lo permite, de la copia que sirve la app en /api/v1/icons.
 * Si las dos fallan (por ejemplo, sin conexión), null: la tarjeta escribe el nombre del mazo.
 */
async function loadIcon(slug: string): Promise<HTMLImageElement | null> {
  return (
    (await loadImage(pokemonIconUrl(slug), true)) ??
    (await loadImage(`/api/v1/icons/${encodeURIComponent(slug)}`, false))
  );
}

async function loadIcons(slugs: string[]): Promise<HTMLImageElement[]> {
  const images = await Promise.all(slugs.slice(0, 3).map(loadIcon));
  return images.filter((image): image is HTMLImageElement => image !== null);
}

/** Dibuja los iconos (o, sin iconos, el nombre) a partir de x y devuelve dónde acaba. */
function drawDeck(
  ctx: CanvasRenderingContext2D,
  icons: HTMLImageElement[],
  label: string,
  x: number,
  centerY: number,
  maxWidth: number,
  size = ICON,
): number {
  if (icons.length === 0) {
    const text = fit(ctx, label, maxWidth);
    ctx.fillText(text, x, centerY);
    return x + ctx.measureText(text).width;
  }
  icons.forEach((icon, i) => {
    ctx.drawImage(icon, x + i * (size - 8), centerY - size / 2, size, size);
  });
  return x + icons.length * (size - 8) + 8;
}

export async function renderTournamentImage({
  summary,
  texts,
  myDeckIcons,
  hideNames,
}: TournamentImageOptions): Promise<Blob> {
  const colors = themeColors();
  const rounds = summary.rounds;
  const height = HEADER + Math.max(1, rounds.length) * ROW + FOOTER;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');

  const [myIcons, ...rivalIcons] = await Promise.all([
    loadIcons(myDeckIcons),
    ...rounds.map((round) => loadIcons(round.archetype?.icons ?? [])),
  ]);

  const font = (weight: number, size: number) => `${weight} ${size}px ${colors.font}`;
  const resultColor = (result: GameResult | null) =>
    result === 'win'
      ? colors.win
      : result === 'loss'
        ? colors.loss
        : result === 'tie'
          ? colors.tie
          : colors.muted;

  // Fondo y tarjeta.
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = colors.panel;
  roundedRect(ctx, 24, 24, WIDTH - 48, height - 48, 28);
  ctx.fill();
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cabecera: nombre, fecha y puesto.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.text;
  ctx.font = font(700, 52);
  ctx.fillText(fit(ctx, texts.name, WIDTH - PAD * 2), PAD, 104);
  ctx.fillStyle = colors.muted;
  ctx.font = font(400, 30);
  ctx.fillText(
    fit(ctx, [texts.date, texts.placement].filter(Boolean).join(' · '), WIDTH - PAD * 2),
    PAD,
    160,
  );

  // Récord por rondas, grande, y por partidas debajo.
  ctx.fillStyle = colors.accent;
  ctx.font = font(800, 112);
  const record = formatRecord(summary.roundRecord);
  ctx.fillText(record, PAD, 260);
  const recordWidth = ctx.measureText(record).width;
  ctx.fillStyle = colors.text;
  ctx.font = font(600, 30);
  ctx.fillText(
    fit(ctx, texts.roundRecordLabel, WIDTH - PAD * 3 - recordWidth),
    PAD * 1.5 + recordWidth,
    240,
  );
  ctx.fillStyle = colors.muted;
  ctx.font = font(400, 28);
  ctx.fillText(
    fit(ctx, texts.gameRecord, WIDTH - PAD * 3 - recordWidth),
    PAD * 1.5 + recordWidth,
    282,
  );

  // Mi mazo.
  ctx.fillStyle = colors.muted;
  ctx.font = font(400, 28);
  ctx.fillText(texts.myDeckLabel, PAD, 356);
  const labelEnd = PAD + ctx.measureText(texts.myDeckLabel).width + 20;
  ctx.fillStyle = colors.text;
  ctx.font = font(600, 30);
  const myDeck = summary.decks.join(', ') || texts.unknownDeck;
  const iconsEnd = drawDeck(ctx, myIcons ?? [], myDeck, labelEnd, 356, WIDTH - PAD - labelEnd, 56);
  if ((myIcons ?? []).length > 0) {
    ctx.fillText(fit(ctx, myDeck, WIDTH - PAD - iconsEnd - 12), iconsEnd + 12, 356);
  }

  // Una fila por ronda: número, mazo rival, rival y resultado.
  rounds.forEach((round, i) => {
    const top = HEADER + i * ROW;
    const center = top + ROW / 2;
    if (i % 2 === 0) {
      ctx.fillStyle = colors.panel2;
      roundedRect(ctx, PAD - 20, top + 6, WIDTH - (PAD - 20) * 2, ROW - 12, 16);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.muted;
    ctx.font = font(700, 30);
    ctx.fillText(texts.roundLabel(round.round, i + 1), PAD, center);

    ctx.fillStyle = colors.text;
    ctx.font = font(500, 28);
    const deckX = PAD + 90;
    const deckEnd = drawDeck(
      ctx,
      rivalIcons[i] ?? [],
      round.archetype?.name ?? texts.unknownDeck,
      deckX,
      center,
      300,
    );

    const name = hideNames ? texts.hiddenName(i + 1) : round.opponentName || texts.noOpponent;
    const resultX = WIDTH - PAD;
    const nameX = Math.max(deckEnd + 24, deckX + 230);
    ctx.fillStyle = hideNames ? colors.muted : colors.text;
    ctx.font = font(600, 32);
    ctx.fillText(fit(ctx, name, resultX - 150 - nameX), nameX, center);

    ctx.textAlign = 'right';
    ctx.fillStyle = resultColor(round.result);
    ctx.font = font(800, 40);
    ctx.fillText(round.result ? formatRecord(round.games) : texts.pending, resultX, center);
  });

  // Pie con el nombre de la app.
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.muted;
  ctx.font = font(500, 26);
  ctx.fillText(texts.brand, WIDTH - PAD, height - 24 - FOOTER / 2);

  return toPng(canvas);
}
