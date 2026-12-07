import { useRef, useState } from 'react';
import {
  Calculator,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  Percent,
  SlidersHorizontal,
  Upload,
  Vote,
  X,
} from 'lucide-react';
import type { ElectionResult, Scenario, SimOptions } from '../../types';
import { PRESETS, PRESET_ORDER } from '../../data/presets';
import {
  CIRCUNSCRIPCIONES,
  DISTRITOS,
  territoryById,
  territoryOptionLabel,
  territoryTitle,
} from '../../data/territories';
import { csvToScenario, CSV_TEMPLATE, scenarioToCsv } from '../../lib/csv';
import { formatNumber, formatPercent } from '../../lib/format';
import { downloadText, parseScenarioJson } from '../../lib/scenario';
import { Badge, Button, Card, Input, SectionHeading, Select, Stat, Textarea, Toggle } from '../ui';
import { PactEditor } from './PactEditor';
import { QuotientMatrix } from './QuotientMatrix';
import { RealDataCard } from './RealDataCard';
import { ResultsBreakdown } from './ResultsBreakdown';

interface SimulatorModuleProps {
  scenario: Scenario;
  options: SimOptions;
  result: ElectionResult;
  onChangeScenario: (scenario: Scenario) => void;
  onChangeOptions: (options: SimOptions) => void;
  onLoadPreset: (key: string) => void;
  onOpenResources: () => void;
}

