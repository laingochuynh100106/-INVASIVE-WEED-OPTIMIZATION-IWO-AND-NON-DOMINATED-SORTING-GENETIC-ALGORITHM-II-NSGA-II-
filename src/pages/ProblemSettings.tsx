import React from 'react';
import { CustomProblemForm } from '../components/CustomProblemForm';
import { ProblemConfigPanel } from '../components/ProblemConfigPanel';
import { PROBLEM_GROUPS } from '../problems/ProblemRegistry';
import { CustomProblemSpec, ExperimentConfig } from '../types/optimization';

interface ProblemSettingsProps {
  config: ExperimentConfig;
  customProblem: CustomProblemSpec;
  savedNotice: boolean;
  isRunning: boolean;
  onSelectProblem: (problemId: string) => void;
  onChangeConfig: (next: ExperimentConfig) => void;
  onChangeCustomProblem: (next: CustomProblemSpec) => void;
  onApplyCustomProblem: () => void;
  onSaveConfig: () => void;
  onResetDefault: () => void;
  onStartRun: () => void;
}

export const ProblemSettings: React.FC<ProblemSettingsProps> = ({
  config,
  customProblem,
  savedNotice,
  isRunning,
  onSelectProblem,
  onChangeConfig,
  onChangeCustomProblem,
  onApplyCustomProblem,
  onSaveConfig,
  onResetDefault,
  onStartRun,
}) => {
  return (
    <div className="space-y-6">
      {/* Bảng chọn nhanh toàn bộ danh sách bài toán theo 3 nhóm chuẩn */}
      <section className="surface-card p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Thư viện các bài toán tối ưu đa mục tiêu
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Nhấp vào bất kỳ bài toán nào dưới đây để tự động nạp công thức chuẩn, giới hạn biến và thông số mặc định tương ứng.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {PROBLEM_GROUPS.map((group) => (
            <div key={group.label} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                {group.label}
              </div>
              <div className="space-y-1.5">
                {group.problems.map((p) => {
                  const selected = config.problemId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProblem(p.id)}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
                      }`}
                    >
                      <div className="font-semibold">{p.name}</div>
                      <div
                        className={`mt-0.5 text-[11px] ${
                          selected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {p.defaultVariables} biến · {p.defaultObjectives} mục tiêu · Độ khó: {p.difficulty}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trình tạo bài toán tùy chỉnh */}
      <CustomProblemForm
        spec={customProblem}
        onChangeSpec={onChangeCustomProblem}
        onApplyAndSelect={onApplyCustomProblem}
      />

      {/* Cấu hình thông số chi tiết */}
      <ProblemConfigPanel
        config={config}
        customProblem={customProblem}
        onSelectProblem={onSelectProblem}
        onChangeConfig={onChangeConfig}
        onSaveConfig={onSaveConfig}
        onResetDefault={onResetDefault}
        onStartRun={onStartRun}
        isRunning={isRunning}
        savedNotice={savedNotice}
      />
    </div>
  );
};
