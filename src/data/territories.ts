export type Chamber = 'diputados' | 'senadores';

export interface Territory {
  id: string;
  chamber: Chamber;
  number: number;
  region: string;
  magnitude: number;
  /** Escaños vigentes antes de la Resolución SERVEL O-129/2026 (aplica desde 2029). */
  previousMagnitude?: number;
}

/**
 * Magnitudes de diputados según Resolución O-129 del SERVEL (abril 2026),
 * publicada en el Diario Oficial y aplicable desde las elecciones de 2029.
 * Total: 155 escaños en 28 distritos.
 */
export const DISTRITOS: Territory[] = [
  { id: 'dip-1', chamber: 'diputados', number: 1, region: 'Arica y Parinacota', magnitude: 3 },
  { id: 'dip-2', chamber: 'diputados', number: 2, region: 'Tarapacá', magnitude: 3 },
  { id: 'dip-3', chamber: 'diputados', number: 3, region: 'Antofagasta', magnitude: 6, previousMagnitude: 5 },
  { id: 'dip-4', chamber: 'diputados', number: 4, region: 'Atacama', magnitude: 3, previousMagnitude: 5 },
  { id: 'dip-5', chamber: 'diputados', number: 5, region: 'Coquimbo', magnitude: 8, previousMagnitude: 7 },
  { id: 'dip-6', chamber: 'diputados', number: 6, region: 'Valparaíso', magnitude: 8 },
  { id: 'dip-7', chamber: 'diputados', number: 7, region: 'Valparaíso', magnitude: 8 },
  { id: 'dip-8', chamber: 'diputados', number: 8, region: 'Metropolitana', magnitude: 8 },
  { id: 'dip-9', chamber: 'diputados', number: 9, region: 'Metropolitana', magnitude: 8, previousMagnitude: 7 },
  { id: 'dip-10', chamber: 'diputados', number: 10, region: 'Metropolitana', magnitude: 8 },
  { id: 'dip-11', chamber: 'diputados', number: 11, region: 'Metropolitana', magnitude: 8, previousMagnitude: 6 },
  { id: 'dip-12', chamber: 'diputados', number: 12, region: 'Metropolitana', magnitude: 8, previousMagnitude: 7 },
  { id: 'dip-13', chamber: 'diputados', number: 13, region: 'Metropolitana', magnitude: 6, previousMagnitude: 5 },
  { id: 'dip-14', chamber: 'diputados', number: 14, region: 'Metropolitana', magnitude: 8, previousMagnitude: 6 },
  { id: 'dip-15', chamber: 'diputados', number: 15, region: "O'Higgins", magnitude: 5 },
  { id: 'dip-16', chamber: 'diputados', number: 16, region: "O'Higgins", magnitude: 3, previousMagnitude: 4 },
  { id: 'dip-17', chamber: 'diputados', number: 17, region: 'Maule', magnitude: 7 },
  { id: 'dip-18', chamber: 'diputados', number: 18, region: 'Maule', magnitude: 3, previousMagnitude: 4 },
  { id: 'dip-19', chamber: 'diputados', number: 19, region: 'Ñuble', magnitude: 4, previousMagnitude: 5 },
  { id: 'dip-20', chamber: 'diputados', number: 20, region: 'Biobío', magnitude: 8 },
  { id: 'dip-21', chamber: 'diputados', number: 21, region: 'Biobío', magnitude: 6, previousMagnitude: 5 },
  { id: 'dip-22', chamber: 'diputados', number: 22, region: 'La Araucanía', magnitude: 3, previousMagnitude: 4 },
  { id: 'dip-23', chamber: 'diputados', number: 23, region: 'La Araucanía', magnitude: 6, previousMagnitude: 7 },
  { id: 'dip-24', chamber: 'diputados', number: 24, region: 'Los Ríos', magnitude: 3, previousMagnitude: 5 },
  { id: 'dip-25', chamber: 'diputados', number: 25, region: 'Los Lagos', magnitude: 3, previousMagnitude: 4 },
  { id: 'dip-26', chamber: 'diputados', number: 26, region: 'Los Lagos', magnitude: 5 },
  { id: 'dip-27', chamber: 'diputados', number: 27, region: 'Aysén', magnitude: 3 },
  { id: 'dip-28', chamber: 'diputados', number: 28, region: 'Magallanes', magnitude: 3 },
];

/**
 * Circunscripciones senatoriales de la Ley 18.700 (art. 190).
 * Total: 50 escaños en 16 circunscripciones, una por región.
 */
export const CIRCUNSCRIPCIONES: Territory[] = [
  { id: 'sen-1', chamber: 'senadores', number: 1, region: 'Arica y Parinacota', magnitude: 2 },
  { id: 'sen-2', chamber: 'senadores', number: 2, region: 'Tarapacá', magnitude: 2 },
  { id: 'sen-3', chamber: 'senadores', number: 3, region: 'Antofagasta', magnitude: 3 },
  { id: 'sen-4', chamber: 'senadores', number: 4, region: 'Atacama', magnitude: 2 },
  { id: 'sen-5', chamber: 'senadores', number: 5, region: 'Coquimbo', magnitude: 3 },
  { id: 'sen-6', chamber: 'senadores', number: 6, region: 'Valparaíso', magnitude: 5 },
  { id: 'sen-7', chamber: 'senadores', number: 7, region: 'Metropolitana', magnitude: 5 },
  { id: 'sen-8', chamber: 'senadores', number: 8, region: "O'Higgins", magnitude: 3 },
  { id: 'sen-9', chamber: 'senadores', number: 9, region: 'Maule', magnitude: 5 },
  { id: 'sen-10', chamber: 'senadores', number: 10, region: 'Biobío', magnitude: 3 },
  { id: 'sen-11', chamber: 'senadores', number: 11, region: 'La Araucanía', magnitude: 5 },
  { id: 'sen-12', chamber: 'senadores', number: 12, region: 'Los Ríos', magnitude: 3 },
  { id: 'sen-13', chamber: 'senadores', number: 13, region: 'Los Lagos', magnitude: 3 },
  { id: 'sen-14', chamber: 'senadores', number: 14, region: 'Aysén', magnitude: 2 },
  { id: 'sen-15', chamber: 'senadores', number: 15, region: 'Magallanes', magnitude: 2 },
  { id: 'sen-16', chamber: 'senadores', number: 16, region: 'Ñuble', magnitude: 2 },
];

export const ALL_TERRITORIES: Territory[] = [...DISTRITOS, ...CIRCUNSCRIPCIONES];

export function territoryById(id: string): Territory | undefined {
  return ALL_TERRITORIES.find((territory) => territory.id === id);
}

export function territoryShortName(territory: Territory): string {
  return `${territory.chamber === 'diputados' ? 'Distrito' : 'Circunscripción'} ${territory.number}`;
}

export function territoryTitle(territory: Territory): string {
  return `${territoryShortName(territory)} · ${territory.region}`;
}

export function territoryOptionLabel(territory: Territory): string {
  const delta =
    territory.previousMagnitude !== undefined && territory.previousMagnitude !== territory.magnitude
      ? ` · antes ${territory.previousMagnitude}`
      : '';
  return `${territoryShortName(territory)} · ${territory.region} · M=${territory.magnitude}${delta}`;
}

export const DIPUTADOS_TOTAL = DISTRITOS.reduce((sum, territory) => sum + territory.magnitude, 0);
export const SENADORES_TOTAL = CIRCUNSCRIPCIONES.reduce((sum, territory) => sum + territory.magnitude, 0);
