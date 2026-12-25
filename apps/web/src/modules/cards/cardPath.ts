export function cardPath(id: string): string {
  return `/cartas/${encodeURIComponent(id)}`;
}
