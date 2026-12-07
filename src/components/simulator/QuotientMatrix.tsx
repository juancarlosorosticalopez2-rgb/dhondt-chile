import { useMemo, useState } from 'react';
import { Grid3X3, Layers } from 'lucide-react';
import type { ElectionResult } from '../../types';
import { formatNumber } from '../../lib/format';
import { Badge, cn, Dot, Select } from '../ui';

export function QuotientMatrix({ result }: { result: ElectionResult }) {
  const hasPacts = result.pacts.length > 0;
  const seatPacts = result.pacts.filter((pact) => pact.seats > 0 && pact.parties.length > 0);
  const [selectedId, setSelectedId] = useState('');
  const selectedPact = seatPacts.find((pact) => pact.id === selectedId) ?? seatPacts[0];

  const internal = useMemo(() => {
    if (!selectedPact) return null;
    const quotients: { partyId: string; partyIndex: number; divisor: number; value: number }[] = [];
    for (let divisor = 1; divisor <= selectedPact.seats; divisor += 1) {
      selectedPact.parties.forEach((party, partyIndex) => {
        quotients.push({ partyId: party.id, partyIndex, divisor, value: party.votes / divisor });
      });
    }
    quotients.sort(
      (a, b) => b.value - a.value || a.partyIndex - b.partyIndex || a.divisor - b.divisor,
    );
    const winners = quotients.slice(0, selectedPact.seats);
    const seatMap = new Map<string, number>();
    winners.forEach((winner, index) => {
      seatMap.set(`${winner.partyId}:${winner.divisor}`, index + 1);
    });
    return {
      winners,
      seatMap,
      cifra: winners.at(-1)?.value ?? 0,
    };
  }, [selectedPact]);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Grid3X3 className="h-4 w-4 text-brand" />
            <h2 className="font-display text-lg font-semibold text-ink">Matriz de cocientes D’Hondt</h2>
          </div>
          <p className="mt-0.5 text-xs text-muted">División sucesiva sobre votos válidos por pacto. Se resaltan los M cocientes ganadores.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1 text-elected-ink">
            <span className="h-2.5 w-2.5 rounded-sm bg-elected" /> Escaño
          </span>
          <span className="inline-flex items-center gap-1 text-cifra-ink">
            <span className="h-2.5 w-2.5 rounded-sm bg-cifra" /> Cifra Rep.
          </span>
          <span className="inline-flex items-center gap-1 text-muted">
            <span className="h-2.5 w-2.5 rounded-sm bg-sand-300" /> Excluido
          </span>
        </div>
      </div>

      {!hasPacts ? (
        <p className="rounded-xl border border-dashed border-line bg-sand-50 p-4 text-xs text-muted">
          Agrega pactos y candidaturas para ver la matriz.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-sand-100">
                <th className="w-16 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Div.</th>
                {result.pacts.map((pact) => (
                  <th key={pact.id} className="min-w-[130px] px-3 py-2.5 align-top">
                    <div className="flex items-center gap-1.5">
                      <Dot color={pact.color} />
                      <span className="max-w-[150px] truncate text-xs font-semibold text-ink" title={pact.name}>
                        {pact.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 font-mono text-[9px] font-medium text-muted">
                      <span>{formatNumber(pact.votes)} v.</span>
                      <span className={cn('rounded-full px-1.5 py-0.5', pact.seats > 0 ? 'bg-elected-tint text-elected-ink' : 'bg-white')}>
                        {pact.seats} esc.
                      </span>
                    </div>
                    {pact.excluded ? (
                      <Badge tone="danger" className="mt-1 !px-1.5 !py-0.5 !text-[9px]">
                        Bajo umbral
                      </Badge>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.quotientRows.map((row) => (
                <tr key={row.divisor}>
                  <td className="px-3 py-2 font-mono text-[11px] text-muted">÷ {row.divisor}</td>
                  {row.cells.map((cell) => {
                    const isCifra = cell.seat === result.M;
                    return (
                      <td
                        key={`${row.divisor}-${cell.pactId}`}
                        className={cn(
                          'px-3 py-2 font-mono text-[11px] tabular-nums transition-colors duration-150',
                          cell.excluded && 'text-muted/40',
                          !cell.excluded && !cell.seat && 'text-ink',
                          cell.seat !== undefined && !isCifra && 'bg-elected-tint font-semibold text-elected-ink',
                          isCifra && 'bg-cifra-tint font-semibold text-cifra-ink ring-1 ring-inset ring-cifra/30',
                        )}
                      >
                        {cell.excluded ? '—' : formatNumber(cell.value)}
                        {cell.seat ? (
                          <span
                            className={cn(
                              'ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold',
                              isCifra ? 'bg-cifra text-white' : 'bg-white/80 text-elected-ink',
                            )}
                          >
                            #{cell.seat}
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cifra/20 bg-cifra-tint/50 px-4 py-2.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-cifra-ink">Cifra Repartidora</span>
        <span className="font-mono text-sm font-semibold text-cifra-ink">
          {formatNumber(result.cifra)} <span className="text-[10px] font-medium">· M-ésimo cociente (M = {result.M})</span>
        </span>
      </div>

      {seatPacts.length > 0 && selectedPact && internal ? (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-sand-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-cifra" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-cifra-ink">
                2° Nivel · Matriz interna por partido
              </span>
            </div>
            <Select
              value={selectedPact.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className="w-auto max-w-[240px] !py-1 !text-[11px]"
              aria-label="Pacto para matriz interna"
            >
              {seatPacts.map((pact) => (
                <option key={pact.id} value={pact.id}>
                  {pact.name} · {pact.seats} esc.
                </option>
              ))}
            </Select>
          </div>
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full min-w-[460px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-sand-100">
                  <th className="w-14 px-2.5 py-2 text-[9px] font-semibold uppercase tracking-wider text-muted">Div.</th>
                  {selectedPact.parties.map((party) => (
                    <th key={party.id} className="min-w-[120px] px-2.5 py-2 align-top">
                      <span className="block max-w-[150px] truncate text-[11px] font-semibold text-ink" title={party.name}>
                        {party.name}
                      </span>
                      <span className="font-mono text-[9px] font-medium text-muted">
                        {formatNumber(party.votes)} v. · {party.seats} esc.
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {Array.from({ length: selectedPact.seats }, (_, index) => index + 1).map((divisor) => (
                  <tr key={divisor}>
                    <td className="px-2.5 py-1.5 font-mono text-[10px] text-muted">÷ {divisor}</td>
                    {selectedPact.parties.map((party) => {
                      const seat = internal.seatMap.get(`${party.id}:${divisor}`);
                      const isCifra = seat === selectedPact.seats;
                      return (
                        <td
                          key={party.id}
                          className={cn(
                            'px-2.5 py-1.5 font-mono text-[10px] tabular-nums',
                            seat === undefined && 'text-ink',
                            seat !== undefined && !isCifra && 'bg-elected-tint font-semibold text-elected-ink',
                            isCifra && 'bg-cifra-tint font-semibold text-cifra-ink',
                          )}
                        >
                          {formatNumber(party.votes / divisor)}
                          {seat ? (
                            <span
                              className={cn(
                                'ml-1 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[8px] font-bold',
                                isCifra ? 'bg-cifra text-white' : 'bg-white/80 text-elected-ink',
                              )}
                            >
                              #{seat}
                            </span>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-cifra-ink">
            <span>Los escaños del pacto se reparten entre sus partidos con el mismo método.</span>
            <span className="font-mono font-semibold">Cifra interna: {formatNumber(internal.cifra)}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
