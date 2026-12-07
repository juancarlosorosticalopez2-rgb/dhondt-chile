import type { ElectionResult, Scenario, SimOptions } from '../types';
import { formatNumber, formatPercent } from './format';

const COLORS = {
  ink: '#1E293B',
  muted: '#475569',
  line: '#CBD5E1',
  paper: '#F4F3EF',
  white: '#FFFFFF',
  sand: '#EFECE6',
  sandStrong: '#E8E4DC',
  blue: '#2563EB',
  emerald: '#059669',
  emeraldTint: '#D1FAE5',
  violet: '#7C3AED',
  violetTint: '#EDE9FE',
  danger: '#BA1A1A',
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result.trim()}…`;
}

/**
 * Dibuja el acta de escrutinio en un canvas 2x para exportarla como PNG.
 * Llamar después de `await document.fonts.ready` para usar las tipografías del sistema.
 */
export function renderReportCanvas(
  result: ElectionResult,
  scenario: Scenario,
  options: SimOptions,
): HTMLCanvasElement {
  const W = 1240;
  const scale = 2;
  const pad = 56;
  const contentW = W - pad * 2;
  const headerH = 154;
  const kpiY = 190;
  const kpiH = 90;
  const matrixTitleH = 36;
  const headH = 40;
  const rowH = 30;
  const matrixY = 312;
  const matrixH = matrixTitleH + headH + result.M * rowH + 14;
  const resultsY = matrixY + matrixH + 26;
  const electedRows = Math.max(1, result.elected.length);
  const parityH = result.parityAdjustments.length > 0 ? 26 + result.parityAdjustments.length * 20 : 0;
  const resultsH = 40 + electedRows * 32 + parityH + 16;
  const footerY = resultsY + resultsH + 26;
  const H = footerY + 64;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(scale, scale);

  // Fondo
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, W, H);

  // Cabecera institucional
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, W, headerH);
  ctx.fillStyle = COLORS.blue;
  ctx.fillRect(0, headerH - 5, W, 5);
  ctx.fillStyle = COLORS.white;
  ctx.font = '700 30px Archivo, system-ui, sans-serif';
  ctx.fillText("D'HONDT CHILE", pad, 60);
  ctx.font = '600 13px "Reddit Sans", system-ui, sans-serif';
  ctx.fillStyle = '#B4C5FF';
  ctx.fillText('ACTA DE ESCRUTINIO SIMULADO · LEY 18.700, ART. 121', pad, 84);
  ctx.fillStyle = COLORS.white;
  ctx.font = '700 26px Archivo, system-ui, sans-serif';
  ctx.fillText(fitText(ctx, scenario.name, contentW), pad, 122);
  ctx.font = '500 12px "Spline Sans Mono", monospace';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(new Date().toLocaleString('es-CL'), W - pad - 190, 122);

  // KPIs
  const kpis = [
    { label: 'MAGNITUD', value: `M = ${result.M}`, detail: `${result.eligiblePacts} pactos hábiles` },
    { label: 'VOTOS VÁLIDOS', value: formatNumber(result.totalValid), detail: `Base de cocientes` },
    { label: 'CIFRA REPARTIDORA', value: formatNumber(result.cifra), detail: 'M-ésimo cociente', accent: COLORS.violet },
    { label: 'ESCAÑOS ASIGNADOS', value: `${result.winners.length}`, detail: result.unfilledSeats ? `${result.unfilledSeats} sin llenar` : 'Nómina completa', accent: COLORS.emerald },
    { label: 'NULOS / BLANCOS', value: formatNumber(result.nullVotes + result.blankVotes), detail: 'Excluidos del cálculo', accent: COLORS.danger },
  ];
  const gap = 12;
  const kpiW = (contentW - gap * (kpis.length - 1)) / kpis.length;
  kpis.forEach((kpi, index) => {
    const x = pad + index * (kpiW + gap);
    ctx.fillStyle = COLORS.white;
    roundRect(ctx, x, kpiY, kpiW, kpiH, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = kpi.accent ?? COLORS.muted;
    ctx.font = '600 10px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 14, kpiY + 22);
    ctx.fillStyle = kpi.accent ?? COLORS.ink;
    ctx.font = '700 24px "Spline Sans Mono", monospace';
    ctx.fillText(fitText(ctx, kpi.value, kpiW - 28), x + 14, kpiY + 52);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '400 10px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, kpi.detail, kpiW - 28), x + 14, kpiY + 72);
  });

  // Matriz de cocientes
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 20px Archivo, system-ui, sans-serif';
  ctx.fillText('Matriz de cocientes D’Hondt', pad, matrixY + 20);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 11px "Reddit Sans", system-ui, sans-serif';
  const legend = 'Verde: escaño asignado · Morado: Cifra Repartidora · Gris: excluido por umbral';
  ctx.fillText(legend, W - pad - ctx.measureText(legend).width, matrixY + 20);

  const tableY = matrixY + matrixTitleH;
  const divisorW = 74;
  const colW = (contentW - divisorW) / Math.max(1, result.pacts.length);
  ctx.fillStyle = COLORS.white;
  roundRect(ctx, pad, tableY, contentW, headH + result.M * rowH + 14, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.line;
  ctx.stroke();

  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(pad, tableY, contentW, headH);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '600 10px "Reddit Sans", system-ui, sans-serif';
  ctx.fillText('DIVISOR', pad + 12, tableY + 24);
  result.pacts.forEach((pact, index) => {
    const x = pad + divisorW + index * colW;
    ctx.fillStyle = safeColor(pact.color);
    ctx.fillRect(x + 8, tableY + 15, 8, 8);
    ctx.fillStyle = pact.excluded ? COLORS.muted : COLORS.ink;
    ctx.font = '600 10px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, pact.name, colW - 28), x + 21, tableY + 23);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 9px "Spline Sans Mono", monospace';
    ctx.fillText(`${formatNumber(pact.votes)} v.`, x + 8, tableY + 34);
  });

  result.quotientRows.forEach((row, rowIndex) => {
    const y = tableY + headH + rowIndex * rowH;
    if (rowIndex % 2 === 1) {
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(pad, y, contentW, rowH);
    }
    ctx.strokeStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(pad + contentW, y);
    ctx.stroke();
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 11px "Spline Sans Mono", monospace';
    ctx.fillText(`÷ ${row.divisor}`, pad + 14, y + 19);
    row.cells.forEach((cell, index) => {
      const x = pad + divisorW + index * colW;
      if (cell.excluded) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 10px "Spline Sans Mono", monospace';
        ctx.fillText('—', x + 10, y + 19);
        return;
      }
      if (cell.seat) {
        const isCifra = cell.seat === result.M;
        ctx.fillStyle = isCifra ? COLORS.violetTint : COLORS.emeraldTint;
        ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);
        ctx.fillStyle = isCifra ? COLORS.violet : COLORS.emerald;
        ctx.font = '600 10px "Spline Sans Mono", monospace';
        ctx.fillText(fitText(ctx, formatNumber(cell.value), colW - 42), x + 9, y + 19);
        ctx.font = '600 9px "Reddit Sans", system-ui, sans-serif';
        ctx.fillText(`#${cell.seat}`, x + colW - 26, y + 19);
      } else {
        ctx.fillStyle = COLORS.ink;
        ctx.font = '500 10px "Spline Sans Mono", monospace';
        ctx.fillText(fitText(ctx, formatNumber(cell.value), colW - 14), x + 9, y + 19);
      }
    });
  });

  // Nómina electa
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 20px Archivo, system-ui, sans-serif';
  ctx.fillText('Nómina de candidaturas electas', pad, resultsY + 20);
  const electedShare = result.totalValid > 0 ? result.elected.reduce((sum, c) => sum + c.votes, 0) / result.totalValid : 0;
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 11px "Reddit Sans", system-ui, sans-serif';
  const shareText = `${result.elected.length} electas · ${formatPercent(electedShare, 1)} de los votos válidos`;
  ctx.fillText(shareText, W - pad - ctx.measureText(shareText).width, resultsY + 20);

  let rowY = resultsY + 42;
  if (result.elected.length === 0) {
    ctx.fillStyle = COLORS.muted;
    ctx.font = '400 12px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText('Sin candidaturas electas con los datos actuales.', pad, rowY + 18);
  }
  result.elected.forEach((candidate) => {
    ctx.fillStyle = COLORS.white;
    roundRect(ctx, pad, rowY, contentW, 28, 7);
    ctx.fill();
    ctx.fillStyle = COLORS.emerald;
    ctx.font = '700 11px "Spline Sans Mono", monospace';
    ctx.fillText(`#${candidate.rank}`, pad + 12, rowY + 19);
    ctx.fillStyle = COLORS.ink;
    ctx.font = '600 12px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, candidate.name, 420), pad + 52, rowY + 19);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '400 10px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, `${candidate.partyName} · ${candidate.pactName}`, 440), pad + 480, rowY + 19);
    if (candidate.parityAdjusted) {
      ctx.fillStyle = COLORS.violet;
      ctx.font = '600 9px "Reddit Sans", system-ui, sans-serif';
      ctx.fillText('AJUSTE PARIDAD', pad + 930, rowY + 19);
    }
    ctx.fillStyle = COLORS.ink;
    ctx.font = '500 11px "Spline Sans Mono", monospace';
    const votesText = `${formatNumber(candidate.votes)} v.`;
    ctx.fillText(votesText, W - pad - ctx.measureText(votesText).width - 12, rowY + 19);
    rowY += 32;
  });

  if (result.parityAdjustments.length > 0) {
    ctx.fillStyle = COLORS.violet;
    ctx.font = '600 10px "Reddit Sans", system-ui, sans-serif';
    ctx.fillText('CORRECCIONES DE PARIDAD APLICADAS', pad, rowY + 14);
    rowY += 24;
    result.parityAdjustments.forEach((adjustment) => {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '400 10px "Reddit Sans", system-ui, sans-serif';
      ctx.fillText(
        fitText(ctx, `${adjustment.replacedName} → ${adjustment.addedName} (${adjustment.partyName})`, contentW),
        pad,
        rowY + 10,
      );
      rowY += 20;
    });
  }

  // Pie
  ctx.strokeStyle = COLORS.line;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(W - pad, footerY);
  ctx.stroke();
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 10px "Reddit Sans", system-ui, sans-serif';
  ctx.fillText(
    'Simulación didáctica. No constituye una proyección oficial ni un documento del Servicio Electoral de Chile.',
    pad,
    footerY + 22,
  );
  const mode =
    options.thresholdMode === 'none'
      ? 'Sin umbral'
      : options.thresholdMode === 'five'
        ? `Umbral ${options.thresholdPct}%`
        : `Umbral ${options.thresholdPct}% o bancada de ${options.benchSeats}`;
  const meta = `${mode} · ${options.parity ? 'Paridad activa' : 'Sin corrección de paridad'} · Cálculo local`;
  ctx.fillText(meta, W - pad - ctx.measureText(meta).width, footerY + 22);

  return canvas;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#2563EB';
}

