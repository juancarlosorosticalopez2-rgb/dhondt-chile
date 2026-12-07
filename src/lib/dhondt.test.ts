import { describe, expect, it } from 'vitest';
import type { Candidate, Gender, Pact, Party, Scenario } from '../types';
import { DEFAULT_OPTIONS } from '../data/presets';
import { computeElection, computeMarginal, dhondtSeats } from './dhondt';
import { csvToScenario } from './csv';
import { parseScenarioJson, serializeScenario } from './scenario';

function candidate(name: string, votes: number, gender: Gender = 'F'): Candidate {
  return { id: `c-${name}`, name, votes, gender };
}

function party(name: string, candidates: Candidate[]): Party {
  return { id: `pt-${name}`, name, candidates };
}

function pact(name: string, parties: Party[]): Pact {
  return { id: `p-${name}`, name, color: '#2563EB', parties };
}

function scenario(M: number, pacts: Pact[]): Scenario {
  return { name: 'Test', M, nullVotes: 0, blankVotes: 0, pacts };
}

describe('dhondtSeats', () => {
  it('reparte escaños por división sucesiva', () => {
    expect(dhondtSeats([100, 80, 60], 3)).toEqual([1, 1, 1]);
  });

  it('reproduce el ejemplo clásico de la referencia', () => {
    expect(dhondtSeats([120000, 82000, 45000], 5)).toEqual([2, 2, 1]);
  });

  it('concentra escaños cuando una lista domina', () => {
    expect(dhondtSeats([500000, 10000, 5000], 5)).toEqual([5, 0, 0]);
  });

  it('no reparte si no hay escaños', () => {
    expect(dhondtSeats([100, 50], 0)).toEqual([0, 0]);
  });
});

describe('computeElection', () => {
  it('calcula la Cifra Repartidora como el M-ésimo cociente', () => {
    const result = computeElection(
      scenario(5, [
        pact('A', [party('P1', [candidate('Ana', 70000), candidate('Bea', 50000)])]),
        pact('B', [party('P2', [candidate('Luis', 82000), candidate('Extra', 0)])]),
        pact('C', [party('P3', [candidate('Eva', 45000)])]),
      ]),
      DEFAULT_OPTIONS,
    );
    expect(result.pacts.map((item) => item.seats)).toEqual([2, 2, 1]);
    expect(result.cifra).toBe(41000);
    expect(result.elected).toHaveLength(5);
    expect(result.totalValid).toBe(247000);
  });

  it('excluye votos nulos y blancos de la base de cálculo', () => {
    const result = computeElection(
      { ...scenario(2, [pact('A', [party('P1', [candidate('Ana', 1000)])])]), nullVotes: 500, blankVotes: 100 },
      DEFAULT_OPTIONS,
    );
    expect(result.totalValid).toBe(1000);
    expect(result.totalCast).toBe(1600);
  });

  it('aplica el umbral y marca el pacto excluido', () => {
    const result = computeElection(
      scenario(2, [
        pact('A', [party('P1', [candidate('Ana', 970)])]),
        pact('B', [party('P2', [candidate('Luis', 30)])]),
      ]),
      { ...DEFAULT_OPTIONS, thresholdMode: 'five' },
    );
    expect(result.pacts[1].excluded).toBe(true);
    expect(result.pacts[1].seats).toBe(0);
    expect(result.pacts[0].seats).toBe(2);
    expect(result.excludedCount).toBe(1);
  });

  it('encadena los tres niveles: pacto, partido y voto preferencial', () => {
    const result = computeElection(
      scenario(3, [
        pact('A', [
          party('P1', [candidate('A1', 60)]),
          party('P2', [candidate('B1', 60)]),
        ]),
        pact('B', [party('P3', [candidate('C1', 100)])]),
      ]),
      DEFAULT_OPTIONS,
    );
    const pactA = result.pacts[0];
    expect(pactA.seats).toBe(2);
    expect(pactA.parties.map((item) => item.seats)).toEqual([1, 1]);
    expect(result.elected.map((item) => item.name).sort()).toEqual(['A1', 'B1', 'C1']);
  });

  it('ordena la nómina final por voto preferencial y asigna ranking', () => {
    const result = computeElection(
      scenario(3, [
        pact('A', [
          party('P1', [candidate('Baja', 10), candidate('Alta', 80)]),
          party('P2', [candidate('Media', 45)]),
        ]),
      ]),
      DEFAULT_OPTIONS,
    );
    expect(result.elected.map((item) => item.name)).toEqual(['Alta', 'Media', 'Baja']);
    expect(result.elected.map((item) => item.rank)).toEqual([1, 2, 3]);
  });

  it('corrige la paridad post-elección dentro del pacto', () => {
    const result = computeElection(
      scenario(2, [
        pact('A', [
          party('P1', [
            candidate('Hombre 1', 100, 'M'),
            candidate('Hombre 2', 90, 'M'),
            candidate('Mujer 1', 80, 'F'),
            candidate('Mujer 2', 70, 'F'),
          ]),
        ]),
      ]),
      { ...DEFAULT_OPTIONS, parity: true },
    );
    expect(result.parityAdjustments).toHaveLength(1);
    expect(result.elected.filter((item) => item.gender === 'F')).toHaveLength(1);
    expect(result.elected.filter((item) => item.gender === 'M')).toHaveLength(1);
    expect(result.parityBalanced).toBe(true);
  });

  it('informa escaños sin llenar cuando faltan candidaturas', () => {
    const result = computeElection(
      scenario(3, [pact('A', [party('P1', [candidate('Única', 100)])])]),
      DEFAULT_OPTIONS,
    );
    expect(result.winners).toHaveLength(3);
    expect(result.unfilledSeats).toBe(2);
    expect(result.elected).toHaveLength(1);
  });

  it('maneja el caso en que ningún pacto supera el umbral', () => {
    const result = computeElection(
      scenario(2, [
        pact('A', [party('P1', [candidate('Ana', 50)])]),
        pact('B', [party('P2', [candidate('Luis', 50)])]),
      ]),
      { ...DEFAULT_OPTIONS, thresholdMode: 'five', thresholdPct: 99 },
    );
    expect(result.eligiblePacts).toBe(0);
    expect(result.winners).toHaveLength(0);
    expect(result.cifra).toBe(0);
    expect(result.elected).toHaveLength(0);
    expect(result.pacts.every((item) => item.excluded)).toBe(true);
  });
});

