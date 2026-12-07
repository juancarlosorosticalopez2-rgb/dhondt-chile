import type {
  ElectionResult,
  ElectedCandidate,
  MarginalInsight,
  ParityAdjustment,
  PartyResult,
  PactResult,
  QuotientRow,
  QuotientWinner,
  Scenario,
  SimOptions,
} from '../types';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

interface Quotient {
  id: string;
  index: number;
  divisor: number;
  value: number;
}

/** D'Hondt puro sobre una lista de votos. Devuelve escaños por posición. */
export function dhondtSeats(votes: number[], seats: number): number[] {
  const result = votes.map(() => 0);
  if (seats <= 0 || votes.length === 0) return result;
  const quotients: Quotient[] = [];
  for (let divisor = 1; divisor <= seats; divisor += 1) {
    votes.forEach((value, index) => {
      quotients.push({ id: String(index), index, divisor, value: value / divisor });
    });
  }
  quotients.sort(
    (a, b) => b.value - a.value || a.index - b.index || a.divisor - b.divisor,
  );
  quotients.slice(0, seats).forEach((winner) => {
    result[winner.index] += 1;
  });
  return result;
}

function sortedQuotients(items: { id: string; index: number; votes: number }[], seats: number): Quotient[] {
  const quotients: Quotient[] = [];
  for (let divisor = 1; divisor <= seats; divisor += 1) {
    items.forEach((item) => {
      quotients.push({ id: item.id, index: item.index, divisor, value: item.votes / divisor });
    });
  }
  return quotients.sort(
    (a, b) => b.value - a.value || a.index - b.index || a.divisor - b.divisor,
  );
}

interface PactVotes {
  id: string;
  index: number;
  votes: number;
}

/**
 * Resuelve qué pactos participan de la repartición.
 * El umbral es una simulación didáctica del artículo 121: en la ley chilena
 * el 5% se mide a nivel nacional y la cláusula de bancada exige 8 escaños.
 */
function resolveEligibility(
  pacts: PactVotes[],
  totalValid: number,
  M: number,
  options: SimOptions,
): boolean[] {
  if (options.thresholdMode === 'none' || totalValid <= 0) {
    return pacts.map(() => true);
  }
  const threshold = options.thresholdPct / 100;
  const passesFive = pacts.map((pact) => pact.votes / totalValid >= threshold);
  if (options.thresholdMode === 'five') return passesFive;

  // Cláusula de bancada: se exime del 5% a quien obtiene al menos N escaños.
  const unbounded = sortedQuotients(pacts, M).slice(0, M);
  const seatsWithoutThreshold = new Map<string, number>();
  unbounded.forEach((winner) => {
    seatsWithoutThreshold.set(winner.id, (seatsWithoutThreshold.get(winner.id) ?? 0) + 1);
  });
  return pacts.map(
    (pact, index) =>
      passesFive[index] || (seatsWithoutThreshold.get(pact.id) ?? 0) >= options.benchSeats,
  );
}

interface PactAllocation {
  winners: QuotientWinner[];
  seats: Map<string, number>;
  eligibility: boolean[];
  totalValid: number;
}

function allocatePacts(
  pacts: { id: string; votes: number }[],
  M: number,
  options: SimOptions,
): PactAllocation {
  const totalValid = pacts.reduce((sum, pact) => sum + pact.votes, 0);
  const indexed: PactVotes[] = pacts.map((pact, index) => ({ ...pact, index }));
  const eligibility = resolveEligibility(indexed, totalValid, M, options);
  const eligible = indexed.filter((_, index) => eligibility[index]);
  const rawWinners = sortedQuotients(eligible, M).slice(0, M);
  const winners: QuotientWinner[] = rawWinners.map((quotient, index) => ({
    pactId: quotient.id,
    pactIndex: quotient.index,
    divisor: quotient.divisor,
    value: quotient.value,
    seat: index + 1,
  }));
  const seats = new Map<string, number>();
  winners.forEach((winner) => {
    seats.set(winner.pactId, (seats.get(winner.pactId) ?? 0) + 1);
  });
  return { winners, seats, eligibility, totalValid };
}

