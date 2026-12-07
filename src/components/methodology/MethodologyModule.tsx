import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Database,
  ExternalLink,
  FolderDown,
  Gavel,
  History,
  Landmark,
  Layers,
  MousePointerClick,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
  Vote,
} from 'lucide-react';
import { Badge, Card, SectionHeading } from '../ui';
import { REAL_RESULTS_STATS } from '../../data/realResults';
import { formatNumber } from '../../lib/format';

const STEPS = [
  {
    title: 'Base de cálculo',
    body: 'Se suman solo los votos válidamente emitidos a candidaturas. Los votos nulos y en blanco se informan, pero se excluyen del denominador y de la matriz de cocientes.',
    icon: Vote,
    tone: 'text-brand',
  },
  {
    title: '1° Nivel · Pactos',
    body: 'Cada pacto suma los votos de sus candidaturas y compite con los divisores 1, 2, 3… M. Los M cocientes más altos se llevan los escaños del distrito o circunscripción. El M-ésimo cociente ganador es la Cifra Repartidora.',
    icon: Layers,
    tone: 'text-cifra',
  },
  {
    title: '2° Nivel · Partidos',
    body: 'Los escaños obtenidos por cada pacto se reparten internamente entre sus partidos y subpactos aplicando otra vez D’Hondt, ahora sobre los votos de cada partido.',
    icon: Users,
    tone: 'text-brand',
  },
  {
    title: '3° Nivel · Candidaturas',
    body: 'Dentro de cada partido con escaños resultan electas las candidaturas con mayor votación preferencial individual. Así se construye la nómina final.',
    icon: CheckCircle2,
    tone: 'text-elected',
  },
  {
    title: 'Análisis marginal',
    body: 'Para cada pacto se busca por búsqueda binaria el mínimo de votos adicionales que cambia la repartición a su favor, y se identifica al pacto que perdería el escaño.',
    icon: TrendingUp,
    tone: 'text-brand',
  },
  {
    title: 'Proyección de escenarios',
    body: 'Un resultado oficial puede recargarse con la magnitud de la próxima elección (2029 en diputados) y editarse como escenario: votos por pacto y candidatura, umbral, paridad y análisis marginal. Es una proyección mecánica, no un pronóstico.',
    icon: TrendingUp,
    tone: 'text-cifra',
  },
];

const LAWS = [
  {
    norm: 'Constitución Política, arts. 47 y 49',
    topic: 'Composición del Congreso',
    detail: 'Cámara de Diputados de 155 miembros y Senado de 50 miembros, con la renovación que corresponde a cada cámara.',
  },
  {
    norm: 'Ley N° 18.700, art. 121',
    topic: 'Método D’Hondt',
    detail: 'Cocientes por división sucesiva, Cifra Repartidora y asignación de escaños a pactos, subpactos y candidaturas.',
  },
  {
    norm: 'Ley N° 18.700, art. 188',
    topic: 'Distritos',
    detail: 'Define los 28 distritos electorales que eligen a las 155 diputadas y diputados.',
  },
  {
    norm: 'Ley N° 18.700, art. 189',
    topic: 'Actualización de escaños',
    detail: 'Los 155 escaños se redistribuyen entre distritos según el último censo. La Resolución O-129/2026 del SERVEL fija la asignación que rige desde 2029.',
  },
  {
    norm: 'Ley N° 18.700, art. 190',
    topic: 'Circunscripciones',
    detail: 'Define las 16 circunscripciones senatoriales, una por región, con magnitudes de 2, 3 o 5 senadores.',
  },
  {
    norm: 'Ley N° 20.840 (2015)',
    topic: 'Reforma proporcional',
    detail: 'Sustituyó el sistema binominal por un sistema proporcional inclusivo y creó la arquitectura actual de distritos y circunscripciones.',
  },
];

const USAGE = [
  {
    title: 'Aprende',
    body: 'Recorre el algoritmo escaño por escaño, observa la matriz y revisa los tres niveles del procedimiento legal.',
    icon: BookOpen,
  },
  {
    title: 'Simulador',
    body: 'Elige un distrito o circunscripción, carga un ejemplo o datos oficiales, y ajusta M, votos, pactos, partidos y candidaturas.',
    icon: Calculator,
  },
  {
    title: 'Estrategia',
    body: 'Compara listas separadas versus unificadas, explora el efecto arrastre, el umbral efectivo y los votos que faltan para el siguiente escaño.',
    icon: TrendingUp,
  },
  {
    title: 'Recursos',
    body: 'Exporta el escenario en JSON o CSV, descarga el acta en PNG o imprímela en PDF.',
    icon: FolderDown,
  },
];

