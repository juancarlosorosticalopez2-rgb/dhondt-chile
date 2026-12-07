import { AlertTriangle, Award, Layers, Users } from 'lucide-react';
import type { ElectionResult } from '../../types';
import { formatNumber, formatPercent } from '../../lib/format';
import { Badge, Dot, EmptyState } from '../ui';

export function ResultsBreakdown({ result }: { result: ElectionResult }) {
  const assigned = result.winners.length;
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-ink">Resultados jerárquicos</h2>
        <Badge tone="emerald" className="font-mono">
          {assigned} / {result.M} escaños
        </Badge>
      </div>

      {result.pacts.length > 0 && result.eligiblePacts === 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-tint/40 p-3 text-[11px] text-danger-ink">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Ningún pacto supera el umbral electoral: no hay escaños que repartir. Desactiva el umbral o aumenta la votación de
            alguna lista.
          </span>
        </div>
      ) : null}

      {/* Barra de escaños */}
      <div className="flex flex-col gap-2">
        <div className="flex h-4 w-full overflow-hidden rounded-full border border-line bg-sand-100" role="img" aria-label="Distribución de escaños por pacto">
          {result.pacts
            .filter((pact) => pact.seats > 0)
            .map((pact) => (
              <div
                key={pact.id}
                className="h-full border-r border-white/40 last:border-0"
                style={{ width: `${(pact.seats / result.M) * 100}%`, backgroundColor: pact.color }}
                title={`${pact.name}: ${pact.seats} escaños`}
              />
            ))}
          {result.M - assigned > 0 ? (
            <div
              className="h-full bg-sand-300"
              style={{ width: `${((result.M - assigned) / result.M) * 100}%` }}
              title={`${result.M - assigned} escaños sin asignar`}
            />
          ) : null}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted">
          {result.pacts
            .filter((pact) => pact.seats > 0)
            .map((pact) => (
              <span key={pact.id} className="inline-flex items-center gap-1.5">
                <Dot color={pact.color} /> {pact.name} · {pact.seats}
              </span>
            ))}
          {result.M - assigned > 0 ? <span>Sin asignar · {result.M - assigned}</span> : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Nivel 1 */}
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-sand-50 p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
            <Layers className="h-3.5 w-3.5" /> 1° Nivel · Pactos
          </div>
          <div className="flex flex-col gap-1.5">
            {result.pacts.length === 0 ? <span className="text-xs text-muted">Sin pactos.</span> : null}
            {result.pacts.map((pact) => (
              <div key={pact.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Dot color={pact.color} />
                  <span className="truncate font-medium text-ink" title={pact.name}>
                    {pact.name}
                  </span>
                  {pact.excluded ? <Badge tone="danger" className="!px-1.5 !py-0.5 !text-[9px]">Excluido</Badge> : null}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[10px] text-muted">{formatPercent(result.totalValid ? pact.votes / result.totalValid : 0, 1)}</span>
                  <span className="rounded-full border border-line bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-ink">
                    {pact.seats} esc.
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Nivel 2 */}
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-sand-50 p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cifra">
            <Users className="h-3.5 w-3.5" /> 2° Nivel · Partidos
          </div>
          <div className="flex flex-col gap-1.5">
            {result.pacts.flatMap((pact) =>
              pact.parties
                .filter((party) => party.seats > 0)
                .map((party) => (
                  <div key={`${pact.id}-${party.id}`} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-ink">
                      {party.name} <span className="text-[10px] text-muted">({pact.name})</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-cifra-ink">{party.seats}</span>
                  </div>
                )),
            )}
            {result.pacts.every((pact) => pact.parties.every((party) => party.seats === 0)) ? (
              <span className="text-xs text-muted">Sin escaños distribuidos.</span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Nivel 3 */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-elected-dark">
          <Award className="h-3.5 w-3.5" /> 3° Nivel · Nómina final por voto preferencial
        </div>
        {result.elected.length === 0 ? (
          <EmptyState title="Aún no hay candidaturas electas" description="Ajusta votos, magnitud o umbral para asignar escaños." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-sand-100">
                  <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">N°</th>
                  <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Candidatura</th>
                  <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Partido / Pacto</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted">Votos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.elected.map((candidate) => (
                  <tr key={`${candidate.pactId}-${candidate.partyId}-${candidate.id}`}>
                    <td className="px-3 py-2 font-mono text-[11px] font-semibold text-elected-dark">#{candidate.rank}</td>
                    <td className="px-3 py-2 text-xs font-medium text-ink">
                      {candidate.name}
                      {candidate.parityAdjusted ? (
                        <Badge tone="violet" className="ml-1.5 !px-1.5 !py-0.5 !text-[9px]">
                          Paridad
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-muted">
                      {candidate.partyName} · {candidate.pactName}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] tabular-nums text-ink">
                      {formatNumber(candidate.votes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {result.unfilledSeats > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-tint/40 p-3 text-[11px] text-danger-ink">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {result.unfilledSeats} escaño(s) no pudieron llenarse porque algún partido tiene menos candidaturas que escaños
            asignados. Agrega candidaturas o ajusta la distribución.
          </span>
        </div>
      ) : null}

      {result.parityAdjustments.length > 0 ? (
        <div className="flex flex-col gap-1 rounded-xl border border-cifra/25 bg-cifra-tint/40 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-cifra-ink">Ajustes de paridad aplicados</span>
          {result.parityAdjustments.map((adjustment) => (
            <span key={`${adjustment.replacedName}-${adjustment.addedName}`} className="text-[11px] text-cifra-ink">
              {adjustment.replacedName} → {adjustment.addedName} · {adjustment.partyName}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
