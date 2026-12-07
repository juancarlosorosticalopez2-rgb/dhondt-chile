export type Gender = 'F' | 'M' | 'X';

export interface Candidate {
  id: string;
  name: string;
  gender: Gender;
  votes: number;
}

export interface Party {
  id: string;
  name: string;
  candidates: Candidate[];
}

export interface Pact {
  id: string;
  name: string;
  color: string;
  parties: Party[];
}

export interface Scenario {
  name: string;
  M: number;
  nullVotes: number;
  blankVotes: number;
  pacts: Pact[];
  /** Territorio electoral activo (id del catálogo de distritos/circunscripciones). */
  territoryId?: string;
  /** Procedencia del escenario: resultado oficial, proyección o ejemplo. */
  sourceLabel?: string;
}

export type ThresholdMode = 'none' | 'five' | 'five-or-bench';

export interface SimOptions {
  thresholdMode: ThresholdMode;
  thresholdPct: number;
  parity: boolean;
  benchSeats: number;
}

export interface PartyResult {
  id: string;
  name: string;
  votes: number;
  seats: number;
  candidates: Candidate[];
  elected: ElectedCandidate[];
}

export interface PactResult {
  id: string;
  name: string;
  color: string;
  votes: number;
  seats: number;
  excluded: boolean;
  parties: PartyResult[];
}

export interface ElectedCandidate extends Candidate {
  pactId: string;
  pactName: string;
  pactColor: string;
  partyId: string;
  partyName: string;
  parityAdjusted?: boolean;
  replacedName?: string;
  rank?: number;
}

export interface QuotientWinner {
  pactId: string;
  pactIndex: number;
  divisor: number;
  value: number;
  seat: number;
}

export interface QuotientCell {
  pactId: string;
  value: number;
  excluded: boolean;
  seat?: number;
}

export interface QuotientRow {
  divisor: number;
  cells: QuotientCell[];
}

export interface ParityAdjustment {
  replacedName: string;
  addedName: string;
  partyName: string;
  pactName: string;
  reason: string;
}

export interface ElectionResult {
  M: number;
  totalValid: number;
  totalCast: number;
  nullVotes: number;
  blankVotes: number;
  pacts: PactResult[];
  winners: QuotientWinner[];
  cifra: number;
  elected: ElectedCandidate[];
  unfilledSeats: number;
  quotientRows: QuotientRow[];
  excludedCount: number;
  parityAdjustments: ParityAdjustment[];
  parityBalanced: boolean;
  eligiblePacts: number;
  thresholdApplied: boolean;
}

export interface MarginalInsight {
  pactId: string;
  pactName: string;
  color: string;
  currentSeats: number;
  votesNeeded: number;
  totalVotesAfter: number;
  rivalNames: string[];
  possible: boolean;
  message?: string;
}

export interface ScenarioExport {
  format: 'dhondt-chile';
  version: 1;
  exportedAt: string;
  scenario: Scenario;
  options: SimOptions;
}
