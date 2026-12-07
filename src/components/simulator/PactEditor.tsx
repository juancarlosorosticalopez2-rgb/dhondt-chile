import { Plus, Trash2, UserRound } from 'lucide-react';
import type { Gender, Scenario } from '../../types';
import { GENDER_LABEL, uid } from '../../data/presets';
import { formatNumber } from '../../lib/format';
import { Badge, Button, Dot, Input, Select } from '../ui';

interface PactEditorProps {
  scenario: Scenario;
  onChange: (scenario: Scenario) => void;
}

const GENDERS: Gender[] = ['F', 'M', 'X'];

export function PactEditor({ scenario, onChange }: PactEditorProps) {
  const update = (mutator: (draft: Scenario) => void) => {
    const draft = structuredClone(scenario);
    mutator(draft);
    onChange(draft);
  };

  const maxVotes = Math.max(
    100000,
    ...scenario.pacts.flatMap((pact) =>
      pact.parties.flatMap((party) => party.candidates.map((candidate) => Number(candidate.votes) || 0)),
    ),
  );
  const sliderMax = Math.ceil((maxVotes * 1.35) / 50000) * 50000;

  const pactVotes = (pactIndex: number) =>
    scenario.pacts[pactIndex].parties.reduce(
      (sum, party) => sum + party.candidates.reduce((acc, candidate) => acc + (Number(candidate.votes) || 0), 0),
      0,
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-ink">Pactos y candidaturas</h2>
        <Button
          size="sm"
          onClick={() =>
            update((draft) => {
              draft.pacts.push({
                id: uid('pact'),
                name: `Nuevo pacto ${draft.pacts.length + 1}`,
                color: ['#2563EB', '#1E293B', '#059669', '#7C3AED', '#D97706', '#DC2626'][draft.pacts.length % 6],
                parties: [
                  {
                    id: uid('party'),
                    name: 'Partido independiente',
                    candidates: [{ id: uid('cand'), name: 'Candidato/a', gender: 'F', votes: 25000 }],
                  },
                ],
              });
            })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Agregar pacto
        </Button>
      </div>

      {scenario.pacts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-sand-50 p-6 text-center text-xs text-muted">
          Agrega un pacto para comenzar la simulación.
        </div>
      ) : null}

      {scenario.pacts.map((pact, pactIndex) => (
        <div key={pact.id} className="animate-pop rounded-2xl border border-line bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <input
              type="color"
              value={pact.color}
              onChange={(event) =>
                update((draft) => {
                  draft.pacts[pactIndex].color = event.target.value;
                })
              }
              className="h-7 w-7 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-0.5"
              aria-label={`Color de ${pact.name}`}
            />
            <input
              value={pact.name}
              onChange={(event) =>
                update((draft) => {
                  draft.pacts[pactIndex].name = event.target.value;
                })
              }
              className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-1 font-display text-sm font-semibold text-ink hover:border-line focus:border-brand focus:outline-none"
              aria-label="Nombre del pacto"
            />
            <span className="shrink-0 font-mono text-[11px] font-semibold text-brand">{formatNumber(pactVotes(pactIndex))} v.</span>
            <button
              type="button"
              className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-tint hover:text-danger"
              aria-label={`Eliminar ${pact.name}`}
              onClick={() => {
                if (scenario.pacts.length === 1) {
                  window.alert('El escenario necesita al menos un pacto.');
                  return;
                }
                if (window.confirm(`¿Eliminar el pacto "${pact.name}" y todas sus candidaturas?`)) {
                  update((draft) => {
                    draft.pacts.splice(pactIndex, 1);
                  });
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {pact.parties.map((party, partyIndex) => {
              const partyVotes = party.candidates.reduce((sum, candidate) => sum + (Number(candidate.votes) || 0), 0);
              return (
                <div key={party.id} className="rounded-xl border border-line bg-sand-50/70 p-3">
                  <div className="flex items-center gap-2">
                    <Dot color={pact.color} />
                    <input
                      value={party.name}
                      onChange={(event) =>
                        update((draft) => {
                          draft.pacts[pactIndex].parties[partyIndex].name = event.target.value;
                        })
                      }
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-ink hover:border-line focus:border-brand focus:outline-none"
                      aria-label="Nombre del partido"
                    />
                    <span className="font-mono text-[10px] text-muted">{formatNumber(partyVotes)} v.</span>
                    <button
                      type="button"
                      className="rounded-md p-1 text-muted transition-colors hover:bg-danger-tint hover:text-danger"
                      aria-label={`Eliminar partido ${party.name}`}
                      onClick={() =>
                        update((draft) => {
                          draft.pacts[pactIndex].parties.splice(partyIndex, 1);
                        })
                      }
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-col gap-2">
                    {party.candidates.map((candidate, candidateIndex) => (
                      <div key={candidate.id} className="rounded-lg border border-line bg-white p-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 shrink-0 text-muted" />
                          <input
                            value={candidate.name}
                            onChange={(event) =>
                              update((draft) => {
                                draft.pacts[pactIndex].parties[partyIndex].candidates[candidateIndex].name =
                                  event.target.value;
                              })
                            }
                            className="min-w-[120px] flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xs font-medium text-ink hover:border-line focus:border-brand focus:outline-none"
                            aria-label="Nombre de la candidatura"
                          />
                          <Select
                            value={candidate.gender}
                            onChange={(event) =>
                              update((draft) => {
                                draft.pacts[pactIndex].parties[partyIndex].candidates[candidateIndex].gender =
                                  event.target.value as Gender;
                              })
                            }
                            className="w-[104px] !rounded-md !px-1.5 !py-1 text-[10px]"
                            aria-label="Género"
                          >
                            {GENDERS.map((gender) => (
                              <option key={gender} value={gender}>
                                {GENDER_LABEL[gender]}
                              </option>
                            ))}
                          </Select>
                          <Input
                            type="number"
                            min={0}
                            step={1}
                            value={candidate.votes}
                            onChange={(event) =>
                              update((draft) => {
                                draft.pacts[pactIndex].parties[partyIndex].candidates[candidateIndex].votes = Math.max(
                                  0,
                                  Number(event.target.value) || 0,
                                );
                              })
                            }
                            className="w-[92px] !rounded-md !px-1.5 !py-1 text-right font-mono text-[11px] tabular-nums"
                            aria-label="Votos de la candidatura"
                          />
                          <button
                            type="button"
                            className="rounded-md p-1 text-muted transition-colors hover:bg-danger-tint hover:text-danger"
                            aria-label={`Eliminar candidatura ${candidate.name}`}
                            onClick={() =>
                              update((draft) => {
                                draft.pacts[pactIndex].parties[partyIndex].candidates.splice(candidateIndex, 1);
                              })
                            }
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={sliderMax}
                          step={100}
                          value={Math.min(Number(candidate.votes) || 0, sliderMax)}
                          onChange={(event) =>
                            update((draft) => {
                              draft.pacts[pactIndex].parties[partyIndex].candidates[candidateIndex].votes =
                                Number(event.target.value);
                            })
                          }
                          className="mt-1.5 w-full accent-brand"
                          aria-label={`Ajustar votos de ${candidate.name}`}
                        />
                      </div>
                    ))}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 !px-2 !py-1 text-[10px]"
                    onClick={() =>
                      update((draft) => {
                        draft.pacts[pactIndex].parties[partyIndex].candidates.push({
                          id: uid('cand'),
                          name: 'Nueva candidatura',
                          gender: 'F',
                          votes: 5000,
                        });
                      })
                    }
                  >
                    <Plus className="h-3 w-3" /> Candidatura
                  </Button>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="!px-2 !py-1 text-[10px]"
              onClick={() =>
                update((draft) => {
                  draft.pacts[pactIndex].parties.push({
                    id: uid('party'),
                    name: 'Nuevo partido',
                    candidates: [
                      { id: uid('cand'), name: 'Candidato/a', gender: 'M', votes: 10000 },
                    ],
                  });
                })
              }
            >
              <Plus className="h-3 w-3" /> Partido
            </Button>
            <Badge tone="sand" className="ml-auto font-mono">
              {pact.parties.length} partidos ·{' '}
              {pact.parties.reduce((sum, party) => sum + party.candidates.length, 0)} candidaturas
            </Badge>
          </div>
        </div>
      ))}
    </div>
  );
}
