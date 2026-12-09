import { ProblemDefinition } from '../types/optimization';

export const SCH_PROBLEM: ProblemDefinition = {
  id: 'SCH',
  shortName: 'SCH',
  name: 'SCH — Schaffer Function N.1',
  category: 'BENCHMARK',
  description:
    'Bài toán hai mục tiêu một biến kinh điển của Schaffer (1985), biên Pareto lồi đơn giản nằm trên đoạn x₁ ∈ [0, 2], dùng để kiểm chứng tính đúng đắn cơ bản của thuật toán.',
  difficulty: 'Cơ bản',
  defaultVariables: 1,
  minVariables: 1,
  maxVariables: 1,
  allowVariableChange: false,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 80,
  defaultGenerations: 120,
  boundsDescription: 'x₁ ∈ [-10, 10]',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) = x₁² và f₂(x) = (x₁ - 2)²',
  hasTrueParetoFront: true,
  getBounds: () => [{ min: -10, max: 10, label: 'x1' }],
  getObjectivesInfo: () => [
    { name: 'f₁(x)', formula: 'f₁(x) = x₁²', direction: 'min' },
    { name: 'f₂(x)', formula: 'f₂(x) = (x₁ - 2)²', direction: 'min' },
  ],
  evaluate: (x) => {
    const x1 = x[0];
    return [x1 * x1, (x1 - 2) * (x1 - 2)];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    const pts: number[][] = [];
    for (let i = 0; i < count; i++) {
      const t = (2 * i) / (count - 1);
      pts.push([t * t, (t - 2) * (t - 2)]);
    }
    return pts;
  },
};
