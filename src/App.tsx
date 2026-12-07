import { useEffect, useMemo, useState } from 'react';
import { Calculator, FolderDown, GraduationCap, Scale, TrendingUp } from 'lucide-react';
import type { Scenario, SimOptions } from './types';
import { DEFAULT_OPTIONS, PRESETS, cloneScenario } from './data/presets';
import { computeElection, computeMarginal } from './lib/dhondt';
import { loadPersisted, persist } from './lib/scenario';
import { cn } from './components/ui';
import { LearnModule } from './components/learn/LearnModule';
import { SimulatorModule } from './components/simulator/SimulatorModule';
import { StrategyModule } from './components/strategy/StrategyModule';
import { ResourcesModule } from './components/resources/ResourcesModule';
import { MethodologyModule } from './components/methodology/MethodologyModule';

type TabId = 'aprende' | 'simulador' | 'estrategia' | 'recursos' | 'metodologia';

const TABS: { id: TabId; label: string; icon: typeof GraduationCap }[] = [
  { id: 'aprende', label: 'Aprende', icon: GraduationCap },
  { id: 'simulador', label: 'Simulador', icon: Calculator },
  { id: 'estrategia', label: 'Estrategia', icon: TrendingUp },
  { id: 'recursos', label: 'Recursos', icon: FolderDown },
  { id: 'metodologia', label: 'Metodología', icon: Scale },
];

function tabFromHash(hash: string): TabId {
  const clean = hash.replace('#', '').toLowerCase();
  if (clean === 'aprende' || clean === 'simulador' || clean === 'estrategia' || clean === 'recursos' || clean === 'metodologia') {
    return clean;
  }
  return 'simulador';
}

export default function App() {
  const [persisted] = useState(loadPersisted);
  const [scenario, setScenario] = useState<Scenario>(
    () => persisted?.scenario ?? cloneScenario(PRESETS.d10.scenario),
  );
  const [options, setOptions] = useState<SimOptions>(() => persisted?.options ?? DEFAULT_OPTIONS);
  const [tab, setTab] = useState<TabId>(() => tabFromHash(window.location.hash));

  useEffect(() => {
    persist(scenario, options);
  }, [scenario, options]);

  useEffect(() => {
    const onHashChange = () => setTab(tabFromHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectTab = (id: TabId) => {
    setTab(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  const result = useMemo(() => computeElection(scenario, options), [scenario, options]);
  const marginal = useMemo(
    () => (tab === 'estrategia' ? computeMarginal(scenario, options) : []),
    [tab, scenario, options],
  );

  const loadPreset = (key: string) => {
    const preset = PRESETS[key];
    if (!preset) return;
    setScenario(cloneScenario(preset.scenario));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink font-display text-base font-bold text-white">
                D’
              </span>
              <div className="flex flex-col">
                <span className="font-display text-base font-bold leading-none tracking-tight text-ink">D’Hondt Chile</span>
                <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Ley 18.700 · Art. 121</span>
              </div>
            </div>
            <span className="hidden rounded-full border border-line bg-white px-2.5 py-1 font-mono text-[9px] text-muted sm:inline-flex md:hidden">
              Cálculo local
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Módulos de la plataforma"
            className="flex w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 md:w-auto"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
              event.preventDefault();
              const index = TABS.findIndex((item) => item.id === tab);
              const next = event.key === 'ArrowRight' ? (index + 1) % TABS.length : (index - 1 + TABS.length) % TABS.length;
              selectTab(TABS[next].id);
              document.getElementById(`tab-${TABS[next].id}`)?.focus();
            }}
          >
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${item.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectTab(item.id)}
                  className={cn(
                    'inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-150 md:flex-none md:px-4',
                    active ? 'bg-ink text-white' : 'text-muted hover:bg-sand-100 hover:text-ink',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 md:px-6 md:py-8">
        {TABS.map(({ id }) => (
          <div
            key={id}
            id={`panel-${id}`}
            role="tabpanel"
            aria-labelledby={`tab-${id}`}
            hidden={tab !== id}
            className={tab === id ? 'animate-rise' : undefined}
          >
            {id === 'aprende' ? <LearnModule /> : null}
            {id === 'simulador' ? (
              <SimulatorModule
                scenario={scenario}
                options={options}
                result={result}
                onChangeScenario={setScenario}
                onChangeOptions={setOptions}
                onLoadPreset={loadPreset}
                onOpenResources={() => selectTab('recursos')}
              />
            ) : null}
            {id === 'estrategia' ? (
              <StrategyModule
                scenario={scenario}
                result={result}
                marginal={marginal}
                onGoToSimulator={() => selectTab('simulador')}
              />
            ) : null}
            {id === 'recursos' ? (
              <ResourcesModule
                scenario={scenario}
                options={options}
                result={result}
                onChangeScenario={setScenario}
                onChangeOptions={setOptions}
              />
            ) : null}
            {id === 'metodologia' ? <MethodologyModule /> : null}
          </div>
        ))}
      </main>

      <footer className="border-t border-line/80 py-6">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-muted md:px-6">
          <span>D’Hondt Chile · Referencia Ley N° 18.700, Art. 121 · Herramienta educativa independiente</span>
          <span className="font-mono text-[10px]">Cálculo 100% local · sin servidores</span>
        </div>
      </footer>
    </div>
  );
}