/** Abre una ventana de impresión limpia; el navegador permite guardar como PDF. */
export function openPrintReport(result: ElectionResult, scenario: Scenario, options: SimOptions): boolean {
  const win = window.open('', '_blank', 'width=980,height=760');
  if (!win) return false;
  const electedRows = result.elected
    .map(
      (candidate) => `<tr>
        <td class="mono">#${candidate.rank}</td>
        <td><strong>${escapeHtml(candidate.name)}</strong>${candidate.parityAdjusted ? ' <span class="tag">Paridad</span>' : ''}</td>
        <td>${escapeHtml(candidate.partyName)}<br><span class="muted">${escapeHtml(candidate.pactName)}</span></td>
        <td class="mono right">${formatNumber(candidate.votes)}</td>
      </tr>`,
    )
    .join('');
  const matrixRows = result.quotientRows
    .map(
      (row) => `<tr>
        <td class="mono muted">÷ ${row.divisor}</td>
        ${row.cells
          .map((cell) => {
            if (cell.excluded) return '<td class="mono excluded">—</td>';
            const kind = cell.seat ? (cell.seat === result.M ? 'cifra' : 'winner') : '';
            return `<td class="mono ${kind}">${formatNumber(cell.value)}${cell.seat ? `<span class="seat">#${cell.seat}</span>` : ''}</td>`;
          })
          .join('')}
      </tr>`,
    )
    .join('');
  const pactHeaders = result.pacts
    .map(
      (pact) =>
        `<th><span class="dot" style="background:${safeColor(pact.color)}"></span>${escapeHtml(pact.name)}${pact.excluded ? ' <span class="excluded">(excluido)</span>' : ''}<br><span class="muted mono">${formatNumber(pact.votes)} v. · ${pact.seats} esc.</span></th>`,
    )
    .join('');
  const mode =
    options.thresholdMode === 'none'
      ? 'Sin umbral electoral'
      : options.thresholdMode === 'five'
        ? `Umbral legal ${options.thresholdPct}%`
        : `Umbral ${options.thresholdPct}% o bancada de ${options.benchSeats} escaños`;
  const parityNotes = result.parityAdjustments
    .map((adjustment) => `<li>${escapeHtml(adjustment.reason)}</li>`)
    .join('');

  win.document.write(`<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>Acta D'Hondt Chile · ${escapeHtml(scenario.name)}</title>
<style>
  :root { --ink:#1E293B; --muted:#475569; --line:#CBD5E1; --emerald:#059669; --violet:#7C3AED; --blue:#2563EB; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; color: var(--ink); font-family: "Helvetica Neue", Arial, sans-serif; font-size: 12px; }
  header { border-bottom: 5px solid var(--blue); padding-bottom: 16px; margin-bottom: 20px; }
  .brand { font-size: 26px; font-weight: 800; letter-spacing: -.6px; margin: 0; }
  .kicker { color: var(--blue); font-weight: 700; letter-spacing: 1.4px; font-size: 10px; text-transform: uppercase; margin: 4px 0 0; }
  h1 { font-size: 20px; margin: 14px 0 2px; }
  .muted { color: var(--muted); }
  .mono { font-family: "SFMono-Regular", Consolas, monospace; font-variant-numeric: tabular-nums; }
  .right { text-align: right; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0; }
  .kpi { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
  .kpi span { display: block; font-size: 9px; text-transform: uppercase; letter-spacing: .8px; color: var(--muted); font-weight: 700; }
  .kpi strong { display: block; font-family: monospace; font-size: 17px; margin-top: 4px; }
  h2 { font-size: 14px; margin: 22px 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid #E2E8F0; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #F1F5F9; font-size: 10px; }
  .winner { background: #D1FAE5; color: #065F46; font-weight: 700; }
  .cifra { background: #EDE9FE; color: #4C1D95; font-weight: 700; }
  .excluded { color: #94A3B8; }
  .seat { font-size: 9px; margin-left: 4px; }
  .dot { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-right: 4px; }
  .tag { background: #EDE9FE; color: #4C1D95; border-radius: 99px; padding: 1px 6px; font-size: 9px; font-weight: 700; }
  ul { margin: 6px 0 0; padding-left: 18px; color: var(--muted); }
  footer { margin-top: 26px; border-top: 1px solid var(--line); padding-top: 10px; color: var(--muted); font-size: 10px; }
  @page { size: A4; margin: 14mm; }
  @media print { body { padding: 0; } }
</style></head>
<body>
  <header>
    <p class="brand">D'HONDT CHILE</p>
    <p class="kicker">Acta de escrutinio simulado · Ley 18.700, Art. 121</p>
    <h1>${escapeHtml(scenario.name)}</h1>
    <div class="muted">Magnitud M = ${result.M} · ${mode} · ${options.parity ? 'Corrección de paridad activa' : 'Sin corrección de paridad'} · ${new Date().toLocaleString('es-CL')}</div>
  </header>
  <section class="kpis">
    <div class="kpi"><span>Votos válidos</span><strong>${formatNumber(result.totalValid)}</strong></div>
    <div class="kpi"><span>Cifra Repartidora</span><strong>${formatNumber(result.cifra)}</strong></div>
    <div class="kpi"><span>Escaños asignados</span><strong>${result.winners.length}</strong></div>
    <div class="kpi"><span>Nulos / blancos</span><strong>${formatNumber(result.nullVotes + result.blankVotes)}</strong></div>
  </section>
  <h2>Matriz de cocientes D'Hondt</h2>
  <table>
    <thead><tr><th>Divisor</th>${pactHeaders}</tr></thead>
    <tbody>${matrixRows}</tbody>
  </table>
  <h2>Nómina de candidaturas electas</h2>
  <table>
    <thead><tr><th>N°</th><th>Candidatura</th><th>Partido / Pacto</th><th class="right">Votos</th></tr></thead>
    <tbody>${electedRows || '<tr><td colspan="4" class="muted">Sin electos.</td></tr>'}</tbody>
  </table>
  ${parityNotes ? `<h2>Correcciones de paridad</h2><ul>${parityNotes}</ul>` : ''}
  <footer>
    Simulación didáctica de la Ley N° 18.700. No constituye una proyección oficial ni un documento del Servicio Electoral de Chile.
    Cálculo realizado localmente en el navegador.
  </footer>
  <script>window.onload = function () { window.focus(); window.print(); };</script>
</body></html>`);
  win.document.close();
  return true;
}
