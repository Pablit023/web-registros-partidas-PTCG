/** Guarda un archivo hecho en el navegador. */
export function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJson(data: unknown, fileName: string): void {
  download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), fileName);
}
