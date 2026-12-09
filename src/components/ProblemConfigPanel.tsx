import React, { useMemo } from 'react';
import { Check, Play, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { PROBLEM_GROUPS, resolveProblemDefinition } from '../problems/ProblemRegistry';
import {
  CustomProblemSpec,
  ExperimentConfig,
  RunMode,
  SelectionMethod,
} from '../types/optimization';

interface ProblemConfigPanelProps {
  config: ExperimentConfig;
  customProblem: CustomProblemSpec;
  onSelectProblem: (problemId: string) => void;
  onChangeConfig: (next: ExperimentConfig) => void;
  onSaveConfig: () => void;
  onResetDefault: () => void;
  onStartRun: () => void;
  onNavigateCustomBuilder?: () => void;
  isRunning: boolean;
  savedNotice: boolean;
}

/**
 * Hiển thị hình minh họa Pareto Front lý thuyết nhỏ gọn bằng SVG
 */
const TheoreticalParetoMiniSVG: React.FC<{ points: number[][] }> = ({ points }) => {
  if (points.length < 2) return null;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);

  const w = 180;
  const h = 96;
  const pad = 12;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-24 w-44 rounded-lg border border-slate-200 bg-slate-50"
      aria-label="Minh họa Pareto Front lý thuyết"
    >
      <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="#CBD5E1" strokeWidth="1" />
      <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="#CBD5E1" strokeWidth="1" />
      {points.map((p, idx) => {
        const cx = pad + ((p[0] - minX) / spanX) * (w - pad * 2);
        const cy = h - pad - ((p[1] - minY) / spanY) * (h - pad * 2);
        return <circle key={idx} cx={cx} cy={cy} r={1.6} fill="#1D4ED8" />;
      })}
    </svg>
  );
};