describe('computeMarginal', () => {
  it('encuentra el mínimo de votos que cambia la repartición', () => {
    const data = scenario(2, [
      pact('A', [party('P1', [candidate('Ana', 600)])]),
      pact('B', [party('P2', [candidate('Luis', 410)])]),
    ]);
    const [insightA] = computeMarginal(data, DEFAULT_OPTIONS);
    expect(insightA.possible).toBe(true);
    expect(insightA.votesNeeded).toBeGreaterThan(0);
    expect(insightA.rivalNames).toEqual(['B']);

    const baseline = computeElection(data, DEFAULT_OPTIONS);
    const after = computeElection(
      {
        ...data,
        pacts: data.pacts.map((item) =>
          item.id === 'p-A'
            ? { ...item, parties: item.parties.map((pt) => ({ ...pt, candidates: pt.candidates.map((c) => ({ ...c, votes: c.votes + insightA.votesNeeded })) })) }
            : item,
        ),
      },
      DEFAULT_OPTIONS,
    );
    expect(baseline.pacts[0].seats).toBe(1);
    expect(after.pacts[0].seats).toBe(2);
    expect(after.pacts[1].seats).toBe(0);
  });

  it('no busca escaño adicional si el pacto ya concentra todos', () => {
    const data = scenario(2, [
      pact('A', [party('P1', [candidate('Ana', 1000)])]),
      pact('B', [party('P2', [candidate('Luis', 1)])]),
    ]);
    const [insightA] = computeMarginal(data, DEFAULT_OPTIONS);
    expect(insightA.possible).toBe(false);
    expect(insightA.votesNeeded).toBe(0);
  });
});

describe('csvToScenario', () => {
  it('parsea encabezados, comillas y agrupa pactos y partidos', () => {
    const csv = `pacto,partido,candidato,genero,votos,color
Pacto A,Partido 1,Ana,F,1200,#2563EB
Pacto A,Partido 1,Luis,M,800,#2563EB
Pacto B,Partido 2,"Pérez, Carla",F,500,#059669`;
    const result = csvToScenario(csv, { M: 3, nullVotes: 10, blankVotes: 5 });
    expect(result.pacts).toHaveLength(2);
    expect(result.pacts[0].parties).toHaveLength(1);
    expect(result.pacts[0].parties[0].candidates).toHaveLength(2);
    expect(result.pacts[1].parties[0].candidates[0].name).toBe('Pérez, Carla');
    expect(result.pacts[1].color).toBe('#059669');
    expect(result.M).toBe(3);
  });

  it('acepta punto y coma como separador', () => {
    const csv = `pacto;partido;candidato;genero;votos
Pacto A;Partido 1;Ana;F;1000`;
    const result = csvToScenario(csv, { M: 5, nullVotes: 0, blankVotes: 0 });
    expect(result.pacts[0].parties[0].candidates[0].votes).toBe(1000);
  });

  it('rechaza votos inválidos', () => {
    const csv = `pacto,partido,candidato,genero,votos
Pacto A,Partido 1,Ana,F,abc`;
    expect(() => csvToScenario(csv, { M: 5, nullVotes: 0, blankVotes: 0 })).toThrow(/Voto inválido/);
  });

  it('descarta colores que no sean hexadecimales', () => {
    const csv = `pacto,partido,candidato,genero,votos,color
Pacto A,Partido 1,Ana,F,1000,javascript:alert(1)`;
    const result = csvToScenario(csv, { M: 5, nullVotes: 0, blankVotes: 0 });
    expect(result.pacts[0].color).toMatch(/^#[0-9a-fA-F]{6}$/);
  });
});

describe('JSON de escenario', () => {
  it('exporta e importa el escenario completo', () => {
    const original = scenario(4, [
      pact('A', [party('P1', [candidate('Ana', 1200, 'F'), candidate('Luis', 800, 'M')])]),
      pact('B', [party('P2', [candidate('Eva', 500, 'F')])]),
    ]);
    original.name = 'Roundtrip';
    original.nullVotes = 70;
    const json = serializeScenario(original, DEFAULT_OPTIONS);
    const parsed = parseScenarioJson(json);
    expect(parsed.scenario.name).toBe('Roundtrip');
    expect(parsed.scenario.M).toBe(4);
    expect(parsed.scenario.nullVotes).toBe(70);
    expect(parsed.scenario.pacts).toHaveLength(2);
    expect(parsed.scenario.pacts[0].parties[0].candidates).toHaveLength(2);
    expect(parsed.options).toEqual(DEFAULT_OPTIONS);
  });

  it('rechaza un JSON sin pactos', () => {
    expect(() => parseScenarioJson(JSON.stringify({ name: 'Vacío', pacts: [] }))).toThrow();
  });
});