function pactVotes(scenario: Scenario): { id: string; votes: number }[] {
  return scenario.pacts.map((pact) => ({
    id: pact.id,
    votes: pact.parties.reduce(
      (sum, party) => sum + party.candidates.reduce((acc, candidate) => acc + (Number(candidate.votes) || 0), 0),
      0,
    ),
  }));
}

function candidateKey(pactId: string, partyId: string, candidateId: string): string {
  return `${pactId}::${partyId}::${candidateId}`;
}

export function computeElection(scenario: Scenario, options: SimOptions): ElectionResult {
  const M = clamp(Math.round(Number(scenario.M) || 1), 1, 20);
  const nullVotes = Math.max(0, Number(scenario.nullVotes) || 0);
  const blankVotes = Math.max(0, Number(scenario.blankVotes) || 0);

  const basePacts = scenario.pacts.map((pact, pactIndex) => {
    const parties = pact.parties.map((party, partyIndex) => {
      const votes = party.candidates.reduce((sum, candidate) => sum + Math.max(0, Number(candidate.votes) || 0), 0);
      const result: PartyResult = {
        id: party.id,
        name: party.name,
        votes,
        seats: 0,
        candidates: party.candidates.map((candidate) => ({ ...candidate, votes: Math.max(0, Number(candidate.votes) || 0) })),
        elected: [],
      };
      return { ...result, partyIndex };
    });
    const votes = parties.reduce((sum, party) => sum + party.votes, 0);
    return { pact, pactIndex, parties, votes };
  });

  const totalValid = basePacts.reduce((sum, pact) => sum + pact.votes, 0);
  const allocation = allocatePacts(
    basePacts.map((entry) => ({ id: entry.pact.id, votes: entry.votes })),
    M,
    options,
  );

  const winnersByCell = new Map<string, number>();
  allocation.winners.forEach((winner) => {
    winnersByCell.set(`${winner.pactId}:${winner.divisor}`, winner.seat);
  });

  const quotientRows: QuotientRow[] = [];
  for (let divisor = 1; divisor <= M; divisor += 1) {
    quotientRows.push({
      divisor,
      cells: basePacts.map((entry) => ({
        pactId: entry.pact.id,
        value: entry.votes / divisor,
        excluded: !allocation.eligibility[entry.pactIndex],
        seat: winnersByCell.get(`${entry.pact.id}:${divisor}`),
      })),
    });
  }

  const elected: ElectedCandidate[] = [];
  const pactResults: PactResult[] = [];
  let unfilledSeats = 0;

  basePacts.forEach((entry) => {
    const seats = allocation.seats.get(entry.pact.id) ?? 0;
    const partyItems = entry.parties.map((party) => ({
      id: party.id,
      index: party.partyIndex,
      votes: party.votes,
    }));
    const partySeats = new Map<string, number>();
    let assignedPartySeats = 0;
    for (const winner of sortedQuotients(partyItems, seats)) {
      if (assignedPartySeats >= seats) break;
      const party = entry.parties.find((item) => item.id === winner.id);
      if (!party) continue;
      const current = partySeats.get(winner.id) ?? 0;
      // Un partido no puede recibir más escaños que candidaturas tenga.
      // El escaño excedente pasa al siguiente cociente del pacto.
      if (current >= party.candidates.length) continue;
      partySeats.set(winner.id, current + 1);
      assignedPartySeats += 1;
    }
    unfilledSeats += Math.max(0, seats - assignedPartySeats);

    const partyResults: PartyResult[] = entry.parties.map((party) => {
      const partySeatCount = partySeats.get(party.id) ?? 0;
      const ranked = [...party.candidates].sort(
        (a, b) => b.votes - a.votes || party.candidates.indexOf(a) - party.candidates.indexOf(b),
      );
      const partyElected = ranked.slice(0, Math.min(partySeatCount, ranked.length)).map((candidate) => ({
        ...candidate,
        pactId: entry.pact.id,
        pactName: entry.pact.name,
        pactColor: entry.pact.color,
        partyId: party.id,
        partyName: party.name,
      }));
      elected.push(...partyElected);
      unfilledSeats += Math.max(0, partySeatCount - partyElected.length);
      return {
        id: party.id,
        name: party.name,
        votes: party.votes,
        seats: partySeatCount,
        candidates: party.candidates,
        elected: partyElected,
      };
    });

    pactResults.push({
      id: entry.pact.id,
      name: entry.pact.name,
      color: entry.pact.color,
      votes: entry.votes,
      seats,
      excluded: !allocation.eligibility[entry.pactIndex],
      parties: partyResults,
    });
  });

  // ---- Corrección de paridad (simulación post-elección) ----
  const parityAdjustments: ParityAdjustment[] = [];
  if (options.parity && elected.length > 1) {
    const electedKeys = new Set(elected.map((candidate) => candidateKey(candidate.pactId, candidate.partyId, candidate.id)));
    const pool = pactResults.flatMap((pact) =>
      pact.parties.flatMap((party) =>
        party.candidates.map((candidate) => ({
          ...candidate,
          pactId: pact.id,
          pactName: pact.name,
          pactColor: pact.color,
          partyId: party.id,
          partyName: party.name,
        })),
      ),
    );
    let female = elected.filter((candidate) => candidate.gender === 'F').length;
    let male = elected.filter((candidate) => candidate.gender === 'M').length;
    let guard = 0;
    while (Math.abs(female - male) > 1 && guard < 40) {
      guard += 1;
      const over = female > male ? 'F' : 'M';
      const under = over === 'F' ? 'M' : 'F';
      const removable = elected
        .filter((candidate) => candidate.gender === over)
        .sort((a, b) => a.votes - b.votes);
      let swapped = false;
      for (const outgoing of removable) {
        const incoming = pool
          .filter(
            (candidate) =>
              candidate.gender === under &&
              candidate.pactId === outgoing.pactId &&
              !electedKeys.has(candidateKey(candidate.pactId, candidate.partyId, candidate.id)),
          )
          .sort((a, b) => b.votes - a.votes)[0];
        if (!incoming) continue;
        const index = elected.findIndex(
          (candidate) =>
            candidate.id === outgoing.id &&
            candidate.pactId === outgoing.pactId &&
            candidate.partyId === outgoing.partyId,
        );
        if (index === -1) continue;
        electedKeys.delete(candidateKey(outgoing.pactId, outgoing.partyId, outgoing.id));
        electedKeys.add(candidateKey(incoming.pactId, incoming.partyId, incoming.id));
        elected.splice(index, 1, {
          ...incoming,
          parityAdjusted: true,
          replacedName: outgoing.name,
        });
        parityAdjustments.push({
          replacedName: outgoing.name,
          addedName: incoming.name,
          partyName: incoming.partyName,
          pactName: incoming.pactName,
          reason: `Se reemplaza a ${outgoing.name} (${over}) por ${incoming.name} (${under}) para equilibrar la nómina dentro del pacto.`,
        });
        if (over === 'F') {
          female -= 1;
          male += 1;
        } else {
          male -= 1;
          female += 1;
        }
        swapped = true;
        break;
      }
      if (!swapped) break;
    }
  }

  elected.sort(
    (a, b) =>
      b.votes - a.votes ||
      a.pactName.localeCompare(b.pactName, 'es') ||
      a.partyName.localeCompare(b.partyName, 'es') ||
      a.name.localeCompare(b.name, 'es'),
  );
  elected.forEach((candidate, index) => {
    candidate.rank = index + 1;
  });

  const femaleElected = elected.filter((candidate) => candidate.gender === 'F').length;
  const maleElected = elected.filter((candidate) => candidate.gender === 'M').length;

  return {
    M,
    totalValid,
    totalCast: totalValid + nullVotes + blankVotes,
    nullVotes,
    blankVotes,
    pacts: pactResults,
    winners: allocation.winners,
    cifra: allocation.winners.length === M ? allocation.winners[M - 1].value : allocation.winners.at(-1)?.value ?? 0,
    elected,
    unfilledSeats,
    quotientRows,
    excludedCount: allocation.eligibility.filter((eligible) => !eligible).length,
    parityAdjustments,
    parityBalanced: Math.abs(femaleElected - maleElected) <= 1,
    eligiblePacts: allocation.eligibility.filter(Boolean).length,
    thresholdApplied: options.thresholdMode !== 'none',
  };
}

