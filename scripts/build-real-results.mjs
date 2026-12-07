/**
 * Genera src/data/real-results.json a partir de las planillas oficiales del
 * Tribunal Calificador de Elecciones (TRICEL).
 *
 * Fuente: https://tribunalcalificador.cl/resultados_de_elecciones/
 * - Diputados 2025: 28 archivos, uno por distrito.
 * - Senadores 2025: circunscripciones 1, 2, 4, 6, 9, 11 y 14.
 * - Senadores 2021: circunscripciones 3, 5, 7, 8, 10, 12, 13, 15 y 16.
 *
 * Uso: npm run data:build
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const cacheDir = path.join(root, '.cache', 'tricel');
const outputFile = path.join(root, 'src', 'data', 'real-results.json');
const sourcePage = 'https://tribunalcalificador.cl/resultados_de_elecciones/';

const DISTRICTS = Array.from({ length: 28 }, (_, index) => index + 1);
const SENATE_2025 = [1, 2, 4, 6, 9, 11, 14];
const SENATE_2021 = [3, 5, 7, 8, 10, 12, 13, 15, 16];

const downloads = [
  ...DISTRICTS.map((number) => ({
    territoryId: `dip-${number}`,
    year: 2025,
    url: `https://tribunalcalificador.cl/wp-content/uploads/2026/02/Distrito-${String(number).padStart(2, '0')}.xlsx`,
  })),
  ...SENATE_2025.map((number) => ({
    territoryId: `sen-${number}`,
    year: 2025,
    url: `https://tribunalcalificador.cl/wp-content/uploads/2026/02/${number}a-Circunscripcion-Senatorial.xlsx`,
  })),
  ...SENATE_2021.map((number) => ({
    territoryId: `sen-${number}`,
    year: 2021,
    url: `https://tribunalcalificador.cl/wp-content/uploads/2022/01/${number}a-Circunscripcion-Senatorial.xlsx`,
  })),
];

function normalize(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function normalizeKey(value) {
  return normalize(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

const MINOR_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'los',
  'y',
  'e',
  'por',
  'para',
  'en',
  'al',
  'a',
  'el',
]);

function titleCase(value) {
  return normalize(value)
    .toLocaleLowerCase('es-CL')
    .split(' ')
    .map((word, index) => {
      if (index > 0 && MINOR_WORDS.has(word)) return word;
      return word.replace(/(^|[-'’])(\p{L})/gu, (_match, separator, letter) => {
        return separator + letter.toLocaleUpperCase('es-CL');
      });
    })
    .join(' ');
}

function cleanPactName(value) {
  return normalize(value).replace(/^[A-Z]\.\s+/, '');
}

function cleanPartyName(value) {
  return normalize(value).replace(/^INDEP(?:ENDIENTE)?\.?\s+/i, '') || normalize(value);
}

const PARTY_ALIASES = {
  PPD: 'POR LA DEMOCRACIA',
  PS: 'SOCIALISTA',
  PC: 'COMUNISTA',
  PCCH: 'COMUNISTA',
  PDC: 'DEMOCRATA CRISTIANO',
  RN: 'RENOVACION NACIONAL',
  UDI: 'UNION DEMOCRATA INDEPENDIENTE',
  PR: 'RADICAL',
  FA: 'FRENTE AMPLIO',
  PL: 'LIBERAL',
  EVOPOLI: 'EVOLUCION POLITICA',
  PNL: 'NACIONAL LIBERTARIO',
  PSC: 'SOCIAL CRISTIANO',
  PRCH: 'REPUBLICANO',
  PDG: 'PARTIDO DE LA GENTE',
  FREVS: 'FEDERACION REGIONALISTA VERDE SOCIAL',
  AH: 'ACCION HUMANISTA',
  PH: 'HUMANISTA',
};

function mapPartyToCanonical(label, canonicalParties, pactName) {
  const clean = cleanPartyName(label);
  if (canonicalParties.length === 0) return clean;
  const key = normalizeKey(clean);
  const exact = canonicalParties.find((party) => normalizeKey(party.name) === key);
  if (exact) return exact.name;

  const alias = PARTY_ALIASES[key];
  if (alias) {
    const matches = canonicalParties.filter((party) => normalizeKey(party.name).includes(normalizeKey(alias)));
    if (matches.length === 1) return matches[0].name;
  }

  const contains = canonicalParties.filter((party) => {
    const canonical = normalizeKey(party.name);
    return canonical.includes(key) || key.includes(canonical);
  });
  if (contains.length === 1) return contains[0].name;

  console.warn(`  ⚠ Sin mapeo de partido "${label}" en "${pactName}" (candidatos: ${contains.length} coincidencias)`);
  return clean;
}

/** Tabla de partidos oficial por pacto, con los votos ya consolidados por el TRICEL. */
function parseOfficialParties(rows) {
  const byPact = new Map();
  let currentPact = null;
  let collecting = false;

  for (const row of rows) {
    const first = normalize(row[1]);
    const second = normalize(row[2]);
    const third = row[3];

    if (first && third === 'Candidatos electos') {
      currentPact = cleanPactName(first);
      byPact.set(normalizeKey(currentPact), []);
      collecting = false;
      continue;
    }
    if (currentPact && second === 'PARTIDOS') {
      collecting = true;
      continue;
    }
    if (collecting && currentPact && second && typeof third === 'number') {
      byPact.get(normalizeKey(currentPact)).push({ name: second, votes: third });
      continue;
    }
    if (collecting && /^Cuociente electoral/i.test(normalize(third))) {
      collecting = false;
      currentPact = null;
    }
  }
  return byPact;
}

