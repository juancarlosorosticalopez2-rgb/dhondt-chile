import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS } from './presets';
import { computeElection } from '../lib/dhondt';
import { REAL_RESULTS, realDatasetToScenario } from './realResults';
import { territoryById } from './territories';

const entries = Object.entries(REAL_RESULTS.territories);

describe('datos oficiales del TRICEL', () => {
  it('cubre los 44 territorios (28 distritos + 16 circunscripciones)', () => {
    expect(entries).toHaveLength(44);
  });

  it('suma 155 diputados y 50 senadores', () => {
    const totals = { diputados: 0, senadores: 0 };
    for (const [, datasets] of entries) {
      for (const dataset of datasets) {
        totals[dataset.election] += dataset.magnitude;
      }
    }
    expect(totals.diputados).toBe(155);
    expect(totals.senadores).toBe(50);
  });

  for (const [territoryId, datasets] of entries) {
    const territory = territoryById(territoryId);
    if (!territory) throw new Error(`Territorio desconocido: ${territoryId}`);
    for (const dataset of datasets) {
      it(`reproduce la nómina oficial de ${territoryId} (${dataset.year})`, () => {
        const scenario = realDatasetToScenario(dataset, territory);
        const result = computeElection(scenario, DEFAULT_OPTIONS);
        const official = dataset.pacts
          .flatMap((pact) => pact.parties.flatMap((party) => party.candidates.filter((candidate) => candidate.elected)))
          .map((candidate) => candidate.name)
          .sort((a, b) => a.localeCompare(b, 'es'));
        const computed = result.elected.map((candidate) => candidate.name).sort((a, b) => a.localeCompare(b, 'es'));
        expect(computed).toEqual(official);
      });
    }
  }
});