/**
 * Calcula, para cada pacto, el mínimo de votos adicionales que le permitiría
 * ganar al menos un escaño más y a qué pacto se lo arrebataría.
 */
export function computeMarginal(scenario: Scenario, options: SimOptions): MarginalInsight[] {
  const M = clamp(Math.round(Number(scenario.M) || 1), 1, 20);
  const base = pactVotes(scenario);
  const baseline = allocatePacts(base, M, options).seats;
  const totalValid = base.reduce((sum, pact) => sum + pact.votes, 0);

  return scenario.pacts.map((pact) => {
    const currentSeats = baseline.get(pact.id) ?? 0;
    const withDelta = (delta: number) =>
      allocatePacts(
        base.map((entry) => (entry.id === pact.id ? { ...entry, votes: entry.votes + delta } : entry)),
        M,
        options,
      );

    if (currentSeats >= M) {
      return {
        pactId: pact.id,
        pactName: pact.name,
        color: pact.color,
        currentSeats,
        votesNeeded: 0,
        totalVotesAfter: base.find((entry) => entry.id === pact.id)?.votes ?? 0,
        rivalNames: [],
        possible: false,
        message: 'Ya concentra todos los escaños del distrito.',
      };
    }

    let hi = Math.max(1000, Math.ceil(totalValid * 0.2));
    let guard = 0;
    while ((withDelta(hi).seats.get(pact.id) ?? 0) <= currentSeats && guard < 40) {
      hi *= 2;
      guard += 1;
    }
    if ((withDelta(hi).seats.get(pact.id) ?? 0) <= currentSeats) {
      return {
        pactId: pact.id,
        pactName: pact.name,
        color: pact.color,
        currentSeats,
        votesNeeded: 0,
        totalVotesAfter: base.find((entry) => entry.id === pact.id)?.votes ?? 0,
        rivalNames: [],
        possible: false,
        message: 'No se encontró un umbral alcanzable con este escenario.',
      };
    }
    let lo = 0;
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if ((withDelta(mid).seats.get(pact.id) ?? 0) > currentSeats) hi = mid;
      else lo = mid;
    }
    const after = withDelta(hi);
    const rivalNames = scenario.pacts
      .filter((other) => other.id !== pact.id)
      .filter((other) => (after.seats.get(other.id) ?? 0) < (baseline.get(other.id) ?? 0))
      .map((other) => other.name);
    const ownVotes = base.find((entry) => entry.id === pact.id)?.votes ?? 0;
    return {
      pactId: pact.id,
      pactName: pact.name,
      color: pact.color,
      currentSeats,
      votesNeeded: hi,
      totalVotesAfter: ownVotes + hi,
      rivalNames,
      possible: true,
      message: rivalNames.length
        ? `Con ${hi.toLocaleString('es-CL')} votos más arrebataría un escaño a ${rivalNames.join(', ')}.`
        : `Con ${hi.toLocaleString('es-CL')} votos más obtendría un escaño adicional.`,
    };
  });
}
