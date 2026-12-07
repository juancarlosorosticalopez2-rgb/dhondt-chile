import type { Gender, Scenario } from '../types';
import { PACT_COLORS, uid } from '../data/presets';
import { clamp } from './format';

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',' || char === ';') {
      row.push(field.trim());
      field = '';
    } else if (char === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

function normalizeGender(value: string): Gender {
  const clean = value.trim().toLowerCase();
  if (['f', 'femenino', 'mujer', 'female'].includes(clean)) return 'F';
  if (['m', 'masculino', 'hombre', 'male'].includes(clean)) return 'M';
  return 'X';
}

const HEADER_ALIASES: Record<string, string[]> = {
  pacto: ['pacto', 'lista', 'coalicion', 'coalición'],
  partido: ['partido', 'subpacto'],
  candidato: ['candidato', 'candidata', 'nombre'],
  genero: ['genero', 'género', 'sexo'],
  votos: ['votos', 'votación', 'votacion'],
  color: ['color', 'hex'],
};

function headerIndex(header: string[], field: string): number {
  const aliases = HEADER_ALIASES[field] ?? [field];
  return header.findIndex((cell) => aliases.includes(cell.trim().toLowerCase()));
}

/**
 * Formato: pacto,partido,candidato,genero,votos[,color]
 * La primera fila puede ser encabezado. Acepta coma o punto y coma.
 */
export function csvToScenario(
  text: string,
  base: Pick<Scenario, 'M' | 'nullVotes' | 'blankVotes'>,
  name = 'Escenario importado desde CSV',
): Scenario {
  const rows = parseCsvRows(text);
  if (rows.length === 0) throw new Error('El CSV está vacío.');

  const first = rows[0].map((cell) => cell.toLowerCase());
  const hasHeader = first.some((cell) => ['pacto', 'lista', 'partido', 'candidato', 'votos'].includes(cell));
  const data = hasHeader ? rows.slice(1) : rows;
  const indexes = hasHeader
    ? {
        pacto: headerIndex(rows[0], 'pacto'),
        partido: headerIndex(rows[0], 'partido'),
        candidato: headerIndex(rows[0], 'candidato'),
        genero: headerIndex(rows[0], 'genero'),
        votos: headerIndex(rows[0], 'votos'),
        color: headerIndex(rows[0], 'color'),
      }
    : { pacto: 0, partido: 1, candidato: 2, genero: 3, votos: 4, color: 5 };

  if (indexes.pacto < 0 || indexes.partido < 0 || indexes.candidato < 0 || indexes.votos < 0) {
    throw new Error('Faltan columnas obligatorias: pacto, partido, candidato y votos.');
  }

  const pacts: Scenario['pacts'] = [];
  const pactMap = new Map<string, Scenario['pacts'][number]>();
  const partyMap = new Map<string, Scenario['pacts'][number]['parties'][number]>();

  data.forEach((row, rowIndex) => {
    const pactName = (row[indexes.pacto] ?? '').trim();
    const partyName = (row[indexes.partido] ?? '').trim();
    const candidateName = (row[indexes.candidato] ?? '').trim();
    const votesRaw = (row[indexes.votos] ?? '').replace(/\./g, '').replace(',', '.');
    const votes = Number(votesRaw);
    if (!pactName || !partyName || !candidateName) return;
    if (!Number.isFinite(votes) || votes < 0) {
      throw new Error(`Voto inválido en la fila ${rowIndex + (hasHeader ? 2 : 1)}: "${row[indexes.votos]}"`);
    }
    let pact = pactMap.get(pactName);
    if (!pact) {
      const rawColor = indexes.color >= 0 ? (row[indexes.color] ?? '').trim() : '';
      const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : PACT_COLORS[pacts.length % PACT_COLORS.length];
      pact = {
        id: uid('pact'),
        name: pactName,
        color,
        parties: [],
      };
      pactMap.set(pactName, pact);
      pacts.push(pact);
    }
    const partyKey = `${pactName}::${partyName}`;
    let party = partyMap.get(partyKey);
    if (!party) {
      party = { id: uid('party'), name: partyName, candidates: [] };
      partyMap.set(partyKey, party);
      pact.parties.push(party);
    }
    party.candidates.push({
      id: uid('cand'),
      name: candidateName,
      gender: normalizeGender((row[indexes.genero] ?? '') || ''),
      votes: Math.round(votes),
    });
  });

  if (pacts.length === 0) throw new Error('No se encontraron filas de candidaturas válidas en el CSV.');
  return {
    name,
    M: clamp(Math.round(base.M) || 5, 2, 10),
    nullVotes: Math.max(0, base.nullVotes || 0),
    blankVotes: Math.max(0, base.blankVotes || 0),
    pacts,
  };
}

export function scenarioToCsv(scenario: Scenario): string {
  const lines = ['pacto,partido,candidato,genero,votos,color'];
  scenario.pacts.forEach((pact) => {
    pact.parties.forEach((party) => {
      party.candidates.forEach((candidate) => {
        const cells = [pact.name, party.name, candidate.name, candidate.gender, String(candidate.votes), pact.color];
        lines.push(cells.map((cell) => (/[",;\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(','));
      });
    });
  });
  return lines.join('\n');
}

export const CSV_TEMPLATE = `pacto,partido,candidato,genero,votos,color
Pacto Ejemplo,Partido A,Ana Pérez,F,42000,#2563EB
Pacto Ejemplo,Partido A,Luis Soto,M,31000,#2563EB
Pacto Ejemplo,Partido B,Carla Muñoz,F,28000,#1E293B
Otro Pacto,Partido C,Diego Rojas,M,35000,#059669`;