function rowsOf(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Falta la hoja ${sheetName}`);
  return XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false, defval: null });
}

function parseMagnitude(determinacionRows) {
  for (const row of determinacionRows) {
    const labelIndex = row.findIndex(
      (cell) => typeof cell === 'string' && /candidatos? a elegir/i.test(cell),
    );
    if (labelIndex === -1) continue;
    const value = row.slice(labelIndex + 1).find((cell) => typeof cell === 'number');
    if (typeof value === 'number') return value;
  }
  throw new Error('No se encontró la magnitud en DETERMINACION');
}

function parseElected(electosRows) {
  const elected = new Set();
  for (const row of electosRows) {
    const name = normalize(row[2]);
    const votes = row[3];
    if (!name || typeof votes !== 'number') continue;
    if (/CANDIDATOS ELECTOS|ELECCI[OÓ]N|DISTRITO|CIRCUNSCRIPCI[OÓ]N/i.test(name)) continue;
    elected.add(normalizeKey(name));
  }
  return elected;
}

function parseCandidates(rows, electedSet, officialPartiesByPact) {
  const totals = { nullVotes: 0, blankVotes: 0, validVotes: 0, totalVotes: 0, registered: 0 };
  const pacts = [];
  let buffer = [];

  for (const row of rows) {
    const first = normalize(row[1]);
    const second = normalize(row[2]);
    const third = row[3];
    if (!first) continue;
    const upper = first.toLocaleUpperCase('es-CL');

    if (/^TOTAL VOTOS NULOS/.test(upper)) {
      totals.nullVotes = Number(third) || 0;
      continue;
    }
    if (/^TOTAL VOTOS BLANCOS/.test(upper)) {
      totals.blankVotes = Number(third) || 0;
      continue;
    }
    if (/^VOTACI[OÓ]N V[AÁ]LIDAMENTE EMITIDA/.test(upper)) {
      totals.validVotes = Number(third) || 0;
      continue;
    }
    if (/^TOTAL VOTACI[OÓ]N/.test(upper)) {
      totals.totalVotes = Number(third) || 0;
      continue;
    }
    if (upper === 'INSCRITOS') {
      totals.registered = Number(third) || 0;
      continue;
    }
    if (/^TOTAL\s+/.test(upper)) {
      if (buffer.length > 0 && typeof third === 'number') {
        pacts.push({
          name: cleanPactName(first.replace(/^TOTAL\s+/i, '')),
          votes: third,
          candidates: buffer,
        });
        buffer = [];
      }
      continue;
    }
    if (second && typeof third === 'number') {
      buffer.push({ name: first, party: second, votes: third });
    }
  }

  if (buffer.length > 0) {
    throw new Error(`Quedaron ${buffer.length} candidaturas sin cierre de pacto`);
  }

  const parsedPacts = pacts.map((pact) => {
    const canonical = officialPartiesByPact.get(normalizeKey(pact.name)) ?? [];
    const canonicalTotal = canonical.reduce((sum, party) => sum + party.votes, 0);
    const partiesMap = new Map();
    for (const candidate of pact.candidates) {
      const partyName = mapPartyToCanonical(candidate.party, canonical, pact.name);
      if (!partiesMap.has(partyName)) {
        partiesMap.set(partyName, { name: partyName, votes: 0, candidates: [] });
      }
      const party = partiesMap.get(partyName);
      const elected = electedSet.has(normalizeKey(candidate.name));
      party.votes += candidate.votes;
      party.candidates.push({ name: candidate.name, votes: candidate.votes, elected });
    }
    for (const party of partiesMap.values()) {
      const official = canonical.find((item) => normalizeKey(item.name) === normalizeKey(party.name));
      if (official && canonicalTotal > 0 && canonicalTotal === pact.votes) party.votes = official.votes;
    }

    for (const official of canonical) {
      if (
        official.votes > 0 &&
        ![...partiesMap.values()].some((party) => normalizeKey(party.name) === normalizeKey(official.name))
      ) {
        console.warn(`  ⚠ Partido oficial sin candidaturas mapeadas: "${official.name}" en "${pact.name}" (${official.votes} votos)`);
      }
    }
    const parties = [...partiesMap.values()]
      .map((party) => ({
        ...party,
        candidates: party.candidates.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, 'es')),
      }))
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, 'es'));
    const seats = parties.reduce(
      (sum, party) => sum + party.candidates.filter((candidate) => candidate.elected).length,
      0,
    );
    return { name: pact.name, votes: pact.votes, seats, parties };
  });

  const rawCandidateVotes = pacts.reduce(
    (sum, pact) => sum + pact.candidates.reduce((acc, candidate) => acc + candidate.votes, 0),
    0,
  );
  if (rawCandidateVotes !== totals.validVotes) {
    throw new Error(`Votos de candidaturas (${rawCandidateVotes}) ≠ válidos informados (${totals.validVotes})`);
  }
  const mappedVotes = parsedPacts.reduce(
    (sum, pact) => sum + pact.parties.reduce((acc, party) => acc + party.votes, 0),
    0,
  );
  if (mappedVotes !== totals.validVotes) {
    console.warn(`  ⚠ Pactos mapeados (${mappedVotes}) ≠ válidos informados (${totals.validVotes})`);
  }
  if (totals.validVotes + totals.nullVotes + totals.blankVotes !== totals.totalVotes) {
    throw new Error('Válidos + nulos + blancos no cuadra con el total informado');
  }

  return {
    pacts: parsedPacts.map((pact) => ({
      ...pact,
      name: titleCase(pact.name),
      parties: pact.parties.map((party) => ({
        ...party,
        name: titleCase(party.name),
        candidates: party.candidates.map((candidate) => ({
          ...candidate,
          name: titleCase(candidate.name),
        })),
      })),
    })),
    totals,
  };
}

async function download(url, destination) {
  if (fs.existsSync(destination) && fs.statSync(destination).size > 10_000) return;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(destination, buffer);
      return;
    } catch (error) {
      if (attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

fs.mkdirSync(cacheDir, { recursive: true });
const territories = {};

for (const item of downloads) {
  const file = path.join(cacheDir, `${item.territoryId}-${item.year}.xlsx`);
  process.stdout.write(`Descargando ${item.territoryId} ${item.year}… `);
  await download(item.url, file);
  process.stdout.write('ok\n');

  const workbook = XLSX.readFile(file);
  const determinacionRows = rowsOf(workbook, 'DETERMINACION');
  const magnitude = parseMagnitude(determinacionRows);
  const elected = parseElected(rowsOf(workbook, 'ELECTOS'));
  const officialParties = parseOfficialParties(determinacionRows);
  const parsed = parseCandidates(rowsOf(workbook, 'CANDIDATOS'), elected, officialParties);
  const chamber = item.territoryId.startsWith('dip-') ? 'diputados' : 'senadores';
  const dataset = {
    election: chamber,
    year: item.year,
    label: `${chamber === 'diputados' ? 'Diputados' : 'Senadores'} ${item.year}`,
    magnitude,
    registered: parsed.totals.registered,
    validVotes: parsed.totals.validVotes,
    nullVotes: parsed.totals.nullVotes,
    blankVotes: parsed.totals.blankVotes,
    totalVotes: parsed.totals.totalVotes,
    source: `TRICEL · Resultados oficiales ${chamber === 'diputados' ? 'Diputados' : 'Senadores'} ${item.year}`,
    sourceUrl: sourcePage,
    pacts: parsed.pacts,
  };
  const seats = dataset.pacts.reduce((sum, pact) => sum + pact.seats, 0);
  if (seats !== magnitude) {
    console.warn(`  ⚠ ${item.territoryId} ${item.year}: ${seats} electos oficiales vs M=${magnitude}`);
  }
  territories[item.territoryId] ??= [];
  territories[item.territoryId].push(dataset);
}

for (const list of Object.values(territories)) {
  list.sort((a, b) => b.year - a.year);
}

const output = {
  generatedAt: new Date().toISOString(),
  sources: [
    {
      label: 'TRICEL · Resultados oficiales de elecciones',
      url: sourcePage,
      note: 'Planillas oficiales por distrito y circunscripción. Datos agregados a nivel de candidatura.',
    },
  ],
  territories,
};

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, `${JSON.stringify(output, null, 2)}\n`);
const summary = Object.entries(territories)
  .map(([id, list]) => `${id}: ${list.map((item) => `${item.year}(M=${item.magnitude})`).join(', ')}`)
  .join('\n');
console.log(`\nGenerado ${outputFile}`);
console.log(summary);
