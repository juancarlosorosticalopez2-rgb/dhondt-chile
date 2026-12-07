import type { Gender, Pact, Scenario, SimOptions } from '../types';

export const uid = (prefix = 'id'): string =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;

export const DEFAULT_OPTIONS: SimOptions = {
  thresholdMode: 'none',
  thresholdPct: 5,
  parity: false,
  benchSeats: 8,
};

export const PACT_COLORS = [
  '#2563EB',
  '#1E293B',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#DB2777',
];

export const PRESET_ORDER = ['d10', 'senado', 'd1'] as const;

export const PRESETS: Record<string, { label: string; short: string; scenario: Scenario }> = {
  d10: {
    label: 'Distrito 10 · Metropolitana (M = 8)',
    short: 'Distrito 10',
    scenario: {
      name: 'Distrito 10 · Metropolitana',
      M: 8,
      nullVotes: 18450,
      blankVotes: 0,
      territoryId: 'dip-10',
      pacts: [
        {
          id: 'p1',
          name: 'Pacto Unidad por Chile',
          color: '#2563EB',
          parties: [
            {
              id: 'pt1',
              name: 'Frente Amplio',
              candidates: [
                { id: 'c1', name: 'Camila Rojas', votes: 54200, gender: 'F' },
                { id: 'c2', name: 'Tomás Vidal', votes: 38900, gender: 'M' },
              ],
            },
            {
              id: 'pt2',
              name: 'Partido Socialista',
              candidates: [
                { id: 'c3', name: 'Daniela Soto', votes: 46100, gender: 'F' },
                { id: 'c4', name: 'Rodrigo Pérez', votes: 29400, gender: 'M' },
              ],
            },
          ],
        },
        {
          id: 'p2',
          name: 'Pacto Chile Futuro',
          color: '#1E293B',
          parties: [
            {
              id: 'pt3',
              name: 'Renovación Nacional',
              candidates: [
                { id: 'c5', name: 'Sebastián Mora', votes: 49800, gender: 'M' },
                { id: 'c6', name: 'Javiera Ruiz', votes: 31200, gender: 'F' },
              ],
            },
            {
              id: 'pt4',
              name: 'UDI',
              candidates: [
                { id: 'c7', name: 'Ignacio Silva', votes: 41500, gender: 'M' },
                { id: 'c8', name: 'Francisca Vera', votes: 22300, gender: 'F' },
              ],
            },
          ],
        },
        {
          id: 'p3',
          name: 'Pacto Nuevo Rumbo',
          color: '#059669',
          parties: [
            {
              id: 'pt5',
              name: 'Democracia Cristiana',
              candidates: [
                { id: 'c9', name: 'Matías Araya', votes: 36400, gender: 'M' },
                { id: 'c10', name: 'Paula Núñez', votes: 27900, gender: 'F' },
              ],
            },
          ],
        },
      ],
    },
  },
  senado: {
    label: 'Circunscripción 7 · Metropolitana (M = 5)',
    short: 'Senado RM',
    scenario: {
      name: 'Circunscripción 7 · Metropolitana',
      M: 5,
      nullVotes: 42100,
      blankVotes: 0,
      territoryId: 'sen-7',
      pacts: [
        {
          id: 'p1',
          name: 'Pacto Unidad por Chile',
          color: '#2563EB',
          parties: [
            {
              id: 'pt1',
              name: 'Frente Amplio',
              candidates: [
                { id: 'c1', name: 'Beatriz Lagos', votes: 245000, gender: 'F' },
                { id: 'c2', name: 'Carlos Meza', votes: 148000, gender: 'M' },
              ],
            },
            {
              id: 'pt2',
              name: 'Partido Comunista',
              candidates: [{ id: 'c3', name: 'Lorena Díaz', votes: 219000, gender: 'F' }],
            },
          ],
        },
        {
          id: 'p2',
          name: 'Pacto Chile Futuro',
          color: '#1E293B',
          parties: [
            {
              id: 'pt3',
              name: 'UDI',
              candidates: [
                { id: 'c4', name: 'Felipe Guzmán', votes: 298000, gender: 'M' },
                { id: 'c5', name: 'María José Toro', votes: 132000, gender: 'F' },
              ],
            },
            {
              id: 'pt4',
              name: 'Evópoli',
              candidates: [{ id: 'c6', name: 'Andrés Bravo', votes: 110000, gender: 'M' }],
            },
          ],
        },
        {
          id: 'p3',
          name: 'Pacto Nuevo Rumbo',
          color: '#059669',
          parties: [
            {
              id: 'pt5',
              name: 'Centro Unido',
              candidates: [{ id: 'c7', name: 'Valentina Cruz', votes: 165000, gender: 'F' }],
            },
          ],
        },
      ],
    },
  },
  d1: {
    label: 'Distrito 1 · Arica y Parinacota (M = 3)',
    short: 'Distrito 1',
    scenario: {
      name: 'Distrito 1 · Arica y Parinacota',
      M: 3,
      nullVotes: 4200,
      blankVotes: 0,
      territoryId: 'dip-1',
      pacts: [
        {
          id: 'p1',
          name: 'Pacto Unidad por Chile',
          color: '#2563EB',
          parties: [
            {
              id: 'pt1',
              name: 'Partido Liberal',
              candidates: [
                { id: 'c1', name: 'Vlado Castro', votes: 24200, gender: 'M' },
                { id: 'c2', name: 'Ana Flores', votes: 14200, gender: 'F' },
              ],
            },
          ],
        },
        {
          id: 'p2',
          name: 'Pacto Chile Futuro',
          color: '#1E293B',
          parties: [
            {
              id: 'pt2',
              name: 'UDI',
              candidates: [
                { id: 'c3', name: 'Enrique Tapia', votes: 19800, gender: 'M' },
                { id: 'c4', name: 'Sofía León', votes: 11400, gender: 'F' },
              ],
            },
          ],
        },
        {
          id: 'p3',
          name: 'Pacto Nuevo Rumbo',
          color: '#059669',
          parties: [
            {
              id: 'pt3',
              name: 'Independientes',
              candidates: [{ id: 'c5', name: 'Marcela Pino', votes: 14900, gender: 'F' }],
            },
          ],
        },
      ],
    },
  },
};

export function cloneScenario(scenario: Scenario): Scenario {
  return JSON.parse(JSON.stringify(scenario)) as Scenario;
}

export function createEmptyScenario(): Scenario {
  return {
    name: 'Nuevo escenario',
    M: 5,
    nullVotes: 0,
    blankVotes: 0,
    pacts: [
      {
        id: uid('pact'),
        name: 'Mi pacto',
        color: PACT_COLORS[0],
        parties: [
          {
            id: uid('party'),
            name: 'Mi partido',
            candidates: [
              { id: uid('cand'), name: 'Candidato/a 1', gender: 'F', votes: 30000 },
              { id: uid('cand'), name: 'Candidato/a 2', gender: 'M', votes: 20000 },
            ],
          },
        ],
      },
    ],
  };
}

export function createPact(index: number): Pact {
  return {
    id: uid('pact'),
    name: `Nuevo pacto ${index}`,
    color: PACT_COLORS[(index - 1) % PACT_COLORS.length],
    parties: [
      {
        id: uid('party'),
        name: 'Partido independiente',
        candidates: [
          { id: uid('cand'), name: `Candidato/a ${index}`, gender: 'F', votes: 25000 },
        ],
      },
    ],
  };
}

export const GENDER_LABEL: Record<Gender, string> = {
  F: 'Femenino',
  M: 'Masculino',
  X: 'No binario',
};
