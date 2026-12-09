import { CustomProblemSpec, ProblemDefinition } from '../types/optimization';
import { parseSafeMathExpression } from '../utils/SafeMathParser';

export const DEFAULT_CUSTOM_PROBLEM: CustomProblemSpec = {
  id: 'CUSTOM',
  name: 'Bài toán tùy chỉnh 2 mục tiêu',
  description: 'Bài toán do người dùng tự định nghĩa hàm mục tiêu và miền giá trị biến.',
  numVariables: 2,
  bounds: [
    { min: -5, max: 5, label: 'x1' },
    { min: -5, max: 5, label: 'x2' },
  ],
  objectives: [
    { id: 'obj-1', name: 'f₁(x)', formula: 'x1^2 + x2^2', direction: 'min' },
    { id: 'obj-2', name: 'f₂(x)', formula: '(x1 - 2)^2 + (x2 - 1)^2', direction: 'min' },
  ],
};

export interface CustomProblemValidation {
  valid: boolean;
  objectiveErrors: Record<string, string>;
  boundsError?: string;
}

export function validateCustomProblem(spec: CustomProblemSpec): CustomProblemValidation {
  const objectiveErrors: Record<string, string> = {};
  let boundsError: string | undefined;

  if (!spec.name.trim()) {
    boundsError = 'Tên bài toán không được để trống.';
  }
  if (spec.numVariables < 1 || spec.numVariables > 30) {
    boundsError = 'Số biến quyết định phải nằm trong khoảng 1 đến 30.';
  }
  if (spec.objectives.length < 2) {
    boundsError = 'Bài toán tối ưu đa mục tiêu cần ít nhất 2 hàm mục tiêu.';
  }

  for (let i = 0; i < spec.numVariables; i++) {
    const b = spec.bounds[i];
    if (!b || !Number.isFinite(b.min) || !Number.isFinite(b.max) || b.min >= b.max) {
      boundsError = `Giới hạn biến x${i + 1} không hợp lệ (cần min < max).`;
      break;
    }
  }

  for (const obj of spec.objectives) {
    const parsed = parseSafeMathExpression(obj.formula, spec.numVariables);
    if (!parsed.valid) {
      objectiveErrors[obj.id] = parsed.error || 'Công thức không hợp lệ.';
    }
  }

  return {
    valid: !boundsError && Object.keys(objectiveErrors).length === 0,
    objectiveErrors,
    boundsError,
  };
}

/**
 * Chuyển đổi CustomProblemSpec thành ProblemDefinition thực thi được.
 * Không tự tạo tập Pareto tham chiếu giả khi người dùng tự viết công thức.
 */
export function buildCustomProblemDefinition(spec: CustomProblemSpec): ProblemDefinition {
  const compiled = spec.objectives.map((obj) => parseSafeMathExpression(obj.formula, spec.numVariables));

  return {
    id: 'CUSTOM',
    shortName: 'Tùy chỉnh',
    name: spec.name.trim() || 'Bài toán tùy chỉnh',
    category: 'CUSTOM',
    description:
      spec.description.trim() ||
      'Bài toán do người dùng tự thiết lập công thức toán học và miền giới hạn biến quyết định.',
    difficulty: 'Trung bình',
    defaultVariables: spec.numVariables,
    minVariables: 1,
    maxVariables: 30,
    allowVariableChange: true,
    defaultObjectives: spec.objectives.length,
    minObjectives: 2,
    maxObjectives: 6,
    allowObjectiveChange: true,
    defaultPopulation: 80,
    defaultGenerations: 150,
    boundsDescription: spec.bounds
      .slice(0, spec.numVariables)
      .map((b, i) => `x${i + 1}∈[${b.min},${b.max}]`)
      .join('; '),
    optimizationGoal: spec.objectives
      .map((o) => `${o.direction === 'min' ? 'Min' : 'Max'} ${o.name}`)
      .join(', '),
    hasTrueParetoFront: false,
    referenceParetoNote:
      'Bài toán tùy chỉnh chưa có tập Pareto Front tham chiếu chuẩn. Chỉ số IGD cần một tập tham chiếu phù hợp nên sẽ không được tự tạo dữ liệu giả.',
    getBounds: (n) =>
      Array.from({ length: n }, (_, i) => spec.bounds[i] ?? { min: -5, max: 5, label: `x${i + 1}` }),
    getObjectivesInfo: () =>
      spec.objectives.map((o) => ({
        name: o.name,
        formula: o.formula,
        direction: o.direction,
      })),
    evaluate: (x) =>
      compiled.map((res) => {
        if (!res.valid || !res.evaluate) return 1e9;
        return res.evaluate(x);
      }),
    getReferenceParetoFront: () => [],
  };
}
