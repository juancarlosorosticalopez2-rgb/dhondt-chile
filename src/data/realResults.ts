import raw from './real-results.json';
import type { Scenario } from '../types';
import { PACT_COLORS, uid } from './presets';
import { territoryTitle, type Territory } from './territories';

export interface RealCandidate {
  name: string;
  votes: number;
  elected: boolean;
}

export interface RealParty {
  name: string;
  votes: number;
  candidates: RealCandidate[];
}

export interface RealPact {
  name: string;
  votes: number;
  seats: number;
  parties: RealParty[];
}

export interface RealDataset {
  election: 'diputados' | 'senadores';
  year: number;
  label: string;
  magnitude: number;
  registered: number;
  validVotes: number;
  nullVotes: number;
  blankVotes: number;
  totalVotes: number;
  source: string;
  sourceUrl: string;
  pacts: RealPact[];
}

interface RealResultsFile {
  generatedAt: string;
  sources: { label: string; url: string; note: string }[];
  territories: Record<string, RealDataset[]>;
}

export const REAL_RESULTS = raw as unknown as RealResultsFile;
export const REAL_RESULTS_GENERATED_AT = REAL_RESULTS.generatedAt;
export const REAL_RESULTS_SOURCES = REAL_RESULTS.sources;

export function getRealDatasets(territoryId?: string): RealDataset[] {
  if (!territoryId) return [];
  return REAL_RESULTS.territories[territoryId] ?? [];
}

export function getLatestRealDataset(territoryId?: string): RealDataset | undefined {
  return getRealDatasets(territoryId)[0];
}

/** Próxima elección en que se renueva ese territorio (diputados cada 4 años; senadores cada 8). */
export function nextElectionYear(dataset: RealDataset): number {
  return dataset.year + (dataset.election === 'diputados' ? 4 : 8);
}

export function officialElectedNames(dataset: RealDataset): string[] {
  return dataset.pacts
    .flatMap((pact) => pact.parties.flatMap((party) => party.candidates.filter((candidate) => candidate.elected)))
    .map((candidate) => candidate.name);
}

/**
 * Convierte un resultado oficial en un escenario editable del simulador.
 * Si se indica `magnitude`, permite proyectar el mismo resultado con otra M
 * (por ejemplo, la asignación de escaños de 2029).
 */
export function realDatasetToScenario(
  dataset: RealDataset,
  territory: Territory,
  options?: { magnitude?: number; projection?: boolean },
): Scenario {
  const projection = options?.projection ?? false;
  const magnitude = options?.magnitude ?? dataset.magnitude;
  const projectionYear = dataset.election === 'diputados' ? 2029 : nextElectionYear(dataset);
  const name = projection
    ? `${territoryTitle(territory)} · Proyección ${projectionYear} · base ${dataset.year}`
    : `${territoryTitle(territory)} · ${dataset.label}`;
  const sourceLabel = projection
    ? `Proyección mecánica ${projectionYear} · base oficial ${dataset.year} (M ${dataset.magnitude} → ${magnitude})`
    : `${dataset.source} · M=${dataset.magnitude}`;

  return {
    name,
    M: magnitude,
    nullVotes: dataset.nullVotes,
    blankVotes: dataset.blankVotes,
    territoryId: territory.id,
    sourceLabel,
    pacts: dataset.pacts.map((pact, pactIndex) => ({
      id: uid('pact'),
      name: pact.name,
      color: PACT_COLORS[pactIndex % PACT_COLORS.length],
      parties: pact.parties.map((party) => ({
        id: uid('party'),
        name: party.name,
        candidates: party.candidates.map((candidate) => ({
          id: uid('cand'),
          name: candidate.name,
          gender: 'X' as const,
          votes: candidate.votes,
        })),
      })),
    })),
  };
}

export const REAL_RESULTS_STATS = {
  territories: Object.keys(REAL_RESULTS.territories).length,
  datasets: Object.values(REAL_RESULTS.territories).reduce((sum, list) => sum + list.length, 0),
  candidates: Object.values(REAL_RESULTS.territories).reduce(
    (sum, list) =>
      sum +
      list.reduce(
        (acc, dataset) =>
          acc +
          dataset.pacts.reduce(
            (partySum, pact) =>
              partySum + pact.parties.reduce((candidateSum, party) => candidateSum + party.candidates.length, 0),
            0,
          ),
        0,
      ),
    0,
  ),
  years: [...new Set(Object.values(REAL_RESULTS.territories).flat().map((dataset) => dataset.year))].sort(),
} as const;