export const ProblemConfigPanel: React.FC<ProblemConfigPanelProps> = ({
  config,
  customProblem,
  onSelectProblem,
  onChangeConfig,
  onSaveConfig,
  onResetDefault,
  onStartRun,
  onNavigateCustomBuilder,
  isRunning,
  savedNotice,
}) => {
  const problem = useMemo(
    () => resolveProblemDefinition(config.problemId, customProblem),
    [config.problemId, customProblem]
  );
  const objectives = useMemo(
    () => problem.getObjectivesInfo(config.numVariables, config.numObjectives),
    [problem, config.numVariables, config.numObjectives]
  );

  const theoreticalPreview = useMemo(() => {
    if (!problem.hasTrueParetoFront) return [];
    return problem.getReferenceParetoFront(config.numObjectives, 60);
  }, [problem, config.numObjectives]);

  const handleNumVariablesChange = (val: number) => {
    const clamped = Math.max(problem.minVariables, Math.min(problem.maxVariables, val));
    const nextBounds = problem.getBounds(clamped);
    onChangeConfig({
      ...config,
      numVariables: clamped,
      bounds: nextBounds,
      nsgaParams: {
        ...config.nsgaParams,
        mutationProb: Number((1 / Math.max(1, clamped)).toFixed(4)),
      },
    });
  };

  const handleNumObjectivesChange = (val: number) => {
    const clamped = Math.max(problem.minObjectives, Math.min(problem.maxObjectives, val));
    onChangeConfig({
      ...config,
      numObjectives: clamped,
    });
  };

  const handleBoundChange = (index: number, field: 'min' | 'max', value: number) => {
    const nextBounds = config.bounds.map((b, i) => (i === index ? { ...b, [field]: value } : b));
    onChangeConfig({ ...config, bounds: nextBounds });
  };

  const handleUniformBoundChange = (field: 'min' | 'max', value: number) => {
    const nextBounds = config.bounds.map((b) => ({ ...b, [field]: value }));
    onChangeConfig({ ...config, bounds: nextBounds });
  };

  return (
    <section className="surface-card p-5 space-y-5">
      {/* Phần 1: Lựa chọn và thông tin bài toán */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="problem-selector" className="text-sm font-bold text-slate-900">
              Lựa chọn bài toán kiểm thử
            </label>
            {config.problemId === 'CUSTOM' && onNavigateCustomBuilder && (
              <button
                type="button"
                onClick={onNavigateCustomBuilder}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline whitespace-nowrap"
              >
                Chỉnh sửa công thức tùy chỉnh
              </button>
            )}
          </div>

          <select
            id="problem-selector"
            value={config.problemId}
            onChange={(e) => onSelectProblem(e.target.value)}
            className="input-field font-medium"
          >
            {PROBLEM_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Nhóm 4: Bài toán tùy chỉnh">
              <option value="CUSTOM">Bài toán tùy chỉnh ({customProblem.name})</option>
            </optgroup>
          </select>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 text-sm">{problem.name}</span>
              <span className="font-medium text-blue-700">Độ khó: {problem.difficulty}</span>
            </div>
            <p className="leading-relaxed text-slate-600">{problem.description}</p>
            {problem.applicationContext && (
              <p className="leading-relaxed text-slate-700">
                <strong className="font-semibold">Bối cảnh ứng dụng:</strong> {problem.applicationContext}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 pt-1 text-slate-700">
              <div>
                <span className="text-slate-500">Số biến:</span>{' '}
                <strong className="font-mono tabular-nums">{config.numVariables}</strong>
              </div>
              <div>
                <span className="text-slate-500">Số mục tiêu:</span>{' '}
                <strong className="font-mono tabular-nums">{config.numObjectives}</strong>
              </div>
            </div>
            <div className="text-slate-700">
              <span className="text-slate-500">Miền biến:</span>{' '}
              <span className="font-mono">{problem.boundsDescription}</span>
            </div>
            <div className="text-slate-700">
              <span className="text-slate-500">Mục tiêu tối ưu:</span> {problem.optimizationGoal}
            </div>
          </div>
        </div>

        {/* Công thức hàm mục tiêu & hình minh họa Pareto Front */}
        <div className="xl:col-span-7 flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Công thức hàm mục tiêu</h3>
            <div className="mt-2.5 space-y-2">
              {objectives.map((obj, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">{obj.name}</span>
                    <span className="font-mono text-[11px] font-medium text-blue-700">
                      {obj.direction === 'min' ? 'Tối thiểu hóa (Min)' : 'Tối đa hóa (Max)'}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-slate-700 break-words">{obj.formula}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
            <div>
              <div className="text-xs font-semibold text-slate-800">
                Pareto Front lý thuyết / tham chiếu
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {problem.hasTrueParetoFront
                  ? 'Hình minh họa mặt biên tham chiếu chuẩn dùng để đánh giá IGD.'
                  : problem.referenceParetoNote}
              </p>
            </div>
            {problem.hasTrueParetoFront && theoreticalPreview.length > 0 && (
              <TheoreticalParetoMiniSVG points={theoreticalPreview} />
            )}
          </div>
        </div>
      </div>

      {/* Phần 2: Các thông số có thể chỉnh sửa */}
      <div className="border-t border-slate-200 pt-5">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">Thông số thực nghiệm & Thuật toán</h3>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Cột 1: Thông số chung bài toán & chạy */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Cấu hình bài toán & Thực nghiệm
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-vars" className="block text-xs font-medium text-slate-700">
                  Số biến
                </label>
                <input
                  id="cfg-vars"
                  type="number"
                  min={problem.minVariables}
                  max={problem.maxVariables}
                  disabled={!problem.allowVariableChange}
                  value={config.numVariables}
                  onChange={(e) => handleNumVariablesChange(Number(e.target.value))}
                  className="input-field mt-1 font-mono tabular-nums disabled:bg-slate-100"
                />
              </div>

              <div>
                <label htmlFor="cfg-objs" className="block text-xs font-medium text-slate-700">
                  Số hàm mục tiêu
                </label>
                <input
                  id="cfg-objs"
                  type="number"
                  min={problem.minObjectives}
                  max={problem.maxObjectives}
                  disabled={!problem.allowObjectiveChange}
                  value={config.numObjectives}
                  onChange={(e) => handleNumObjectivesChange(Number(e.target.value))}
                  className="input-field mt-1 font-mono tabular-nums disabled:bg-slate-100"
                />
              </div>

              <div>
                <label htmlFor="cfg-pop" className="block text-xs font-medium text-slate-700">
                  Kích thước quần thể
                </label>
                <input
                  id="cfg-pop"
                  type="number"
                  min={10}
                  max={400}
                  value={config.populationSize}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      populationSize: Math.max(10, Math.min(400, Number(e.target.value) || 10)),
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cfg-gen" className="block text-xs font-medium text-slate-700">
                  Số thế hệ
                </label>
                <input
                  id="cfg-gen"
                  type="number"
                  min={5}
                  max={1000}
                  value={config.generations}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      generations: Math.max(5, Math.min(1000, Number(e.target.value) || 5)),
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cfg-runs" className="block text-xs font-medium text-slate-700">
                  Số lần chạy
                </label>
                <input
                  id="cfg-runs"
                  type="number"
                  min={1}
                  max={20}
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
                <label htmlFor="cfg-seed" className="block text-xs font-medium text-slate-700">
                  Seed ngẫu nhiên
                </label>
                <input
                  id="cfg-seed"
                  type="number"
                  value={config.seed}
                  onChange={(e) =>
                    onChangeConfig({ ...config, seed: Number(e.target.value) || 1 })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cfg-mode" className="block text-xs font-medium text-slate-700">
                Chế độ chạy thuật toán
              </label>
              <select
                id="cfg-mode"
                value={config.runMode}
                onChange={(e) =>
                  onChangeConfig({ ...config, runMode: e.target.value as RunMode })
                }
                className="input-field mt-1"
              >
                <option value="BOTH">Chạy cả IWO và NSGA-II (So sánh)</option>
                <option value="IWO">Chỉ chạy IWO</option>
                <option value="NSGA-II">Chỉ chạy NSGA-II</option>
              </select>
            </div>

            {/* Điều chỉnh giới hạn biến */}
            <div className="pt-1">
              <div className="text-xs font-medium text-slate-700 mb-1.5">
                Giới hạn biến quyết định
              </div>
              {config.bounds.length <= 4 ? (
                <div className="space-y-1.5">
                  {config.bounds.slice(0, config.numVariables).map((b, idx) => (
                    <div key={idx} className="grid grid-cols-5 items-center gap-1.5 text-xs">
                      <span className="col-span-1 font-mono text-slate-600">x{idx + 1}</span>
                      <input
                        type="number"
                        step="any"
                        aria-label={`Giới hạn dưới x${idx + 1}`}
                        value={b.min}
                        onChange={(e) => handleBoundChange(idx, 'min', Number(e.target.value))}
                        className="input-field col-span-2 py-1 font-mono text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        step="any"
                        aria-label={`Giới hạn trên x${idx + 1}`}
                        value={b.max}
                        onChange={(e) => handleBoundChange(idx, 'max', Number(e.target.value))}
                        className="input-field col-span-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="bound-all-min" className="text-[11px] text-slate-500">
                      Min chung (x₂..xₙ)
                    </label>
                    <input
                      id="bound-all-min"
                      type="number"
                      step="any"
                      value={config.bounds[1]?.min ?? config.bounds[0]?.min ?? 0}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (config.problemId === 'ZDT4') {
                          onChangeConfig({
                            ...config,
                            bounds: config.bounds.map((b, i) =>
                              i === 0 ? b : { ...b, min: v }
                            ),
                          });
                        } else {
                          handleUniformBoundChange('min', v);
                        }
                      }}
                      className="input-field mt-0.5 py-1 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="bound-all-max" className="text-[11px] text-slate-500">
                      Max chung (x₂..xₙ)
                    </label>
                    <input
                      id="bound-all-max"
                      type="number"
                      step="any"
                      value={config.bounds[1]?.max ?? config.bounds[0]?.max ?? 1}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (config.problemId === 'ZDT4') {
                          onChangeConfig({
                            ...config,
                            bounds: config.bounds.map((b, i) =>
                              i === 0 ? b : { ...b, max: v }
                            ),
                          });
                        } else {
                          handleUniformBoundChange('max', v);
                        }
                      }}
                      className="input-field mt-0.5 py-1 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Cột 2: Thông số IWO */}
          <div className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/35 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-blue-900">
              Thông số IWO (Invasive Weed Optimization)
            </div>
            <div className="grid grid-cols-2 items-end gap-3">
              <div>
                <label htmlFor="iwo-smin" className="block text-xs font-medium text-slate-700">
                  Số hạt tối thiểu (S_min)
                </label>
                <input
                  id="iwo-smin"
                  type="number"
                  min={0}
                  max={10}
                  value={config.iwoParams.minSeeds}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      iwoParams: { ...config.iwoParams, minSeeds: Math.max(0, Number(e.target.value)) },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="iwo-smax" className="block text-xs font-medium text-slate-700">
                  Số hạt tối đa (S_max)
                </label>
                <input
                  id="iwo-smax"
                  type="number"
                  min={1}
                  max={20}
                  value={config.iwoParams.maxSeeds}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      iwoParams: { ...config.iwoParams, maxSeeds: Math.max(1, Number(e.target.value)) },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="iwo-sinit" className="block text-xs font-medium text-slate-700">
                  σ ban đầu (σ_init)
                </label>
                <input
                  id="iwo-sinit"
                  type="number"
                  step="0.01"
                  min={0.01}
                  max={2}
                  value={config.iwoParams.initialSigma}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      iwoParams: {
                        ...config.iwoParams,
                        initialSigma: Math.max(0.01, Number(e.target.value)),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="iwo-sfinal" className="block text-xs font-medium text-slate-700">
                  σ cuối (σ_final)
                </label>
                <input
                  id="iwo-sfinal"
                  type="number"
                  step="0.001"
                  min={0.0001}
                  max={1}
                  value={config.iwoParams.finalSigma}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      iwoParams: {
                        ...config.iwoParams,
                        finalSigma: Math.max(0.0001, Number(e.target.value)),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="iwo-mod" className="block text-xs font-medium text-slate-700">
                Hệ số điều chỉnh phi tuyến (n)
              </label>
              <input
                id="iwo-mod"
                type="number"
                step="0.1"
                min={0.5}
                max={6}
                value={config.iwoParams.modulationIndex}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    iwoParams: {
                      ...config.iwoParams,
                      modulationIndex: Math.max(0.5, Number(e.target.value)),
                    },
                  })
                }
                className="input-field mt-1 font-mono tabular-nums"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600">
              Công thức cập nhật độ lệch chuẩn: σ(t) = ((T - t)/T)^n · (σ_init - σ_final) + σ_final.
            </p>
          </div>

          {/* Cột 3: Thông số NSGA-II */}
          <div className="space-y-3 rounded-lg border border-orange-100 bg-orange-50/35 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-orange-900">
              Thông số NSGA-II
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nsga-pc" className="block text-xs font-medium text-slate-700">
                  Xác suất lai ghép (p_c)
                </label>
                <input
                  id="nsga-pc"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={config.nsgaParams.crossoverProb}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      nsgaParams: {
                        ...config.nsgaParams,
                        crossoverProb: Math.max(0, Math.min(1, Number(e.target.value))),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="nsga-pm" className="block text-xs font-medium text-slate-700">
                  Xác suất đột biến (p_m)
                </label>
                <input
                  id="nsga-pm"
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  value={config.nsgaParams.mutationProb}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      nsgaParams: {
                        ...config.nsgaParams,
                        mutationProb: Math.max(0, Math.min(1, Number(e.target.value))),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="nsga-etac" className="block text-xs font-medium text-slate-700">
                  Chỉ số phân bố SBX (η_c)
                </label>
                <input
                  id="nsga-etac"
                  type="number"
                  min={1}
                  max={50}
                  value={config.nsgaParams.crossoverEta}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      nsgaParams: {
                        ...config.nsgaParams,
                        crossoverEta: Math.max(1, Number(e.target.value)),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="nsga-etam" className="block text-xs font-medium text-slate-700">
                  Chỉ số đột biến (η_m)
                </label>
                <input
                  id="nsga-etam"
                  type="number"
                  min={1}
                  max={50}
                  value={config.nsgaParams.mutationEta}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      nsgaParams: {
                        ...config.nsgaParams,
                        mutationEta: Math.max(1, Number(e.target.value)),
                      },
                    })
                  }
                  className="input-field mt-1 font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="nsga-sel" className="block text-xs font-medium text-slate-700">
                Phương pháp lựa chọn cá thể
              </label>
              <select
                id="nsga-sel"
                value={config.nsgaParams.selectionMethod}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    nsgaParams: {
                      ...config.nsgaParams,
                      selectionMethod: e.target.value as SelectionMethod,
                    },
                  })
                }
                className="input-field mt-1"
              >
                <option value="binary_tournament">Binary Tournament (Đấu giải nhị phân)</option>
                <option value="random_tournament">Tournament bậc 3 (3-way Crowded)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Các nút thao tác chính */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSaveConfig}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-700">Đã lưu cấu hình</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Lưu cấu hình</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Khôi phục mặc định</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onStartRun}
            disabled={isRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            <span>{isRunning ? 'Đang chạy thuật toán...' : 'Bắt đầu chạy'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