const LIMITATIONS = [
  'Es una herramienta didáctica y de análisis: no reemplaza el escrutinio oficial del SERVEL ni la calificación del TRICEL.',
  'El umbral del 5% se simula a nivel del distrito/circunscripción. En la ley chilena se mide a nivel nacional y la cláusula de bancada exige 8 parlamentarios.',
  'La corrección de paridad es una aproximación posterior a la asignación; no replica el mecanismo legal completo de composición paritaria de listas.',
  'Las planillas oficiales de candidaturas no informan género, por lo que la corrección de paridad no se aplica automáticamente a los datos reales.',
  'Las magnitudes de 2029 aplican desde esa elección. Un resultado histórico debe simularse con su M original.',
  'Los empates de cocientes se resuelven de forma determinista según el orden de las listas.',
  'Una proyección mecánica (mismos votos, nueva magnitud) no es un pronóstico electoral: no incorpora cambios de participación, nuevos candidatos ni tendencias.',
];

export function MethodologyModule() {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        eyebrow={
          <Badge tone="blue">
            <Scale className="h-3 w-3" /> Metodología y marco legal
          </Badge>
        }
        title="Cómo funciona D’Hondt Chile"
        description="Una plataforma cívica para aprender, simular y analizar la repartición proporcional de escaños en Chile, construida sobre la Ley N° 18.700 y resultados electorales oficiales."
      />

      <Card className="flex flex-col gap-4 overflow-hidden !p-0">
        <div className="grid gap-0 md:grid-cols-12">
          <div className="flex flex-col gap-3 bg-ink p-6 text-white md:col-span-7 md:p-8">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B4C5FF]">Descripción de la app</span>
            <h2 className="font-display text-xl font-bold tracking-tight text-white md:text-2xl">
              Del voto al escaño, con las reglas y los datos a la vista.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate-200">
              D’Hondt Chile es un simulador interactivo del sistema de representación proporcional chileno.
              Encadena los tres niveles legales de asignación, permite manipular escenarios en tiempo real y conecta
              cada resultado con el análisis estratégico: unidad de listas, arrastre, umbral efectivo y votos marginales.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              Toda la matemática se ejecuta en el navegador. No hay servidores, cuentas ni envío de datos: el escenario
              se guarda localmente y puede exportarse como JSON, CSV, PNG o PDF.
            </p>
            <div className="mt-1 flex flex-wrap gap-2 font-mono text-[10px] text-slate-200">
              <span className="rounded-full border border-white/20 px-2.5 py-1">28 distritos</span>
              <span className="rounded-full border border-white/20 px-2.5 py-1">16 circunscripciones</span>
              <span className="rounded-full border border-white/20 px-2.5 py-1">155 + 50 escaños</span>
              <span className="rounded-full border border-white/20 px-2.5 py-1">100% cliente</span>
            </div>
          </div>
          <div className="flex flex-col justify-center gap-3 bg-sand-50 p-6 md:col-span-5 md:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-elected" /> Principios de diseño
            </div>
            {[
              'Cálculo determinista y auditable',
              'Datos oficiales citados por fuente',
              'Supuestos legales explicitados',
              'Sin datos personales',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-elected" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-semibold text-ink">Metodología de cálculo</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            El motor reproduce el procedimiento jerárquico del artículo 121 sobre los votos válidamente emitidos.
            Estos son los pasos exactos:
          </p>
          <ol className="flex flex-col gap-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex gap-3 rounded-xl border border-line bg-sand-50 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white font-mono text-[11px] font-semibold text-ink ring-1 ring-line">
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Icon className={`h-3.5 w-3.5 ${step.tone}`} /> {step.title}
                    </span>
                    <p className="text-[11px] leading-relaxed text-muted">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="rounded-xl border border-cifra/20 bg-cifra-tint/40 p-3.5 font-mono text-[11px] leading-relaxed text-cifra-ink">
            Cifra Repartidora = M-ésimo cociente mayor<br />
            Umbral efectivo Lijphart ≈ 75% ÷ (M + 1)
          </div>
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-cifra" />
            <h2 className="font-display text-lg font-semibold text-ink">Marco legal</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            La app implementa el procedimiento de la normativa electoral chilena vigente. Estas son las disposiciones
            que sostienen el cálculo:
          </p>
          <div className="flex flex-col gap-2">
            {LAWS.map((law) => (
              <div key={law.norm} className="flex flex-col gap-0.5 rounded-xl border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-ink">{law.norm}</span>
                  <Badge tone="sand" className="!px-1.5 !py-0.5 !text-[9px]">{law.topic}</Badge>
                </div>
                <p className="text-[10px] leading-relaxed text-muted">{law.detail}</p>
              </div>
            ))}
          </div>
          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
            <Landmark className="mt-0.5 h-3 w-3 shrink-0" />
            Textos legales disponibles en LeyChile / Biblioteca del Congreso Nacional (bcn.cl). Se citan las disposiciones
            que gobiernan el cálculo y la división territorial; existe normativa complementaria de procedimiento electoral.
          </p>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <MousePointerClick className="h-5 w-5 text-brand" />
          <h2 className="font-display text-lg font-semibold text-ink">Cómo usar la plataforma</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {USAGE.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex flex-col gap-2 rounded-xl border border-line bg-sand-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand ring-1 ring-line">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-[10px] text-muted">0{index + 1}</span>
                </div>
                <span className="font-display text-sm font-semibold text-ink">{item.title}</span>
                <p className="text-[11px] leading-relaxed text-muted">{item.body}</p>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand/20 bg-brand-tint/30 px-4 py-3 text-[11px] text-brand-ink">
          <ArrowRight className="h-3.5 w-3.5" />
          Sugerencia: parte en <strong>Aprende</strong>, carga un territorio real en <strong>Simulador</strong>, explora
          un pilar en <strong>Estrategia</strong> y cierra exportando el acta en <strong>Recursos</strong>.
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-semibold text-ink">Datos y fuentes</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            La plataforma trabaja con información pública oficial. Cada escenario declara de dónde proviene y las
            magnitudes territoriales se actualizan con la última resolución del SERVEL.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-line bg-sand-50 p-2.5">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">Territorios</span>
              <span className="font-mono text-base font-semibold text-ink">{REAL_RESULTS_STATS.territories}</span>
            </div>
            <div className="rounded-lg border border-line bg-sand-50 p-2.5">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">Resultados</span>
              <span className="font-mono text-base font-semibold text-ink">{REAL_RESULTS_STATS.datasets}</span>
            </div>
            <div className="rounded-lg border border-line bg-sand-50 p-2.5">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">Candidaturas</span>
              <span className="font-mono text-base font-semibold text-ink">{formatNumber(REAL_RESULTS_STATS.candidates)}</span>
            </div>
          </div>
          <p className="text-[10px] text-muted">
            Datos oficiales de {REAL_RESULTS_STATS.years.join(' y ')} agregados a nivel de candidatura: 28 distritos y 16
            circunscripciones.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="https://tribunalcalificador.cl/resultados_de_elecciones/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-xs transition-colors hover:bg-sand-50"
            >
              <span>
                <strong className="block text-ink">TRICEL · Resultados oficiales</strong>
                <span className="text-[10px] text-muted">Diputados 2025 (28 distritos) · Senadores 2025 y 2021</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
            </a>
            <a
              href="https://www.servel.cl/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-xs transition-colors hover:bg-sand-50"
            >
              <span>
                <strong className="block text-ink">SERVEL · Administración electoral</strong>
                <span className="text-[10px] text-muted">Magnitudes 2029 (Resolución O-129/2026) y datos electorales</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
            </a>
            <a
              href="https://www.bcn.cl/leychile"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-xs transition-colors hover:bg-sand-50"
            >
              <span>
                <strong className="block text-ink">BCN · LeyChile</strong>
                <span className="text-[10px] text-muted">Texto vigente de la Ley 18.700 y la Ley 20.840</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
            </a>
          </div>
          <div className="flex items-start gap-1.5 rounded-lg border border-line bg-sand-50 p-3 text-[10px] leading-relaxed text-muted">
            <History className="mt-0.5 h-3 w-3 shrink-0" />
            Los resultados oficiales son los calificados por el TRICEL. Los datos se agregan a nivel de candidatura;
            no se incluye información de mesas ni de votantes.
          </div>
        </Card>

        <Card className="flex flex-col gap-4 border-danger/20 bg-danger-tint/20">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-danger" />
            <h2 className="font-display text-lg font-semibold text-ink">Alcance y limitaciones</h2>
          </div>
          <ul className="flex flex-col gap-2">
            {LIMITATIONS.map((item) => (
              <li key={item} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-danger" />
                {item}
              </li>
            ))}
          </ul>
          <p className="rounded-lg border border-danger/20 bg-white/60 p-3 text-[10px] leading-relaxed text-danger-ink">
            Herramienta educativa independiente. No constituye una proyección oficial ni un documento del SERVEL o del
            TRICEL. Los resultados electorales oficiales son siempre los publicados por la autoridad electoral.
          </p>
        </Card>
      </div>
    </div>
  );
}
