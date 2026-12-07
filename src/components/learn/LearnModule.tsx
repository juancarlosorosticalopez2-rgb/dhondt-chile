import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Info,
  Layers,
  RotateCcw,
  Scale,
  Sigma,
  Sparkles,
  Users,
  Vote,
} from 'lucide-react';
import { Badge, Button, Card, cn, SectionHeading } from '../ui';
import { formatNumber } from '../../lib/format';

const EXAMPLE = [
  { name: 'Pacto A', votes: 120000, color: '#2563EB' },
  { name: 'Pacto B', votes: 82000, color: '#1E293B' },
  { name: 'Pacto C', votes: 45000, color: '#059669' },
];
const EXAMPLE_M = 5;

const GLOSSARY = [
  {
    term: 'Cifra Repartidora',
    tone: 'text-cifra',
    definition: 'El M-ésimo cociente más alto de la matriz. Define el costo mínimo del último escaño asignado.',
  },
  {
    term: 'Magnitud Distrital (M)',
    tone: 'text-ink',
    definition: 'Cantidad total de cargos a elegir en un distrito (3 a 8) o circunscripción senatorial (2 a 5).',
  },
  {
    term: 'Efecto Arrastre',
    tone: 'text-elected-dark',
    definition: 'Una candidatura hipervotada eleva los cocientes de su lista y arrastra a compañeros de menor votación.',
  },
  {
    term: 'Lista Abierta',
    tone: 'text-brand',
    definition: 'El elector marca una preferencia individual: dentro de cada partido decide el voto preferencial.',
  },
  {
    term: 'Umbral Efectivo',
    tone: 'text-ink',
    definition: 'Porcentaje aproximado necesario para asegurar un escaño: 75% ÷ (M + 1), según Lijphart.',
  },
];

const LEVELS = [
  {
    level: '1° Nivel',
    scope: 'Pactos',
    title: 'Competencia entre listas',
    tone: 'blue' as const,
    icon: Layers,
    text: 'Se suman los votos válidos de cada pacto y se dividen por 1, 2, 3… M. Los M cocientes más altos asignan a cada lista sus escaños.',
  },
  {
    level: '2° Nivel',
    scope: 'Partidos',
    title: 'Distribución interna',
    tone: 'violet' as const,
    icon: Users,
    text: 'Los escaños ganados por un pacto se reparten entre sus partidos o subpactos aplicando nuevamente D’Hondt, ahora sobre los votos de cada partido.',
  },
  {
    level: '3° Nivel',
    scope: 'Candidaturas',
    title: 'Voto preferencial',
    tone: 'emerald' as const,
    icon: Vote,
    text: 'Dentro de cada partido con escaños resultan electas las candidaturas con mayor votación individual, respetando el orden que fija el elector.',
  },
];

