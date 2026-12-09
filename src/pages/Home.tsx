import React from 'react';
import { AutoAnalysisCard } from '../components/AutoAnalysisCard';
import { ComparisonChart } from '../components/ComparisonChart';
import { ParetoChart } from '../components/ParetoChart';
import { ProblemConfigPanel } from '../components/ProblemConfigPanel';
import { ProgressBar } from '../components/ProgressBar';
import { ResultTable } from '../components/ResultTable';
import {
  CustomProblemSpec,
  ExperimentConfig,
  ExperimentRecord,
  ProgressState,
} from '../types/optimization';

interface HomeProps {
  config: ExperimentConfig;
  customProblem: CustomProblemSpec;
  progress: ProgressState;
  latestRecord: ExperimentRecord | null;
  savedNotice: boolean;
  onSelectProblem: (problemId: string) => void;
  onChangeConfig: (next: ExperimentConfig) => void;
  onSaveConfig: () => void;
  onResetDefault: () => void;
  onStartRun: () => void;
  onStopRun: () => void;
  onRerunSameSeed: () => void;
  onNavigateCustomBuilder: () => void;
}

export const Home: React.FC<HomeProps> = ({
  config,
  customProblem,
  progress,
  latestRecord,
  savedNotice,
  onSelectProblem,
  onChangeConfig,
  onSaveConfig,
  onResetDefault,
  onStartRun,
  onStopRun,
  onRerunSameSeed,
  onNavigateCustomBuilder,
}) => {
  const isRunning = progress.status === 'running';

  return (
    <div className="space-y-6">
      {/* 1. Thiết lập bài toán & Tham số */}
      <ProblemConfigPanel
        config={config}
        customProblem={customProblem}
        onSelectProblem={onSelectProblem}
        onChangeConfig={onChangeConfig}
        onSaveConfig={onSaveConfig}
        onResetDefault={onResetDefault}
        onStartRun={onStartRun}
        onNavigateCustomBuilder={onNavigateCustomBuilder}
        isRunning={isRunning}
        savedNotice={savedNotice}
      />

      {/* 2. Tiến trình chạy thực tế */}
      <ProgressBar
        progress={progress}
        onStart={onStartRun}
        onStop={onStopRun}
        onRerunSameSeed={onRerunSameSeed}
        canRun={!isRunning}
      />

      {/* 3. Bảng kết quả so sánh & Biểu đồ Pareto Front */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-5">
          <ResultTable record={latestRecord} />
        </div>
        <div className="xl:col-span-7">
          <ParetoChart record={latestRecord} />
        </div>
      </div>

      {/* 4. Các biểu đồ so sánh chi tiết */}
      <ComparisonChart record={latestRecord} />

      {/* 5. Nhận xét tự động */}
      <AutoAnalysisCard record={latestRecord} />
    </div>
  );
};