export function SimulatorModule({
  scenario,
  options,
  result,
  onChangeScenario,
  onChangeOptions,
  onLoadPreset,
  onOpenResources,
}: SimulatorModuleProps) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [bulkMessage, setBulkMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const applyBulk = () => {
    setBulkError('');
    setBulkMessage('');
    const trimmed = bulkText.trim();
    if (!trimmed) {
      setBulkError('Pega un CSV o JSON, o carga un archivo.');
      return;
    }
    try {
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = parseScenarioJson(trimmed);
        onChangeScenario(parsed.scenario);
        onChangeOptions(parsed.options);
      } else {
        const imported = csvToScenario(trimmed, scenario, 'Escenario importado desde CSV');
        onChangeScenario(imported);
      }
      setBulkMessage('Datos cargados correctamente.');
      setBulkText('');
      setBulkOpen(false);
    } catch (error) {
      setBulkError(error instanceof Error ? error.message : 'No se pudo interpretar el contenido.');
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setBulkText(text);
    setBulkError('');
    setBulkMessage(`Archivo “${file.name}” cargado. Revisa el contenido y aplica.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        eyebrow={
          <Badge tone="blue">
            <Calculator className="h-3 w-3" /> Módulo calculadora
          </Badge>
        }
        title="Simulador en tiempo real"
        description="Edita pactos, partidos y votos. La matriz, la Cifra Repartidora y la nómina de electos se recalculan en el cliente, sin recargar la página. Cobertura: 28 distritos y 16 circunscripciones senatoriales."
        actions={
          <Button variant="secondary" size="sm" onClick={onOpenResources}>
            Exportar reporte
          </Button>
        }
      />

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-[220px] flex-1 flex-col gap-1">
            <label htmlFor="scenario-name" className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Escenario
            </label>
            <Input
              id="scenario-name"
              value={scenario.name}
              onChange={(event) => onChangeScenario({ ...scenario, name: event.target.value })}
              className="!py-1.5 font-display font-semibold"
              placeholder="Nombre del escenario"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="preset-select" className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Territorio o ejemplo
            </label>
            <Select
              id="preset-select"
              value=""
              onChange={(event) => {
                const value = event.target.value;
                if (!value) return;
                if (value.startsWith('preset:')) {
                  onLoadPreset(value.slice('preset:'.length));
                  return;
                }
                const territory = territoryById(value.slice('territory:'.length));
                if (!territory) return;
                onChangeScenario({
                  ...scenario,
                  name: territoryTitle(territory),
                  M: territory.magnitude,
                  territoryId: territory.id,
                  sourceLabel: undefined,
                });
              }}
              className="min-w-[280px] !py-1.5"
            >
              <option value="" disabled>
                Elegir distrito, circunscripción o ejemplo…
              </option>
              <optgroup label="Ejemplos con datos">
                {PRESET_ORDER.map((key) => (
                  <option key={key} value={`preset:${key}`}>
                    {PRESETS[key].label}
                  </option>
                ))}
              </optgroup>
              <optgroup label={`Diputados · ${DISTRITOS.length} distritos`}>
                {DISTRITOS.map((territory) => (
                  <option key={territory.id} value={`territory:${territory.id}`}>
                    {territoryOptionLabel(territory)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={`Senadores · ${CIRCUNSCRIPCIONES.length} circunscripciones`}>
                {CIRCUNSCRIPCIONES.map((territory) => (
                  <option key={territory.id} value={`territory:${territory.id}`}>
                    {territoryOptionLabel(territory)}
                  </option>
                ))}
              </optgroup>
            </Select>
            <span className="text-[10px] leading-snug text-muted">
              Distritos: asignación SERVEL 2026 (aplica desde 2029). M queda editable abajo.
            </span>
          </div>
          <Button variant="secondary" size="sm" className="!py-2" onClick={() => setBulkOpen((value) => !value)}>
            <Upload className="h-3.5 w-3.5" /> Carga masiva
          </Button>
        </div>

        {bulkMessage && !bulkOpen ? (
          <p className="text-[11px] font-semibold text-elected-dark">{bulkMessage}</p>
        ) : null}

        {bulkOpen ? (
          <div className="flex animate-rise flex-col gap-3 rounded-xl border border-brand/25 bg-brand-tint/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">Importar CSV o JSON</span>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-lg p-1 text-muted hover:bg-white hover:text-ink"
                aria-label="Cerrar carga masiva"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              CSV: <span className="font-mono">pacto,partido,candidato,genero,votos,color</span> · JSON: escenario completo exportado
              desde esta plataforma. El formato se detecta automáticamente.
            </p>
            <Textarea
              rows={7}
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              placeholder={CSV_TEMPLATE}
              aria-label="Datos CSV o JSON"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={applyBulk}>
                <Upload className="h-3.5 w-3.5" /> Aplicar datos
              </Button>
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <FileJson className="h-3.5 w-3.5" /> Subir archivo
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.json,.txt,text/csv,application/json"
                className="hidden"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <Button variant="ghost" size="sm" onClick={() => downloadText(CSV_TEMPLATE, 'plantilla-dhondt.csv', 'text/csv;charset=utf-8')}>
                <Download className="h-3.5 w-3.5" /> Plantilla CSV
              </Button>
              <Button variant="ghost" size="sm" onClick={() => downloadText(scenarioToCsv(scenario), 'escenario-actual.csv', 'text/csv;charset=utf-8')}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar CSV actual
              </Button>
            </div>
            {bulkError ? <p className="text-[11px] font-semibold text-danger">{bulkError}</p> : null}
            {bulkMessage ? <p className="text-[11px] font-semibold text-elected-dark">{bulkMessage}</p> : null}
          </div>
        ) : null}

        <div className="grid gap-4 border-t border-line pt-4 lg:grid-cols-12">
          {/* Magnitud */}
          <div className="flex flex-col gap-2 lg:col-span-5">
            <div className="flex items-center justify-between">
              <label htmlFor="m-range" className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                Magnitud distrital (M)
              </label>
              <span className="font-mono text-xs font-semibold text-ink">{scenario.M} escaños</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-0.5 rounded-full border border-line bg-sand-100 p-1">
                {[3, 5, 8].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onChangeScenario({ ...scenario, M: value })}
                    className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors ${
                      scenario.M === value ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <input
                id="m-range"
                type="range"
                min={2}
                max={10}
                step={1}
                value={scenario.M}
                onChange={(event) => onChangeScenario({ ...scenario, M: Number(event.target.value) })}
                className="min-w-0 flex-1 accent-brand"
              />
              <span className="w-5 text-right font-mono text-xs font-semibold text-ink">{scenario.M}</span>
            </div>
          </div>

          {/* Umbral */}
          <div className="flex flex-col gap-2 lg:col-span-3">
            <label htmlFor="threshold-mode" className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
              <Percent className="h-3 w-3" /> Umbral electoral
            </label>
            <Select
              id="threshold-mode"
              value={options.thresholdMode}
              onChange={(event) => onChangeOptions({ ...options, thresholdMode: event.target.value as SimOptions['thresholdMode'] })}
              className="!py-1.5 !text-xs"
            >
              <option value="none">Sin umbral</option>
              <option value="five">5% de votos válidos</option>
              <option value="five-or-bench">5% o bancada de {options.benchSeats}</option>
            </Select>
            <span className="text-[10px] leading-snug text-muted">Simulación didáctica del umbral del Art. 121.</span>
          </div>

          {/* Paridad */}
          <div className="flex flex-col gap-2 lg:col-span-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Paridad</span>
            <Toggle
              checked={options.parity}
              onChange={(value) => onChangeOptions({ ...options, parity: value })}
              label="Corrección de género"
              tone="violet"
            />
          </div>

          {/* Nulos y blancos */}
          <div className="flex flex-col gap-2 lg:col-span-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Nulos / blancos</span>
            <div className="flex gap-1.5">
              <label className="flex min-w-0 flex-col gap-0.5 text-[9px] text-muted">
                Nulos
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={scenario.nullVotes}
                  onChange={(event) => onChangeScenario({ ...scenario, nullVotes: Math.max(0, Number(event.target.value) || 0) })}
                  className="!rounded-lg !px-1.5 !py-1 text-right font-mono !text-[11px] tabular-nums"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-0.5 text-[9px] text-muted">
                Blancos
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={scenario.blankVotes}
                  onChange={(event) => onChangeScenario({ ...scenario, blankVotes: Math.max(0, Number(event.target.value) || 0) })}
                  className="!rounded-lg !px-1.5 !py-1 text-right font-mono !text-[11px] tabular-nums"
                />
              </label>
            </div>
          </div>
        </div>
      </Card>

      <RealDataCard
        scenario={scenario}
        options={options}
        onChangeScenario={onChangeScenario}
        onChangeOptions={onChangeOptions}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Votos válidos (base)"
          value={formatNumber(result.totalValid)}
          hint={`Excluye ${formatNumber(result.nullVotes + result.blankVotes)} nulos/blancos`}
        />
        <Stat
          label="Cifra Repartidora"
          value={formatNumber(result.cifra)}
          hint="Cociente del escaño #M"
          tone="violet"
        />
        <Stat
          label="Escaños asignados"
          value={`${result.winners.length} / ${result.M}`}
          hint={
            options.parity
              ? result.parityAdjustments.length > 0
                ? `${result.parityAdjustments.length} ajuste(s) de paridad`
                : result.parityBalanced
                  ? 'Nómina paritaria'
                  : 'Paridad activa · sin reemplazos'
              : 'Voto preferencial directo'
          }
          tone="emerald"
        />
        <Stat
          label="Umbral efectivo Lijphart"
          value={formatPercent(0.75 / (result.M + 1), 2)}
          hint="Fórmula 75% ÷ (M + 1)"
          tone="blue"
        />
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-line bg-white/60 px-4 py-2.5 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
        <span>
          La base de cocientes son solo los votos válidos. El umbral se simula sobre este distrito: en la legislación chilena el 5%
          se mide a nivel nacional y la cláusula de bancada exige 8 escaños. La paridad aplica una corrección posterior dentro de
          cada pacto.
        </span>
      </div>

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-5">
          <PactEditor scenario={scenario} onChange={onChangeScenario} />
        </div>
        <div className="flex min-w-0 flex-col gap-6 xl:col-span-7">
          <QuotientMatrix result={result} />
          <ResultsBreakdown result={result} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white px-5 py-4">
        <div className="flex items-center gap-2 text-xs text-muted">
          <SlidersHorizontal className="h-4 w-4 text-brand" />
          Cada cambio se guarda automáticamente en este navegador.
        </div>
        <div className="flex items-center gap-2">
          <Vote className="h-4 w-4 text-elected-dark" />
          <span className="font-mono text-[11px] text-muted">
            {scenario.pacts.reduce((sum, pact) => sum + pact.parties.reduce((acc, party) => acc + party.candidates.length, 0), 0)} candidaturas
          </span>
        </div>
      </div>
    </div>
  );
}
