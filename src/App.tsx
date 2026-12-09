import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { AlgorithmRunner } from './pages/AlgorithmRunner';
import { Comparison } from './pages/Comparison';
import { History } from './pages/History';
import { Home } from './pages/Home';
import { Introduction } from './pages/Introduction';
import { ProblemSettings } from './pages/ProblemSettings';
import { Report } from './pages/Report';
import {
  createDefaultConfigForProblem,
  resolveProblemDefinition,
} from './problems/ProblemRegistry';
import {
  CustomProblemSpec,
  ExperimentConfig,
  ExperimentRecord,
  NavigationTab,
  ProgressState,
} from './types/optimization';
import { executeExperimentSync } from './utils/RunnerEngine';
import {
  addExperimentToHistory,
  clearExperimentHistory,
  deleteExperimentFromHistory,
  loadCustomProblem,
  loadExperimentHistory,
  loadSavedUserConfig,
  saveCustomProblem,
  saveUserConfig,
} from './utils/Storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [customProblem, setCustomProblem] = useState<CustomProblemSpec>(() => loadCustomProblem());
  const [config, setConfig] = useState<ExperimentConfig>(() => {
    const saved = loadSavedUserConfig();
    return saved ?? createDefaultConfigForProblem('ZDT1', loadCustomProblem());
  });

  const [history, setHistory] = useState<ExperimentRecord[]>(() => loadExperimentHistory());
  const [latestRecord, setLatestRecord] = useState<ExperimentRecord | null>(() => {
    const h = loadExperimentHistory();
    return h[0] ?? null;
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const activeProblem = useMemo(
    () => resolveProblemDefinition(config.problemId, customProblem),
    [config.problemId, customProblem]
  );

  const [progress, setProgress] = useState<ProgressState>({
    status: 'idle',
    currentAlgorithm: null,
    problemName: activeProblem.name,
    currentRun: 0,
    totalRuns: config.numRuns,
    currentGeneration: 0,
    totalGenerations: config.generations,
    percent: 0,
    elapsedMs: 0,
  });

  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleSelectProblem = useCallback(
    (problemId: string) => {
      const defaults = createDefaultConfigForProblem(problemId, customProblem);
      setConfig((prev) => ({
        ...defaults,
        numRuns: prev.numRuns,
        seed: prev.seed,
        runMode: prev.runMode,
        iwoParams: prev.iwoParams,
        nsgaParams: {
          ...prev.nsgaParams,
          mutationProb: defaults.nsgaParams.mutationProb,
        },
      }));
      const nextProb = resolveProblemDefinition(problemId, customProblem);
      setProgress((p) => ({
        ...p,
        problemName: nextProb.name,
        totalGenerations: defaults.generations,
      }));
    },
    [customProblem]
  );

  const handleResetDefault = useCallback(() => {
    const defaults = createDefaultConfigForProblem(config.problemId, customProblem);
    setConfig(defaults);
  }, [config.problemId, customProblem]);

  const handleSaveConfig = useCallback(() => {
    saveUserConfig(config);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }, [config]);

  const handleChangeCustomProblem = useCallback((next: CustomProblemSpec) => {
    setCustomProblem(next);
    saveCustomProblem(next);
  }, []);

  const handleApplyCustomProblem = useCallback(() => {
    saveCustomProblem(customProblem);
    const defaults = createDefaultConfigForProblem('CUSTOM', customProblem);
    setConfig((prev) => ({
      ...defaults,
      populationSize: prev.populationSize,
      generations: prev.generations,
      numRuns: prev.numRuns,
      seed: prev.seed,
      runMode: prev.runMode,
      iwoParams: prev.iwoParams,
      nsgaParams: {
        ...prev.nsgaParams,
        mutationProb: defaults.nsgaParams.mutationProb,
      },
    }));
    setActiveTab('home');
  }, [customProblem]);

  const runExperiment = useCallback(
    (overrideConfig?: ExperimentConfig) => {
      const targetConfig: ExperimentConfig = {
        ...(overrideConfig ?? config),
        customProblem:
          (overrideConfig ?? config).problemId === 'CUSTOM' ? customProblem : undefined,
      };
      const prob = resolveProblemDefinition(targetConfig.problemId, customProblem);

      workerRef.current?.terminate();
      setProgress({
        status: 'running',
        currentAlgorithm: targetConfig.runMode === 'NSGA-II' ? 'NSGA-II' : 'IWO',
        problemName: prob.name,
        currentRun: 1,
        totalRuns: targetConfig.numRuns,
        currentGeneration: 0,
        totalGenerations: targetConfig.generations,
        percent: 0,
        elapsedMs: 0,
      });

      const handleSuccess = (record: ExperimentRecord, stopped: boolean) => {
        setLatestRecord(record);
        const nextHistory = addExperimentToHistory(record);
        setHistory(nextHistory);
        const finalRuntime =
          (record.iwoStats?.runs.reduce((s, r) => s + r.runtimeMs, 0) ?? 0) +
          (record.nsgaStats?.runs.reduce((s, r) => s + r.runtimeMs, 0) ?? 0);

        setProgress((prev) => ({
          ...prev,
          status: stopped ? 'stopped' : 'completed',
          percent: stopped ? prev.percent : 100,
          currentGeneration: stopped ? prev.currentGeneration : targetConfig.generations,
          elapsedMs: finalRuntime || prev.elapsedMs,
        }));
      };

      try {
        const worker = new Worker(new URL('./workers/optimizer.worker.ts', import.meta.url), {
          type: 'module',
        });
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent) => {
          const { type, payload } = event.data;
          if (type === 'PROGRESS') {
            setProgress(payload as ProgressState);
          } else if (type === 'COMPLETED') {
            handleSuccess(payload as ExperimentRecord, false);
            worker.terminate();
            workerRef.current = null;
          } else if (type === 'STOPPED') {
            handleSuccess(payload as ExperimentRecord, true);
            worker.terminate();
            workerRef.current = null;
          } else if (type === 'ERROR') {
            setProgress((p) => ({
              ...p,
              status: 'failed',
              errorMessage: String(payload),
            }));
            worker.terminate();
            workerRef.current = null;
          }
        };

        worker.onerror = (err) => {
          setProgress((p) => ({
            ...p,
            status: 'failed',
            errorMessage: err.message || 'Lỗi Web Worker khi chạy thuật toán.',
          }));
          worker.terminate();
          workerRef.current = null;
        };

        worker.postMessage({ type: 'START', payload: targetConfig });
      } catch {
        // Fallback đồng bộ nếu trình duyệt không hỗ trợ Worker
        const res = executeExperimentSync({
          config: targetConfig,
          onProgress: (p) => setProgress(p),
        });
        handleSuccess(res.record, res.stopped);
      }
    },
    [config, customProblem]
  );

  const handleStopRun = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'STOP' });
    }
  }, []);

  const handleRerunConfig = useCallback(
    (oldConfig: ExperimentConfig) => {
      setConfig(oldConfig);
      if (oldConfig.customProblem) {
        setCustomProblem(oldConfig.customProblem);
      }
      setActiveTab('runner');
      runExperiment(oldConfig);
    },
    [runExperiment]
  );

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory(deleteExperimentFromHistory(id));
  }, []);

  const handleClearHistory = useCallback(() => {
    clearExperimentHistory();
    setHistory([]);
  }, []);

  return (
    <Dashboard
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      historyCount={history.length}
      activeProblemName={activeProblem.name}
      mobileMenuOpen={mobileMenuOpen}
      onSetMobileMenuOpen={setMobileMenuOpen}
    >
      {activeTab === 'home' && (
        <Home
          config={config}
          customProblem={customProblem}
          progress={progress}
          latestRecord={latestRecord}
          savedNotice={savedNotice}
          onSelectProblem={handleSelectProblem}
          onChangeConfig={setConfig}
          onSaveConfig={handleSaveConfig}
          onResetDefault={handleResetDefault}
          onStartRun={() => runExperiment()}
          onStopRun={handleStopRun}
          onRerunSameSeed={() => runExperiment()}
          onNavigateCustomBuilder={() => setActiveTab('problem')}
        />
      )}

      {activeTab === 'intro' && <Introduction />}

      {activeTab === 'problem' && (
        <ProblemSettings
          config={config}
          customProblem={customProblem}
          savedNotice={savedNotice}
          isRunning={progress.status === 'running'}
          onSelectProblem={handleSelectProblem}
          onChangeConfig={setConfig}
          onChangeCustomProblem={handleChangeCustomProblem}
          onApplyCustomProblem={handleApplyCustomProblem}
          onSaveConfig={handleSaveConfig}
          onResetDefault={handleResetDefault}
          onStartRun={() => {
            setActiveTab('runner');
            runExperiment();
          }}
        />
      )}

      {activeTab === 'runner' && (
        <AlgorithmRunner
          config={config}
          customProblem={customProblem}
          progress={progress}
          latestRecord={latestRecord}
          onChangeConfig={setConfig}
          onStartRun={() => runExperiment()}
          onStopRun={handleStopRun}
          onRerunSameSeed={() => runExperiment()}
          onGoToProblemSettings={() => setActiveTab('problem')}
        />
      )}

      {activeTab === 'comparison' && (
        <Comparison
          record={latestRecord}
          onGoToRunner={() => setActiveTab('runner')}
        />
      )}

      {activeTab === 'history' && (
        <History
          history={history}
          onDeleteRun={handleDeleteHistory}
          onClearHistory={handleClearHistory}
          onRerunConfig={handleRerunConfig}
          onLoadIntoView={(rec) => {
            setLatestRecord(rec);
            setActiveTab('comparison');
          }}
        />
      )}

      {activeTab === 'report' && (
        <Report
          record={latestRecord}
          onGoToRunner={() => setActiveTab('runner')}
        />
      )}
    </Dashboard>
  );
}
