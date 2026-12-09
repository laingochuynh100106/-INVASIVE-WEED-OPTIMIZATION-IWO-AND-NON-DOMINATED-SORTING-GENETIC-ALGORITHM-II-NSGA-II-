import React from 'react';
import { Play, SlidersHorizontal } from 'lucide-react';
import { ParetoChart } from '../components/ParetoChart';
import { ProgressBar } from '../components/ProgressBar';
import { ResultTable } from '../components/ResultTable';
import { resolveProblemDefinition } from '../problems/ProblemRegistry';
import {
  CustomProblemSpec,
  ExperimentConfig,
  ExperimentRecord,
  ProgressState,
  RunMode,
} from '../types/optimization';

interface AlgorithmRunnerProps {
  config: ExperimentConfig;
  customProblem: CustomProblemSpec;
  progress: ProgressState;
  latestRecord: ExperimentRecord | null;
  onChangeConfig: (next: ExperimentConfig) => void;
  onStartRun: () => void;
  onStopRun: () => void;
  onRerunSameSeed: () => void;
  onGoToProblemSettings: () => void;
}

export const AlgorithmRunner: React.FC<AlgorithmRunnerProps> = ({
  config,
  customProblem,
  progress,
  latestRecord,
  onChangeConfig,
  onStartRun,
  onStopRun,
  onRerunSameSeed,
  onGoToProblemSettings,
}) => {
  const problem = resolveProblemDefinition(config.problemId, customProblem);
  const isRunning = progress.status === 'running';

  return (
    <div className="space-y-6">
      {/* Bảng điều khiển nhanh thông số thực thi */}
      <section className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Trung tâm thực thi thuật toán IWO & NSGA-II
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Hai thuật toán sử dụng cùng bài toán, số biến, kích thước quần thể, số thế hệ, giới hạn biên và số lần chạy để đảm bảo công bằng.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToProblemSettings}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Đổi bài toán / Tham số chi tiết</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="runner-mode" className="block text-xs font-semibold text-slate-700">
              Chế độ thực nghiệm
            </label>
            <select
              id="runner-mode"
              value={config.runMode}
              disabled={isRunning}
              onChange={(e) => onChangeConfig({ ...config, runMode: e.target.value as RunMode })}
              className="input-field mt-1"
            >
              <option value="BOTH">Chạy cả hai để so sánh</option>
              <option value="IWO">Chạy riêng IWO</option>
              <option value="NSGA-II">Chạy riêng NSGA-II</option>
            </select>
          </div>

          <div>
            <label htmlFor="runner-runs" className="block text-xs font-semibold text-slate-700">
              Số lần thử nghiệm lặp
            </label>
            <input
              id="runner-runs"
              type="number"
              min={1}
              max={20}
              disabled={isRunning}
              value={config.numRuns}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  numRuns: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                })
              }
              className="input-field mt-1 font-mono tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="runner-seed" className="block text-xs font-semibold text-slate-700">
              Seed tái lập kết quả
            </label>
            <input
              id="runner-seed"
              type="number"
              disabled={isRunning}
              value={config.seed}
              onChange={(e) =>
                onChangeConfig({ ...config, seed: Number(e.target.value) || 1 })
              }
              className="input-field mt-1 font-mono tabular-nums"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={onStartRun}
              disabled={isRunning}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300 whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>{isRunning ? 'Đang xử lý...' : 'Thực thi ngay'}</span>
            </button>
          </div>
        </div>

        {/* Tóm tắt cấu hình đồng bộ */}
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:grid-cols-5">
          <div>
            <span className="text-slate-500">Bài toán:</span>
            <div className="font-semibold text-slate-900 truncate">{problem.shortName}</div>
          </div>
          <div>
            <span className="text-slate-500">Số biến / Mục tiêu:</span>
            <div className="font-mono font-semibold text-slate-900 tabular-nums">
              {config.numVariables} / {config.numObjectives}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Quần thể:</span>
            <div className="font-mono font-semibold text-slate-900 tabular-nums">
              {config.populationSize}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Số thế hệ:</span>
            <div className="font-mono font-semibold text-slate-900 tabular-nums">
              {config.generations}
            </div>
          </div>
          <div>
            <span className="text-slate-500">IWO σ / NSGA-II p_c:</span>
            <div className="font-mono font-semibold text-slate-900 tabular-nums">
              {config.iwoParams.initialSigma} / {config.nsgaParams.crossoverProb}
            </div>
          </div>
        </div>
      </section>

      <ProgressBar
        progress={progress}
        onStart={onStartRun}
        onStop={onStopRun}
        onRerunSameSeed={onRerunSameSeed}
        canRun={!isRunning}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-5">
          <ResultTable record={latestRecord} />
        </div>
        <div className="xl:col-span-7">
          <ParetoChart record={latestRecord} />
        </div>
      </div>
    </div>
  );
};
