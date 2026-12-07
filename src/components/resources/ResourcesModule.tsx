import { useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderDown,
  Image as ImageIcon,
  Printer,
  Upload,
} from 'lucide-react';
import type { ElectionResult, Scenario, SimOptions } from '../../types';
import { formatNumber, formatPercent } from '../../lib/format';
import { csvToScenario, CSV_TEMPLATE, scenarioToCsv } from '../../lib/csv';
import { downloadBlob, downloadJson, downloadText, parseScenarioJson, safeFilename, serializeScenario } from '../../lib/scenario';
import { openPrintReport, renderReportCanvas } from '../../lib/report';
import { Badge, Button, Card, Dot, SectionHeading, Textarea } from '../ui';

interface ResourcesModuleProps {
  scenario: Scenario;
  options: SimOptions;
  result: ElectionResult;
  onChangeScenario: (scenario: Scenario) => void;
  onChangeOptions: (options: SimOptions) => void;
}

export function ResourcesModule({ scenario, options, result, onChangeScenario, onChangeOptions }: ResourcesModuleProps) {
  const [jsonText, setJsonText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const applyJson = () => {
    setError('');
    setFeedback('');
    try {
      const parsed = parseScenarioJson(jsonText);
      onChangeScenario(parsed.scenario);
      onChangeOptions(parsed.options);
      setFeedback('Escenario importado correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JSON inválido.');
    }
  };

  const exportPng = async () => {
    setError('');
    try {
      await document.fonts.ready;
      const canvas = renderReportCanvas(result, scenario, options);
      canvas.toBlob((blob) => {
        if (!blob) {
          setError('No se pudo generar la imagen.');
          return;
        }
        downloadBlob(blob, `acta-dhondt-${safeFilename(scenario.name)}.png`);
        setFeedback('Reporte PNG descargado.');
      }, 'image/png');
    } catch {
      setError('No se pudo generar el PNG.');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        eyebrow={
          <Badge tone="blue">
            <FolderDown className="h-3 w-3" /> Módulo recursos
          </Badge>
        }
        title="Recursos, reportes y exportación"
        description="Respalda escenarios completos en JSON, intercambia datos CSV y genera un acta de escrutinio en PNG o PDF para compartir."
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-brand" />
            <h2 className="font-display text-lg font-semibold text-ink">Exportar e importar</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            El JSON incluye el escenario completo (M, votos, pactos, partidos, candidaturas) y las opciones normativas.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setJsonText(serializeScenario(scenario, options))}>
              <FileJson className="h-3.5 w-3.5" /> Generar JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(jsonText || serializeScenario(scenario, options))
                  .then(() => setFeedback('JSON copiado al portapapeles.'))
                  .catch(() => setError('No se pudo copiar.'));
              }}
            >
              <ClipboardCopy className="h-3.5 w-3.5" /> Copiar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                downloadJson(
                  jsonText || serializeScenario(scenario, options),
                  `escenario-${safeFilename(scenario.name)}.json`,
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> Descargar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Subir JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.csv,.txt,application/json,text/csv"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const text = await file.text();
                setJsonText(text);
                setFeedback(`Archivo “${file.name}” cargado. Pulsa “Aplicar JSON” o “Aplicar CSV”.`);
                setError('');
              }}
            />
            <Button variant="dark" size="sm" onClick={applyJson}>
              <Check className="h-3.5 w-3.5" /> Aplicar JSON
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setError('');
                setFeedback('');
                try {
                  const imported = csvToScenario(jsonText, scenario, 'Escenario importado desde CSV');
                  onChangeScenario(imported);
                  setFeedback('CSV aplicado correctamente.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'CSV inválido.');
                }
              }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Aplicar CSV
            </Button>
          </div>
          <Textarea
            rows={11}
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            placeholder="Aquí aparecerá el JSON del escenario. También puedes pegar un CSV con columnas pacto,partido,candidato,genero,votos."
            aria-label="JSON o CSV del escenario"
          />
          {error ? <p className="text-[11px] font-semibold text-danger">{error}</p> : null}
          {feedback ? <p className="text-[11px] font-semibold text-elected-dark">{feedback}</p> : null}

          <div className="grid grid-cols-2 gap-2 border-t border-line pt-4">
            <Button variant="dark" size="sm" onClick={() => void exportPng()}>
              <ImageIcon className="h-3.5 w-3.5" /> Reporte PNG
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const opened = openPrintReport(result, scenario, options);
                setFeedback(opened ? 'Ventana de impresión abierta: elige “Guardar como PDF”.' : '');
                setError(opened ? '' : 'El navegador bloqueó la ventana. Permite las ventanas emergentes e inténtalo de nuevo.');
              }}
            >
              <Printer className="h-3.5 w-3.5" /> Reporte PDF
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => downloadText(scenarioToCsv(scenario), `escenario-${safeFilename(scenario.name)}.csv`, 'text/csv;charset=utf-8')}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> CSV actual
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => downloadText(CSV_TEMPLATE, 'plantilla-dhondt.csv', 'text/csv;charset=utf-8')}
            >
              <FileText className="h-3.5 w-3.5" /> Plantilla CSV
            </Button>
          </div>
          <p className="rounded-lg border border-line bg-sand-50 px-3 py-2 text-[10px] leading-relaxed text-muted">
            El PNG se dibuja en un canvas local. El PDF se genera con la impresión del navegador (Guardar como PDF), sin enviar
            datos a ningún servidor.
          </p>
        </Card>

        <Card className="flex flex-col gap-4 overflow-hidden !p-0 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Acta de escrutinio simulado</h2>
              <p className="text-[11px] text-muted">Vista previa del reporte exportable</p>
            </div>
            <Badge tone="violet" className="font-mono">
              M = {result.M}
            </Badge>
          </div>

          <div className="flex flex-col gap-4 px-5 pb-5">
            <div className="rounded-xl bg-ink p-4 text-white">
              <span className="font-display text-lg font-bold tracking-tight text-white">D’HONDT CHILE</span>
              <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#B4C5FF]">
                Acta de escrutinio simulado · Ley 18.700, Art. 121
              </p>
              <p className="mt-3 font-display text-base font-semibold">{scenario.name}</p>
              <p className="mt-0.5 text-[10px] text-slate-300">
                {new Date().toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric' })} · Cálculo local en el
                navegador
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'Válidos', value: formatNumber(result.totalValid) },
                { label: 'Cifra Rep.', value: formatNumber(result.cifra), tone: 'text-cifra-ink' },
                { label: 'Escaños', value: `${result.winners.length}/${result.M}`, tone: 'text-elected-ink' },
                { label: 'Nulos/blancos', value: formatNumber(result.nullVotes + result.blankVotes) },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-sand-50 p-2.5">
                  <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">{item.label}</span>
                  <span className={`font-mono text-sm font-semibold ${item.tone ?? 'text-ink'}`}>{item.value}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Escaños por pacto</span>
              {result.pacts.map((pact) => (
                <div key={pact.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-1.5">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs">
                    <Dot color={pact.color} />
                    <span className="truncate font-medium text-ink">{pact.name}</span>
                    {pact.excluded ? <Badge tone="danger" className="!px-1.5 !py-0.5 !text-[8px]">Excluido</Badge> : null}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-muted">
                    {formatNumber(pact.votes)} v. · <strong className="text-ink">{pact.seats}</strong>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">
                Nómina de electos
                <span className="font-mono normal-case tracking-normal">
                  {result.elected.length} de {result.winners.length} escaños
                </span>
              </span>
              {result.elected.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line bg-sand-50 px-3 py-4 text-center text-xs text-muted">
                  Sin candidaturas electas.
                </p>
              ) : (
                <div className="overflow-hidden rounded-lg border border-line">
                  {result.elected.map((candidate) => (
                    <div
                      key={`${candidate.pactId}-${candidate.partyId}-${candidate.id}`}
                      className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-xs last:border-0"
                    >
                      <span className="w-6 font-mono text-[10px] font-semibold text-elected-dark">#{candidate.rank}</span>
                      <span className="min-w-0 flex-1 truncate font-medium text-ink">{candidate.name}</span>
                      <span className="hidden max-w-[190px] truncate text-[10px] text-muted sm:block">
                        {candidate.partyName} · {candidate.pactName}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-ink">{formatNumber(candidate.votes)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Badge tone="sand">
                {options.thresholdMode === 'none'
                  ? 'Sin umbral'
                  : options.thresholdMode === 'five'
                    ? `Umbral ${options.thresholdPct}%`
                    : `Umbral ${options.thresholdPct}% o bancada ${options.benchSeats}`}
              </Badge>
              <Badge tone={options.parity ? 'violet' : 'sand'}>{options.parity ? 'Paridad activa' : 'Sin paridad'}</Badge>
              <Badge tone="sand">
                Votos válidos: {formatPercent(result.totalCast ? result.totalValid / result.totalCast : 0, 1)} del total emitido
              </Badge>
            </div>

            {result.parityAdjustments.length > 0 ? (
              <div className="rounded-lg border border-cifra/25 bg-cifra-tint/40 p-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cifra-ink">Ajustes de paridad</span>
                <ul className="mt-1 list-inside list-disc text-[10px] text-cifra-ink">
                  {result.parityAdjustments.map((adjustment) => (
                    <li key={`${adjustment.replacedName}-${adjustment.addedName}`}>{adjustment.reason}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="border-t border-line pt-3 text-[9px] leading-relaxed text-muted">
              Simulación didáctica. No constituye una proyección oficial ni un documento del Servicio Electoral de Chile. Los
              votos nulos y en blanco se excluyen de la base de cocientes.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