export function LearnModule() {
  const [step, setStep] = useState(1);

  const quotients = useMemo(() => {
    const all: { pactIndex: number; divisor: number; value: number }[] = [];
    for (let divisor = 1; divisor <= EXAMPLE_M; divisor += 1) {
      EXAMPLE.forEach((pact, pactIndex) => {
        all.push({ pactIndex, divisor, value: pact.votes / divisor });
      });
    }
    return all.sort((a, b) => b.value - a.value || a.pactIndex - b.pactIndex || a.divisor - b.divisor);
  }, []);

  const winners = quotients.slice(0, EXAMPLE_M);
  const current = winners[step - 1];
  const reachedCifra = step === EXAMPLE_M;
  const cifra = winners[EXAMPLE_M - 1]?.value ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        eyebrow={
          <Badge tone="blue">
            <GraduationCap className="h-3 w-3" /> Módulo educativo
          </Badge>
        }
        title="Aprende D’Hondt paso a paso"
        description="Explora cómo se asignan 5 escaños mediante división sucesiva (votos ÷ 1, 2, 3…) y avanza ronda por ronda. Los votos nulos y en blanco nunca entran a la matriz."
      />

      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge tone="dark" className="font-mono">
              Paso {step} de {EXAMPLE_M}
            </Badge>
            <span className="font-mono text-[11px] text-muted">Magnitud de ejemplo: M = {EXAMPLE_M}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setStep((value) => Math.max(1, value - 1))} disabled={step === 1}>
              <ArrowLeft className="h-3.5 w-3.5" /> Anterior
            </Button>
            <Button size="sm" onClick={() => setStep((value) => Math.min(EXAMPLE_M, value + 1))} disabled={step === EXAMPLE_M}>
              Siguiente escaño <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              <RotateCcw className="h-3.5 w-3.5" /> Reiniciar
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-sand-50 p-4" aria-live="polite">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-mono text-xs font-semibold text-white">
              {step}
            </span>
            <p className="text-sm font-medium text-ink">
              El cociente más alto disponible es{' '}
              <span className="font-mono">
                {EXAMPLE[current.pactIndex].name} ({formatNumber(EXAMPLE[current.pactIndex].votes)} ÷ {current.divisor} ={' '}
                {formatNumber(current.value)})
              </span>
              . Gana el escaño <span className="font-mono">#{step}</span>.
            </p>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {reachedCifra
              ? `Al asignar el escaño #${EXAMPLE_M}, el cociente ganador más bajo (${formatNumber(cifra)}) se convierte en la Cifra Repartidora: ningún escaño adicional puede costar menos que eso.`
              : 'El cociente usado no se repite: esa lista sigue compitiendo con su siguiente divisor (÷2, ÷3…) en las próximas rondas.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-sand-100">
                <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Divisor</th>
                {EXAMPLE.map((pact) => (
                  <th key={pact.name} className="px-3 py-2.5 text-xs font-semibold text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: pact.color }} />
                      {pact.name}
                      <span className="font-mono text-[10px] font-normal text-muted">({formatNumber(pact.votes)})</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {Array.from({ length: EXAMPLE_M }, (_, index) => index + 1).map((divisor) => (
                <tr key={divisor}>
                  <td className="px-3 py-2 font-mono text-[11px] text-muted">÷ {divisor}</td>
                  {EXAMPLE.map((pact, pactIndex) => {
                    const value = pact.votes / divisor;
                    const winnerIndex = winners.findIndex(
                      (winner) => winner.pactIndex === pactIndex && winner.divisor === divisor,
                    );
                    const isCurrent = current.pactIndex === pactIndex && current.divisor === divisor;
                    const isWinner = winnerIndex !== -1 && winnerIndex < step;
                    return (
                      <td
                        key={pact.name}
                        className={cn(
                          'px-3 py-2 font-mono text-xs tabular-nums transition-colors duration-150',
                          isWinner && !isCurrent && 'bg-elected-tint font-semibold text-elected-ink',
                          isCurrent && 'bg-cifra-tint font-semibold text-cifra-ink ring-1 ring-inset ring-cifra/40',
                          !isWinner && !isCurrent && 'text-ink',
                        )}
                      >
                        {formatNumber(value)}
                        {isWinner ? (
                          <span className="ml-1.5 rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] font-semibold">
                            #{winnerIndex + 1}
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

        <div className="grid gap-3 sm:grid-cols-3">
          {EXAMPLE.map((pact, index) => {
            const seats = winners.slice(0, step).filter((winner) => winner.pactIndex === index).length;
            return (
              <div key={pact.name} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: pact.color }} />
                  {pact.name}
                </span>
                <span className="font-mono text-xs text-muted">{seats} esc.</span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-semibold text-ink">Procedimiento jerárquico en 3 niveles</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            La Ley N° 18.700 no aplica una sola vez el método: lo encadena. Primero decide cuántos escaños recibe cada pacto,
            luego cómo se reparten al interior del pacto y, finalmente, qué candidaturas ocupan esos cupos.
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {LEVELS.map((level) => {
              const Icon = level.icon;
              return (
                <div key={level.level} className="flex flex-col gap-2 rounded-xl border border-line bg-sand-50 p-4">
                  <Badge tone={level.tone}>
                    {level.level} · {level.scope}
                  </Badge>
                  <h3 className="font-display text-sm font-semibold text-ink">{level.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">{level.text}</p>
                  <Icon className="mt-auto h-4 w-4 text-line" />
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-3 border-danger/25 bg-danger-tint/40 lg:col-span-4">
          <div className="flex items-center gap-2 text-danger-ink">
            <Info className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold">Votos nulos y en blanco</h2>
          </div>
          <p className="text-xs leading-relaxed text-ink">
            Solo se consideran los sufragios <strong>válidamente emitidos</strong> a favor de candidaturas o listas. Los votos
            nulos y en blanco se contabilizan, pero se excluyen del denominador y de la matriz de cocientes: no favorecen a la
            mayoría ni alteran la Cifra Repartidora.
          </p>
          <div className="mt-auto rounded-lg border border-danger/20 bg-white/70 p-3 font-mono text-[11px] text-danger-ink">
            Base de cálculo = votos válidos = total emitido − nulos − blancos
          </div>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-cifra" />
          <h2 className="font-display text-lg font-semibold text-ink">Glosario electoral clave</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {GLOSSARY.map((item) => (
            <div key={item.term} className="flex flex-col gap-1.5 rounded-xl border border-line p-4">
              <span className={cn('font-display text-sm font-semibold', item.tone)}>{item.term}</span>
              <p className="text-[11px] leading-relaxed text-muted">{item.definition}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 border-brand/20 bg-gradient-to-br from-brand-tint/70 via-white to-cifra-tint/50">
        <div className="flex items-center gap-2">
          <Sigma className="h-5 w-5 text-brand" />
          <h2 className="font-display text-lg font-semibold text-ink">La fórmula que lo resume todo</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand">
              <Scale className="h-4 w-4" /> Cocientes
            </div>
            <p className="mt-2 font-mono text-sm text-ink">votos del pacto ÷ d</p>
            <p className="mt-1 text-[11px] text-muted">con d = 1, 2, 3… hasta M</p>
          </div>
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-cifra">
              <Sparkles className="h-4 w-4" /> Cifra Repartidora
            </div>
            <p className="mt-2 font-mono text-sm text-ink">M-ésimo cociente mayor</p>
            <p className="mt-1 text-[11px] text-muted">el “precio” del último escaño</p>
          </div>
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-elected-dark">
              <GraduationCap className="h-4 w-4" /> Umbral efectivo
            </div>
            <p className="mt-2 font-mono text-sm text-ink">≈ 75% ÷ (M + 1)</p>
            <p className="mt-1 text-[11px] text-muted">estimación de Lijphart</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
