// Lo que comparten las imágenes que hace la app: se dibujan en un <canvas>, en el navegador y sin
// librerías, y se descargan o se comparten.

/** Los colores del tema elegido, leídos de las variables CSS. */
export function themeColors() {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    bg: read('--bg', '#12141a'),
    panel: read('--panel', '#1b1e27'),
    panel2: read('--panel-2', '#232733'),
    border: read('--border', '#2e3342'),
    text: read('--text', '#e8eaf0'),
    muted: read('--muted', '#9aa1b2'),
    accent: read('--accent-ink', '#f2c14e'),
    win: read('--win', '#3fb950'),
    loss: read('--loss', '#f85149'),
    tie: read('--tie', '#a3a3a3'),
    font: getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif',
  };
}

/** Carga una imagen; null si falla o tarda demasiado. */
export function loadImage(
  src: string,
  crossOrigin: boolean,
  timeout = 4000,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), timeout);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = src;
  });
}

/** Recorta un texto con «…» para que quepa en el ancho dado. */
export function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png');
  });
}

/**
 * Comparte la imagen con la Web Share API si el navegador puede compartir archivos; si no, la
 * descarga. Devuelve qué se hizo (o 'cancelled' si se cerró el menú de compartir).
 */
export async function shareOrDownload(
  blob: Blob,
  fileName: string,
  title: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], fileName, { type: 'image/png' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Si compartir falla por otro motivo, se descarga.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

/** Un nombre de archivo sin caracteres raros: «resumen-liga-local.png». */
export function imageFileName(name: string, fallback: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || fallback}.png`;
}
