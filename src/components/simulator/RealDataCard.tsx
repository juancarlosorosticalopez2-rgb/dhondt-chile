import { CalendarClock, Database, ExternalLink, History, Info, TrendingUp } from 'lucide-react';
import type { Scenario, SimOptions } from '../../types';
import {
  getRealDatasets,
  nextElectionYear,
  officialElectedNames,
  REAL_RESULTS_GENERATED_AT,
  realDatasetToScenario,
  type RealDataset,
} from '../../data/realResults';
import { territoryById, territoryTitle } from '../../data/territories';
import { formatNumber } from '../../lib/format';
import { Badge, Button, Card, cn } from '../ui';

interface RealDataCardProps {
  scenario: Scenario;
  options: SimOptions;
  onChangeScenario: (scenario: Scenario) => void;
  onChangeOptions: (options: SimOptions) => void;
}

export function RealDataCard({ scenario, options, onChangeScenario, onChangeOptions }: RealDataCardProps) {
  const territory = scenario.territoryId ? territoryById(scenario.territoryId) : undefined;
  const datasets = getRealDatasets(territory?.id);
  const latest = datasets[0];

  const load = (dataset: RealDataset, projection = false) => {
    if (!territory) return;
    onChangeOptions({ ...options, thresholdMode: 'none', parity: false });
    onChangeScenario(
      realDatasetToScenario(
        dataset,
        territory,
        projection ? { magnitude: territory.magnitude, projection: true } : undefined,
      ),
    );
  };

  if (!territory) {
    return (
      <Card className="flex flex-wrap items-center gap-3 border-dashed !py-4">
        <Database className="h-4 w-4 text-brand" />
        <span className="text-xs font-semibold text-ink">Datos oficiales</span>
        <span className="text-[11px] text-muted">
          Elige un distrito o circunscripción en el selector superior para cargar resultados reales del TRICEL.
        </span>
      </Card>
    );
  }

  if (!latest) {
    return (
      <Card className="flex flex-wrap items-center gap-3 border-dashed !py-4">
        <Database className="h-4 w-4 text-muted" />
        <span className="text-xs font-semibold text-ink">Datos oficiales</span>
        <span className="text-[11px] text-muted">No hay resultados oficiales cargados para este territorio.</span>
      </Card>
    );
  }

  const elected = officialElectedNames(latest);
  const next = nextElectionYear(latest);
  const projectionYear = latest.election === 'diputados' ? 2029 : next;
  const isProjection = scenario.sourceLabel?.startsWith('Proyección');

  return (
    <Card className="flex flex-col gap-3 border-brand/20 bg-gradient-to-br from-white via-white to-brand-tint/30">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-brand" />
          <h2 className="font-display text-sm font-semibold text-ink">Datos oficiales</h2>
          <Badge tone="emerald">TRICEL</Badge>
          <Badge tone="sand" className="font-mono">
            {latest.label}
          </Badge>
        </div>
        <span className="font-mono text-[10px] text-muted">{territoryTitle(territory)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {datasets.map((dataset) => (
          <Button
            key={`${dataset.year}-${dataset.magnitude}`}
            variant="secondary"
            size="sm"
            onClick={() => load(dataset)}
            title={`Cargar ${dataset.label} (M=${dataset.magnitude})`}
          >
            <History className="h-3.5 w-3.5" /> Cargar {dataset.year} · M={dataset.magnitude}
          </Button>
        ))}
        <Button variant="dark" size="sm" onClick={() => load(latest, true)}>
          <TrendingUp className="h-3.5 w-3.5" />
          {latest.election === 'diputados' ? 'Proyectar 2029' : `Preparar ${projectionYear}`} · M={territory.magnitude}
        </Button>
        <a
          href={latest.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold text-muted hover:bg-sand-100 hover:text-ink"
        >
          Fuente <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-muted">
        <span>{latest.magnitude} escaños</span>
        <span>{formatNumber(latest.validVotes)} válidos</span>
        <span>{formatNumber(latest.nullVotes + latest.blankVotes)} nulos/blancos</span>
        <span>{formatNumber(latest.registered)} inscritos</span>
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-3 w-3" /> Próxima elección: {next}
        </span>
      </div>

      {scenario.sourceLabel ? (
        <div
          className={cn(
            'flex flex-wrap items-center gap-2 rounded-lg border px-3 py-1.5 text-[10px] font-semibold',
            isProjection
              ? 'border-cifra/25 bg-cifra-tint/50 text-cifra-ink'
              : 'border-elected/25 bg-elected-tint/50 text-elected-ink',
          )}
        >
          <span className="uppercase tracking-wider">{isProjection ? 'Proyección' : 'Escenario actual'}</span>
          <span className="font-normal">{scenario.sourceLabel}</span>
        </div>
      ) : null}

      <details className="group rounded-lg border border-line bg-sand-50/70 px-3 py-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[10px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1.5">
            <History className="h-3 w-3 text-muted" /> Nómina oficial {latest.year} · {elected.length} electos
          </span>
          <span className="text-muted transition-transform group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {elected.map((name) => (
            <span key={name} className="rounded-full border border-line bg-white px-2 py-0.5 text-[10px] text-ink">
              {name}
            </span>
          ))}
        </div>
      </details>

      <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        Al cargar datos oficiales se desactivan el umbral y la paridad para reproducir el escrutinio. La planilla no informa
        género de las candidaturas, así que la corrección de paridad no se aplica sobre datos reales. Dataset generado el{' '}
        {new Date(REAL_RESULTS_GENERATED_AT).toLocaleDateString('es-CL')}.
      </p>
    </Card>
  );
}
