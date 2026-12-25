// Cartas elegidas para hacer algo con ellas: una imagen o unos proxies.

export interface Pick {
  /** El id del catálogo o, si la carta no está en él, su expansión, número y nombre. */
  id: string;
  name: string;
  /** Expansión y número, para distinguir dos cartas con el mismo nombre. */
  detail: string;
  /** La dirección de la foto en TCGdex, sin el tamaño (ver cardImageUrl). */
  image?: string;
  quantity: number;
}

export const MAX_PICKS = 120;
export const MAX_COPIES = 60;

/** Suma cartas a las elegidas: las que ya están aumentan sus copias en su sitio. */
export function addPicks(picks: Pick[], added: Pick[]): Pick[] {
  const byId = new Map(picks.map((pick) => [pick.id, pick]));
  for (const pick of added) {
    const known = byId.get(pick.id);
    if (!known && byId.size >= MAX_PICKS) continue;
    const quantity = Math.min((known?.quantity ?? 0) + pick.quantity, MAX_COPIES);
    byId.set(pick.id, { ...(known ?? pick), quantity });
  }
  return [...byId.values()];
}

/** Cambia las copias de una carta. Con 0 se quita. */
export function setPickQuantity(picks: Pick[], id: string, quantity: number): Pick[] {
  return picks.flatMap((pick) => {
    if (pick.id !== id) return [pick];
    return quantity > 0 ? [{ ...pick, quantity: Math.min(quantity, MAX_COPIES) }] : [];
  });
}

/** Cambia una carta de sitio con la de antes (-1) o la de después (1). */
export function movePick(picks: Pick[], id: string, step: -1 | 1): Pick[] {
  const from = picks.findIndex((pick) => pick.id === id);
  const other = picks[from + step];
  const moved = picks[from];
  if (!moved || !other) return picks;
  return picks.map((pick) => (pick === moved ? other : pick === other ? moved : pick));
}

export const countCopies = (picks: Pick[]) => picks.reduce((sum, pick) => sum + pick.quantity, 0);

/** Las hojas de proxies: cada copia ocupa un hueco. */
export function pickSheets(picks: Pick[], perSheet: number): Pick[][] {
  const copies = picks.flatMap((pick) => Array.from({ length: pick.quantity }, () => pick));
  const sheets: Pick[][] = [];
  for (let i = 0; i < copies.length; i += perSheet) sheets.push(copies.slice(i, i + perSheet));
  return sheets;
}

/** Una carta mide 63 × 88 mm. */
export const CARD_RATIO = 88 / 63;

export const MIN_COLUMNS = 1;
export const MAX_COLUMNS = 10;

/** Columnas para que la imagen quede más alta que ancha y las cartas se lean en un móvil. */
export function suggestedColumns(cards: number): number {
  return Math.min(Math.max(Math.ceil(Math.sqrt(cards)), MIN_COLUMNS), 5);
}

/** Columnas para que la imagen quede apaisada, como para verla en un ordenador. */
export function wideColumns(cards: number): number {
  return Math.min(Math.max(Math.ceil(Math.sqrt(cards * 3)), MIN_COLUMNS), MAX_COLUMNS);
}

export interface ImageLayout {
  width: number;
  height: number;
  /** Cuánto se encoge todo para que quepa en lo que admiten los móviles. */
  scale: number;
  cardWidth: number;
  cardHeight: number;
  cells: { x: number; y: number }[];
}

export const IMAGE_WIDTH = 1600;
export const IMAGE_PAD = 48;
export const IMAGE_GAP = 16;
/** Safari no dibuja lienzos de más de 16 millones de píxeles. */
const MAX_PIXELS = 16_000_000;
const MAX_SIDE = 8_000;

/** Dónde va cada carta de una imagen. `header` y `footer` son lo que ocupan el título y el pie. */
export function imageLayout(
  cards: number,
  columns: number,
  { header, footer }: { header: number; footer: number },
): ImageLayout {
  const used = Math.max(Math.min(columns, cards), 1);
  const inner = IMAGE_WIDTH - IMAGE_PAD * 2;
  // Con pocas cartas no se hacen gigantes.
  const cardWidth = Math.min((inner - IMAGE_GAP * (used - 1)) / used, 480);
  const cardHeight = cardWidth * CARD_RATIO;
  const rowWidth = used * cardWidth + IMAGE_GAP * (used - 1);
  const width = Math.max(rowWidth + IMAGE_PAD * 2, 900);
  const rows = Math.max(Math.ceil(cards / used), 1);
  const height = header + rows * cardHeight + IMAGE_GAP * (rows - 1) + footer;
  const cells = Array.from({ length: cards }, (_, index) => {
    const row = Math.floor(index / used);
    // La última fila, si no está llena, va centrada.
    const inRow = Math.min(used, cards - row * used);
    const start = (width - (inRow * cardWidth + IMAGE_GAP * (inRow - 1))) / 2;
    return {
      x: start + (index % used) * (cardWidth + IMAGE_GAP),
      y: header + row * (cardHeight + IMAGE_GAP),
    };
  });
  const scale = Math.min(1, MAX_SIDE / height, Math.sqrt(MAX_PIXELS / (width * height)));
  return { width, height, scale, cardWidth, cardHeight, cells };
}
