// Los wants: las cartas que busca cada persona.

export interface Want {
  /** El de la carta en el catálogo, como "sv06-130": cada carta sale una sola vez en la lista. */
  id: string;
  quantity: number;
  /** Lo que haga falta saber: idioma, estado… Se ve en el perfil si se comparten los wants. */
  notes: string;
  addedAt: string;
}

export const WANT_NOTES_MAX = 200;
