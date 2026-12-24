// Lo que comparten la API y la web sobre las relaciones entre cuentas.

/** Qué es la otra persona para ti: nada, te ha mandado una solicitud, se la has mandado tú o amigos. */
export type Relation = 'none' | 'received' | 'sent' | 'friends';

export interface Person {
  username: string;
  relation: Relation;
}

export interface People {
  friends: string[];
  received: string[];
  sent: string[];
  blocked: string[];
  /** Si los demás te pueden encontrar y mandarte solicitudes. */
  searchable: boolean;
}

/** Con menos letras la búsqueda sería una lista de todo el mundo. */
export const SEARCH_MIN = 2;
export const SEARCH_RESULTS = 20;
