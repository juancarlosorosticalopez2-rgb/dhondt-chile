import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Crosshair,
  Handshake,
  Info,
  Rocket,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ElectionResult, MarginalInsight, Scenario, SimOptions } from '../../types';
import { computeElection, dhondtSeats } from '../../lib/dhondt';
import { formatNumber, formatPercent } from '../../lib/format';
import { Badge, Button, Card, cn, Dot, SectionHeading } from '../ui';

function PillarHeader({
  badge,
  tone,
  icon: Icon,
  caption,
  title,
  description,
}: {
  badge: string;
  tone: 'blue' | 'emerald' | 'violet' | 'neutral';
  icon: typeof Handshake;
  caption: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone={tone}>
          <Icon className="h-3 w-3" /> {badge}
        </Badge>
        <span className="font-mono text-[10px] text-muted">{caption}</span>
      </div>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <p className="text-xs leading-relaxed text-muted">{description}</p>
    </div>
  );
}

function SeatStrip({
  segments,
  total,
}: {
  segments: { label: string; seats: number; color: string }[];
  total: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-line bg-sand-100">
        {segments.map((segment) => (
          <div
            key={segment.label}
            style={{ width: `${(segment.seats / Math.max(1, total)) * 100}%`, backgroundColor: segment.color }}
            title={`${segment.label}: ${segment.seats}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[9px] text-muted">
        {segments.map((segment) => (
          <span key={segment.label} className="inline-flex items-center gap-1">
            <Dot color={segment.color} className="!h-2 !w-2" /> {segment.label} · {segment.seats}
          </span>
        ))}
      </div>
    </div>
  );
}

function UnityDemo() {
  const [a, setA] = useState(62000);
  const [b, setB] = useState(58000);
  const [rival, setRival] = useState(100000);
  const [M, setM] = useState(5);

  const separate = dhondtSeats([a, b, rival], M);
  const unified = dhondtSeats([a + b, rival], M);
  const familySeparate = separate[0] + separate[1];
  const familyUnified = unified[0];
  const difference = familyUnified - familySeparate;

  return (
    <Card className="flex flex-col gap-4">
      <PillarHeader
        badge="Pilar 1 · Unidad"
        tone="blue"
        icon={Handshake}
        caption={`M = ${M} · Rival ${formatNumber(rival)}`}
        title="La regla de oro de la unidad"
        description="Dos listas afines compitiendo separadas dividen su fuerza en dos series de cocientes. Unificadas, concentran los votos y negocian mejor cada divisor."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Lista afín A', value: a, set: setA, max: 150000 },
          { label: 'Lista afín B', value: b, set: setB, max: 150000 },
          { label: 'Lista rival', value: rival, set: setRival, max: 200000 },
        ].map((item) => (
          <label key={item.label} className="flex flex-col gap-1">
            <span className="flex justify-between text-[10px] font-semibold text-ink">
              {item.label} <span className="font-mono font-medium text-muted">{formatNumber(item.value)}</span>
            </span>
            <input
              type="range"
              min={5000}
              max={item.max}
              step={1000}
              value={item.value}
              onChange={(event) => item.set(Number(event.target.value))}
              className="w-full accent-brand"
            />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Escaños en juego</span>
        {[3, 5, 8].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setM(value)}
            className={cn(
              'rounded-full border px-2 py-0.5 font-mono text-[10px]',
              M === value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink',
            )}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-sand-50 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Listas separadas</span>
          <span className="font-mono text-lg font-semibold text-ink">{familySeparate} escaños</span>
          <SeatStrip
            total={M}
            segments={[
              { label: 'A', seats: separate[0], color: '#2563EB' },
              { label: 'B', seats: separate[1], color: '#7C3AED' },
              { label: 'Rival', seats: separate[2], color: '#94A3B8' },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-elected/30 bg-elected-tint/40 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-elected-ink">Lista unificada</span>
          <span className="font-mono text-lg font-semibold text-elected-ink">{familyUnified} escaños</span>
          <SeatStrip
            total={M}
            segments={[
              { label: 'A + B', seats: unified[0], color: '#059669' },
              { label: 'Rival', seats: unified[1], color: '#94A3B8' },
            ]}
          />
        </div>
      </div>
      <div
        className={cn(
          'rounded-xl border px-3 py-2.5 text-xs font-medium',
          difference > 0
            ? 'border-elected/30 bg-elected-tint text-elected-ink'
            : difference === 0
              ? 'border-line bg-sand-50 text-muted'
              : 'border-danger/25 bg-danger-tint/40 text-danger-ink',
        )}
      >
        {difference > 0
          ? `La unidad suma ${difference} escaño(s) a la familia afín. Dividirse regala cocientes al rival.`
          : difference === 0
            ? 'Con estos números la familia afín obtiene lo mismo separada o unida. Prueba otras votaciones: el efecto aparece en los bordes.'
            : 'En este punto numérico la separación rinde más por el orden de los cocientes. Revisa los valores: es una anomalía del redondeo discreto de D’Hondt.'}
      </div>
    </Card>
  );
}

function ArrastreDemo() {
  const companionVotes = 6500;
  const rivalVotes = 36000;
  const [locomotive, setLocomotive] = useState(72000);
  const M = 3;

  const buildScenario = (locomotiveVotes: number): Scenario => ({
    name: 'Demo arrastre',
    M,
    nullVotes: 0,
    blankVotes: 0,
    pacts: [
      {
        id: 'arr-l',
        name: 'Lista con locomotora',
        color: '#059669',
        parties: [
          {
            id: 'arr-pl',
            name: 'Partido L',
            candidates: [
              { id: 'loco', name: 'Locomotora', gender: 'F', votes: locomotiveVotes },
              { id: 'comp', name: 'Compañero/a', gender: 'M', votes: companionVotes },
            ],
          },
        ],
      },
      {
        id: 'arr-r',
        name: 'Lista rival',
        color: '#94A3B8',
        parties: [
          {
            id: 'arr-pr',
            name: 'Partido R',
            candidates: [{ id: 'rival', name: 'Rival', gender: 'M', votes: rivalVotes }],
          },
        ],
      },
    ],
  });

  const options: SimOptions = { thresholdMode: 'none', thresholdPct: 5, parity: false, benchSeats: 8 };
  const result = useMemo(() => computeElection(buildScenario(locomotive), options), [locomotive]);
  const companionElected = result.elected.some((candidate) => candidate.id === 'comp');
  const listSeats = result.pacts.find((pact) => pact.id === 'arr-l')?.seats ?? 0;
  const rivalSeats = result.pacts.find((pact) => pact.id === 'arr-r')?.seats ?? 0;
  const total = locomotive + companionVotes;
  const quotient2 = total / 2;

  const needed = useMemo(() => {
    if (companionElected) return 0;
    let lo = locomotive;
    let hi = 250000;
    const electedAt = (value: number) =>
      computeElection(buildScenario(value), options).elected.some((candidate) => candidate.id === 'comp');
    if (!electedAt(hi)) return null;
    for (let index = 0; index < 32 && lo + 1 < hi; index += 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (electedAt(mid)) hi = mid;
      else lo = mid;
    }
    return hi - locomotive;
  }, [companionElected, locomotive]);

  return (
    <Card className="flex flex-col gap-4">
      <PillarHeader
        badge="Pilar 2 · Arrastre"
        tone="emerald"
        icon={Rocket}
        caption={`M = ${M} · Rival ${formatNumber(rivalVotes)}`}
        title="Optimización del efecto arrastre"
        description="La locomotora suma para todo el pacto. Su excedente eleva los cocientes ÷2, ÷3… y puede elegir a un compañero que solo aporta 6.500 votos propios."
      />
      <label className="flex flex-col gap-1">
        <span className="flex justify-between text-[10px] font-semibold text-ink">
          Votos de la candidatura locomotora
          <span className="font-mono font-medium text-muted">{formatNumber(locomotive)}</span>
        </span>
        <input
          type="range"
          min={20000}
          max={150000}
          step={1000}
          value={locomotive}
          onChange={(event) => setLocomotive(Number(event.target.value))}
          className="w-full accent-elected"
        />
      </label>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-line bg-sand-50 p-2">
          <span className="block text-[9px] uppercase tracking-wider text-muted">Lista</span>
          <span className="font-mono text-base font-semibold text-ink">{listSeats}</span>
        </div>
        <div className="rounded-lg border border-line bg-sand-50 p-2">
          <span className="block text-[9px] uppercase tracking-wider text-muted">Rival</span>
          <span className="font-mono text-base font-semibold text-ink">{rivalSeats}</span>
        </div>
        <div className={cn('rounded-lg border p-2', companionElected ? 'border-elected/30 bg-elected-tint' : 'border-line bg-sand-50')}>
          <span className="block text-[9px] uppercase tracking-wider text-muted">Compañero/a</span>
          <span className={cn('font-mono text-base font-semibold', companionElected ? 'text-elected-ink' : 'text-muted')}>
            {companionElected ? 'Electo' : 'Fuera'}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl border border-line p-3">
        <div className="flex justify-between font-mono text-[10px] text-muted">
          <span>Total lista: {formatNumber(total)}</span>
          <span>Cociente ÷2: {formatNumber(quotient2)}</span>
          <span>Corte: {formatNumber(result.cifra)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-sand-100">
          <div
            className="h-full rounded-full bg-elected transition-all duration-150"
            style={{ width: `${Math.min(100, (quotient2 / Math.max(1, result.cifra)) * 100)}%` }}
          />
        </div>
        <p className={cn('text-xs font-medium', companionElected ? 'text-elected-ink' : 'text-muted')}>
          {companionElected
            ? '¡Arrastre exitoso! El segundo cociente de la lista entra en la repartición y el compañero ocupa el segundo escaño, pese a su baja votación individual.'
            : needed === null
              ? 'Con este rival ni siquiera una locomotora de 250.000 votos logra el segundo escaño de la lista.'
              : `Aún no arrastra. Con ${formatNumber(needed)} votos más en la locomotora, el compañero entraría al segundo escaño de la lista.`}
        </p>
      </div>
    </Card>
  );
}

function LijphartChart({ currentM }: { currentM: number }) {
  const rows = Array.from({ length: 9 }, (_, index) => index + 2).map((M) => ({
    M,
    threshold: 0.75 / (M + 1),
  }));
  const max = rows[0].threshold;
  return (
    <Card className="flex flex-col gap-4">
      <PillarHeader
        badge="Pilar 3 · Lijphart"
        tone="violet"
        icon={BarChart3}
        caption="75% ÷ (M + 1)"
        title="Calculadora de umbral efectivo"
        description="El umbral efectivo estima la barrera real de entrada que impone la magnitud. Distritos pequeños encarecen el escaño; distritos grandes lo abaratan."
      />
      <div className="flex flex-col gap-2">
        {rows.map((row) => {
          const active = row.M === currentM;
          const critical = row.M === 3 || row.M === 8;
          return (
            <div key={row.M} className="flex items-center gap-3">
              <span className={cn('w-12 font-mono text-[10px]', active ? 'font-bold text-brand' : 'text-ink')}>M = {row.M}</span>
              <div className="h-4 flex-1 overflow-hidden rounded-full bg-sand-100">
                <div
                  className={cn('h-full rounded-full transition-all duration-150', active ? 'bg-brand' : 'bg-cifra/70')}
                  style={{ width: `${(row.threshold / max) * 100}%` }}
                />
              </div>
              <span className={cn('w-14 text-right font-mono text-[10px] tabular-nums', critical ? 'font-semibold text-cifra-ink' : 'text-muted')}>
                {formatPercent(row.threshold)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-sand-50 p-3">
          <span className="block text-[9px] uppercase tracking-wider text-muted">Distrito pequeño M=3</span>
          <span className="font-mono text-sm font-semibold text-ink">18,75%</span>
        </div>
        <div className="rounded-lg border border-line bg-sand-50 p-3">
          <span className="block text-[9px] uppercase tracking-wider text-muted">Distrito grande M=8</span>
          <span className="font-mono text-sm font-semibold text-ink">8,33%</span>
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3 w-3 shrink-0" /> La barra azul corresponde a la magnitud de tu simulación actual (M = {currentM}).
      </p>
    </Card>
  );
}

function MarginalAnalysis({
  marginal,
  scenarioName,
  onGoToSimulator,
}: {
  marginal: MarginalInsight[];
  scenarioName: string;
  onGoToSimulator: () => void;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <PillarHeader
        badge="Pilar 4 · Sensibilidad"
        tone="neutral"
        icon={Crosshair}
        caption="Conectado al simulador"
        title="Análisis marginal de votos"
        description="¿Cuántos votos faltaron para el siguiente escaño? ¿A quién se lo arrebataría? Se recalcula con el escenario activo del simulador."
      />
      <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-sand-50 px-3 py-1.5">
        <span className="truncate text-[11px] font-medium text-ink">{scenarioName}</span>
        <Button variant="ghost" size="sm" className="!px-1.5 !py-0.5 text-[10px]" onClick={onGoToSimulator}>
          Ajustar <ArrowRight className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {marginal.length === 0 ? <span className="text-xs text-muted">Agrega pactos en el simulador.</span> : null}
        {marginal.map((insight) => (
          <div
            key={insight.pactId}
            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                <Dot color={insight.color} />
                <span className="truncate">{insight.pactName}</span>
                <span className="shrink-0 rounded-full bg-sand-100 px-1.5 py-0.5 font-mono text-[9px] text-muted">
                  {insight.currentSeats} esc.
                </span>
              </div>
              <div className="mt-0.5 text-[10px] leading-snug text-muted">
                {insight.possible
                  ? insight.rivalNames.length
                    ? `Se lo arrebataría a ${insight.rivalNames.join(', ')}`
                    : 'Obtendría un escaño adicional'
                  : insight.message}
              </div>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold',
                insight.possible ? 'bg-brand-tint text-brand-ink' : 'bg-sand-100 text-muted',
              )}
            >
              {insight.possible ? `+${formatNumber(insight.votesNeeded)}` : '—'}
            </span>
          </div>
        ))}
      </div>
      <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        Búsqueda binaria sobre el motor D’Hondt: el mínimo exacto de votos adicionales que cambia la repartición de escaños.
      </p>
    </Card>
  );
}

interface StrategyModuleProps {
  scenario: Scenario;
  result: ElectionResult;
  marginal: MarginalInsight[];
  onGoToSimulator: () => void;
}

export function StrategyModule({ scenario, result, marginal, onGoToSimulator }: StrategyModuleProps) {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        eyebrow={
          <Badge tone="blue">
            <TrendingUp className="h-3 w-3" /> Módulo estrategia
          </Badge>
        }
        title="Cómo ganar elecciones con D’Hondt"
        description="Un hub táctico para entender dónde se ganan y se pierden escaños: unidad de listas, efecto arrastre, umbral efectivo y sensibilidad al margen."
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-ink px-5 py-4 text-white">
        <Sparkles className="h-5 w-5 text-[#B4C5FF]" />
        <p className="text-xs leading-relaxed text-slate-200">
          <strong className="text-white">Regla de oro:</strong> en D’Hondt no basta con tener más votos; importa cómo se agrupan y
          cómo se ordenan. Un pacto coordinado convierte votos dispersos en cocientes competitivos.
        </p>
        <div className="ml-auto hidden items-center gap-2 font-mono text-[10px] text-slate-300 sm:flex">
          <Users className="h-3.5 w-3.5" /> {result.pacts.length} pactos · M = {result.M}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <UnityDemo />
        <ArrastreDemo />
        <LijphartChart currentM={scenario.M} />
        <MarginalAnalysis marginal={marginal} scenarioName={scenario.name} onGoToSimulator={onGoToSimulator} />
      </div>
    </div>
  );
}
