import type { Candidate, Gender, Pact, Party, Scenario, ScenarioExport, SimOptions, ThresholdMode } from '../types';
import { DEFAULT_OPTIONS, PACT_COLORS, uid } from '../data/presets';
import { territoryById } from '../data/territories';
import { clamp } from './format';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const asNumber = (value: unknown, fallback = 0): number => {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const asGender = (value: unknown): Gender => (value === 'F' || value === 'M' || value === 'X' ? value : 'X');

const asColor = (value: unknown, index: number): string => {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) return value.trim();
  return PACT_COLORS[index % PACT_COLORS.length];
};

export function normalizeOptions(input: unknown): SimOptions {
  if (!isRecord(input)) return { ...DEFAULT_OPTIONS };
  const mode = input.thresholdMode;
  const thresholdMode: ThresholdMode =
    mode === 'five' || mode === 'five-or-bench' || mode === 'none' ? mode : 'none';
  return {
    thresholdMode,
    thresholdPct: clamp(asNumber(input.thresholdPct, 5), 0, 100),
    parity: Boolean(input.parity),
    benchSeats: clamp(Math.round(asNumber(input.benchSeats, 8)), 1, 20),
  };
}

/** Valida y normaliza un escenario importado. Genera ids nuevos y únicos. */
export function normalizeScenario(input: unknown): Scenario {
  const raw = isRecord(input) && isRecord(input.scenario) ? input.scenario : input;
  if (!isRecord(raw)) throw new Error('El JSON no contiene un escenario válido.');
  const rawPacts = Array.isArray(raw.pacts) ? raw.pacts : null;
  if (!rawPacts || rawPacts.length === 0) throw new Error('El escenario debe incluir al menos un pacto.');

  const pacts: Pact[] = rawPacts.map((rawPact, pactIndex) => {
    const pact = isRecord(rawPact) ? rawPact : {};
    const rawParties = Array.isArray(pact.parties) ? pact.parties : [];
    const parties: Party[] = rawParties.map((rawParty) => {
      const party = isRecord(rawParty) ? rawParty : {};
      const rawCandidates = Array.isArray(party.candidates) ? party.candidates : [];
      const candidates: Candidate[] = rawCandidates.map((rawCandidate) => {
        const candidate = isRecord(rawCandidate) ? rawCandidate : {};
        return {
          id: uid('cand'),
          name: asString(candidate.name, 'Candidato/a'),
          gender: asGender(candidate.gender),
          votes: Math.max(0, Math.round(asNumber(candidate.votes))),
        };
      });
      return {
        id: uid('party'),
        name: asString(party.name, 'Partido'),
        candidates:
          candidates.length > 0
            ? candidates
            : [{ id: uid('cand'), name: 'Candidato/a', gender: 'X' as Gender, votes: 0 }],
      };
    });
    return {
      id: uid('pact'),
      name: asString(pact.name, `Pacto ${pactIndex + 1}`),
      color: asColor(pact.color, pactIndex),
      parties:
        parties.length > 0
          ? parties
          : [
              {
                id: uid('party'),
                name: 'Partido independiente',
                candidates: [{ id: uid('cand'), name: 'Candidato/a', gender: 'X' as Gender, votes: 0 }],
              },
            ],
    };
  });

  return {
    name: asString(raw.name, 'Escenario importado'),
    M: clamp(Math.round(asNumber(raw.M, 5)), 2, 10),
    nullVotes: Math.max(0, Math.round(asNumber(raw.nullVotes))),
    blankVotes: Math.max(0, Math.round(asNumber(raw.blankVotes))),
    pacts,
    territoryId:
      typeof raw.territoryId === 'string' && territoryById(raw.territoryId) ? raw.territoryId : undefined,
    sourceLabel: typeof raw.sourceLabel === 'string' ? raw.sourceLabel.slice(0, 160) : undefined,
  };
}

export function parseScenarioJson(text: string): { scenario: Scenario; options: SimOptions } {
  const parsed: unknown = JSON.parse(text);
  return {
    scenario: normalizeScenario(parsed),
    options: normalizeOptions(isRecord(parsed) ? parsed.options : undefined),
  };
}

export function buildScenarioExport(scenario: Scenario, options: SimOptions): ScenarioExport {
  return {
    format: 'dhondt-chile',
    version: 1,
    exportedAt: new Date().toISOString(),
    scenario,
    options,
  };
}

export function serializeScenario(scenario: Scenario, options: SimOptions): string {
  return JSON.stringify(buildScenarioExport(scenario, options), null, 2);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function downloadJson(text: string, filename: string): void {
  downloadText(text, filename, 'application/json;charset=utf-8');
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

const STORAGE_KEY = 'dhondt-chile:scenario:v1';

export function loadPersisted(): { scenario: Scenario; options: SimOptions } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return {
      scenario: normalizeScenario(parsed),
      options: normalizeOptions(isRecord(parsed) ? parsed.options : undefined),
    };
  } catch {
    return null;
  }
}

export function persist(scenario: Scenario, options: SimOptions): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ scenario, options }));
  } catch {
    // Almacenamiento no disponible: la app sigue funcionando en memoria.
  }
}

export function safeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'escenario';
}
