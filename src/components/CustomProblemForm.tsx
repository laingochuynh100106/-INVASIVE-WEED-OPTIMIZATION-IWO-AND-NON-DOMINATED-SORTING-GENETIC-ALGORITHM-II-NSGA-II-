import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Info, Plus, Trash2 } from 'lucide-react';
import { validateCustomProblem } from '../problems/CustomProblem';
import { CustomProblemSpec, ObjectiveDirection } from '../types/optimization';

interface CustomProblemFormProps {
  spec: CustomProblemSpec;
  onChangeSpec: (next: CustomProblemSpec) => void;
  onApplyAndSelect: () => void;
}

export const CustomProblemForm: React.FC<CustomProblemFormProps> = ({
  spec,
  onChangeSpec,
  onApplyAndSelect,
}) => {
  const validation = useMemo(() => validateCustomProblem(spec), [spec]);

  const handleNumVariablesChange = (n: number) => {
    const clamped = Math.max(1, Math.min(20, n));
    const nextBounds = Array.from({ length: clamped }, (_, i) => {
      return spec.bounds[i] ?? { min: -5, max: 5, label: `x${i + 1}` };
    });
    onChangeSpec({
      ...spec,
      numVariables: clamped,
      bounds: nextBounds,
    });
  };

  const handleAddObjective = () => {
    if (spec.objectives.length >= 6) return;
    const idx = spec.objectives.length + 1;
    onChangeSpec({
      ...spec,
      objectives: [
        ...spec.objectives,
        {
          id: `obj-${Date.now()}-${idx}`,
          name: `f${idx}(x)`,
          formula: `x1^2`,
          direction: 'min',
        },
      ],
    });
  };

  const handleRemoveObjective = (id: string) => {
    if (spec.objectives.length <= 2) return;
    onChangeSpec({
      ...spec,
      objectives: spec.objectives.filter((o) => o.id !== id),
    });
  };

  const handleUpdateObjective = (
    id: string,
    patch: Partial<{ name: string; formula: string; direction: ObjectiveDirection }>
  ) => {
    onChangeSpec({
      ...spec,
      objectives: spec.objectives.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    });
  };

  return (
    <section className="surface-card p-5 space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-base font-bold text-slate-900">
          Trình tạo bài toán tối ưu tùy chỉnh
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Hỗ trợ biến <code className="font-mono text-blue-700">x1, x2, ...</code>, các phép toán{' '}
          <code className="font-mono">+ - * / ^</code>, hằng số{' '}
          <code className="font-mono">pi, e</code> và các hàm{' '}
          <code className="font-mono">sin, cos, tan, sqrt, abs, exp, log, pow, min, max</code>. Mọi công thức được phân tích bằng trình biên dịch biểu thức an toàn (không thực thi mã JavaScript).
        </p>
      </div>

      {/* Thông báo về tập tham chiếu Pareto và chỉ số IGD */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <strong>Lưu ý về chỉ số IGD:</strong> Bài toán tùy chỉnh do người dùng tự nhập chưa có tập Pareto Front tham chiếu chuẩn. Chỉ số IGD cần một tập tham chiếu phù hợp, do đó hệ thống sẽ <strong>không tự tạo dữ liệu giả</strong> và sẽ ghi nhận IGD là chưa khả dụng khi chạy bài toán này (Hypervolume, Thời gian chạy, Số nghiệm Pareto và Hội tụ vẫn được tính chính xác).
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <label htmlFor="custom-name" className="block text-xs font-semibold text-slate-700">
            1. Tên bài toán
          </label>
          <input
            id="custom-name"
            type="text"
            value={spec.name}
            onChange={(e) => onChangeSpec({ ...spec, name: e.target.value })}
            placeholder="Ví dụ: Tối ưu chi phí và độ bền kết cấu"
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="custom-nvars" className="block text-xs font-semibold text-slate-700">
            2. Số biến quyết định (1–20)
          </label>
          <input
            id="custom-nvars"
            type="number"
            min={1}
            max={20}
            value={spec.numVariables}
            onChange={(e) => handleNumVariablesChange(Number(e.target.value) || 1)}
            className="input-field mt-1 font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Giới hạn từng biến */}
      <div>
        <div className="mb-2 text-xs font-semibold text-slate-700">
          3. Giới hạn từng biến quyết định
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {spec.bounds.slice(0, spec.numVariables).map((b, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <span className="font-mono text-xs font-bold text-slate-700">x{idx + 1}</span>
              <input
                type="number"
                step="any"
                aria-label={`Min x${idx + 1}`}
                value={b.min}
                onChange={(e) => {
                  const next = spec.bounds.map((item, i) =>
                    i === idx ? { ...item, min: Number(e.target.value) } : item
                  );
                  onChangeSpec({ ...spec, bounds: next });
                }}
                className="input-field py-1 font-mono text-xs tabular-nums"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                step="any"
                aria-label={`Max x${idx + 1}`}
                value={b.max}
                onChange={(e) => {
                  const next = spec.bounds.map((item, i) =>
                    i === idx ? { ...item, max: Number(e.target.value) } : item
                  );
                  onChangeSpec({ ...spec, bounds: next });
                }}
                className="input-field py-1 font-mono text-xs tabular-nums"
              />
            </div>
          ))}
        </div>
        {validation.boundsError && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600" role="alert">
            <AlertTriangle className="h-4 w-4" />
            <span>{validation.boundsError}</span>
          </p>
        )}
      </div>

      {/* Các hàm mục tiêu */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-700">
            4. Công thức các hàm mục tiêu ({spec.objectives.length} mục tiêu)
          </div>
          <button
            type="button"
            onClick={handleAddObjective}
            disabled={spec.objectives.length >= 6}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm hàm mục tiêu</span>
          </button>
        </div>

        <div className="space-y-3">
          {spec.objectives.map((obj, idx) => {
            const err = validation.objectiveErrors[obj.id];
            return (
              <div
                key={obj.id}
                className={`rounded-lg border p-3.5 ${
                  err ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-start">
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`obj-name-${obj.id}`}
                      className="block text-[11px] font-medium text-slate-600"
                    >
                      Tên mục tiêu #{idx + 1}
                    </label>
                    <input
                      id={`obj-name-${obj.id}`}
                      type="text"
                      value={obj.name}
                      onChange={(e) => handleUpdateObjective(obj.id, { name: e.target.value })}
                      className="input-field mt-1 text-xs"
                    />
                  </div>

                  <div className="md:col-span-6">
                    <label
                      htmlFor={`obj-formula-${obj.id}`}
                      className="block text-[11px] font-medium text-slate-600"
                    >
                      Biểu thức toán học
                    </label>
                    <input
                      id={`obj-formula-${obj.id}`}
                      type="text"
                      value={obj.formula}
                      onChange={(e) => handleUpdateObjective(obj.id, { formula: e.target.value })}
                      placeholder="Ví dụ: x1^2 + (x2 - 1)^2"
                      className="input-field mt-1 font-mono text-xs"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor={`obj-dir-${obj.id}`}
                      className="block text-[11px] font-medium text-slate-600"
                    >
                      Hướng tối ưu
                    </label>
                    <select
                      id={`obj-dir-${obj.id}`}
                      value={obj.direction}
                      onChange={(e) =>
                        handleUpdateObjective(obj.id, {
                          direction: e.target.value as ObjectiveDirection,
                        })
                      }
                      className="input-field mt-1 text-xs font-medium"
                    >
                      <option value="min">Min (Tối thiểu)</option>
                      <option value="max">Max (Tối đa)</option>
                    </select>
                  </div>

                  <div className="md:col-span-1 flex justify-end pt-5">
                    <button
                      type="button"
                      onClick={() => handleRemoveObjective(obj.id)}
                      disabled={spec.objectives.length <= 2}
                      aria-label={`Xóa ${obj.name}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {err && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600" role="alert">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{err}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <div className="flex items-center gap-2 text-xs font-medium">
          {validation.valid ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Công thức hợp lệ và sẵn sàng mô phỏng.</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
              <span>Vui lòng sửa các lỗi cú pháp trước khi áp dụng bài toán.</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onApplyAndSelect}
          disabled={!validation.valid}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Áp dụng bài toán tùy chỉnh này
        </button>
      </div>
    </section>
  );
};
