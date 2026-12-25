// Una imagen PNG con las cartas elegidas.

import { cardImageUrl, type ImageSize } from '@pokehub/domain/catalog';
import { IMAGE_PAD, imageLayout, type Pick } from '@pokehub/domain/picks';
import { fit, loadImage, roundedRect, themeColors, toPng } from '../../canvas';

export interface CardsImageOptions {
  picks: Pick[];
  columns: number;
  title: string;
  showQuantities: boolean;
  brand: string;
  /** El tamaño de las fotos. El pequeño basta si las cartas salen pequeñas. */
  photoSize?: ImageSize;
}

/** Las fotos ya cargadas, para que cambiar el título o las columnas sea inmediato. */
const loaded = new Map<string, Promise<HTMLImageElement | null>>();

function loadPhoto(image: string, size: ImageSize): Promise<HTMLImageElement | null> {
  const url = cardImageUrl(image, size);
  const known = loaded.get(url);
  if (known) return known;
  const photo = loadImage(url, true, 15_000);
  loaded.set(url, photo);
  // Si no ha llegado, la próxima vez se vuelve a pedir.
  void photo.then((result) => !result && loaded.delete(url));
  return photo;
}

/** Las medidas de la imagen, que se saben antes de dibujarla. */
export const cardsImageLayout = (cards: number, columns: number, title: string) =>
  imageLayout(cards, columns, { header: title ? 148 : IMAGE_PAD, footer: 84 });

/** Dibuja la imagen. `missing` son las cartas de las que solo ha podido salir el nombre. */
export async function renderCardsImage({
  picks,
  columns,
  title,
  showQuantities,
  brand,
  photoSize = 'high.webp',
}: CardsImageOptions): Promise<{ blob: Blob; missing: string[] }> {
  const photos = await Promise.all(
    picks.map(({ image }) => (image ? loadPhoto(image, photoSize) : null)),
  );
  const colors = themeColors();
  const layout = cardsImageLayout(picks.length, columns, title);
  const { width, height, scale, cardWidth, cardHeight, cells } = layout;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  const font = (weight: number, size: number) => `${weight} ${size}px ${colors.font}`;

  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'middle';
  if (title) {
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.font = font(700, 60);
    ctx.fillText(fit(ctx, title, width - IMAGE_PAD * 2), width / 2, 80);
  }

  picks.forEach((pick, index) => {
    const cell = cells[index];
    if (!cell) return;
    const photo = photos[index];
    ctx.save();
    roundedRect(ctx, cell.x, cell.y, cardWidth, cardHeight, cardWidth * 0.045);
    ctx.clip();
    if (photo) ctx.drawImage(photo, cell.x, cell.y, cardWidth, cardHeight);
    else {
      ctx.fillStyle = colors.panel2;
      ctx.fillRect(cell.x, cell.y, cardWidth, cardHeight);
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'center';
      ctx.font = font(600, cardWidth * 0.1);
      const lines = wrap(ctx, pick.name, cardWidth * 0.86);
      lines.forEach((line, i) => {
        const y = cell.y + cardHeight / 2 + (i - (lines.length - 1) / 2) * cardWidth * 0.13;
        ctx.fillText(line, cell.x + cardWidth / 2, y);
      });
    }
    ctx.restore();
    if (showQuantities) drawQuantity(ctx, pick.quantity, cell.x, cell.y);
  });

  function drawQuantity(c: CanvasRenderingContext2D, quantity: number, x: number, y: number) {
    const size = Math.max(cardWidth * 0.24, 44);
    c.font = font(800, size * 0.6);
    const text = String(quantity);
    const badge = Math.max(size, c.measureText(text).width + size * 0.5);
    const left = x + (cardWidth - badge) / 2;
    const top = y + cardHeight - size * 1.15;
    // Siempre blanco sobre negro: tiene que leerse encima de cualquier carta.
    c.fillStyle = 'rgba(0, 0, 0, 0.85)';
    roundedRect(c, left, top, badge, size, size / 3);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = Math.max(size * 0.05, 2);
    c.stroke();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.fillText(text, left + badge / 2, top + size / 2 + size * 0.03);
  }

  ctx.fillStyle = colors.muted;
  ctx.textAlign = 'right';
  ctx.font = font(500, 28);
  ctx.fillText(brand, width - IMAGE_PAD, height - 40);

  const missing = picks.filter((_, index) => !photos[index]).map((pick) => pick.name);
  return { blob: await toPng(canvas), missing };
}

/** Parte un texto en líneas que quepan en el ancho dado. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(fit(ctx, word, width));
  }
  return lines;
}
