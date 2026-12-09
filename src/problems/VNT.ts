import { ProblemDefinition } from '../types/optimization';

function dominates3D(a: number[], b: number[]): boolean {
  let better = false;
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return false;
    if (a[i] < b[i]) better = true;
  }
  return better;
}

export const VNT_PROBLEM: ProblemDefinition = {
  id: 'VNT',
  shortName: 'VNT',
  name: 'VNT — Viennet 3-Objective Benchmark',
  category: 'BENCHMARK',
  description:
    'Bài toán chuẩn 3 hàm mục tiêu của Viennet (1996) với 2 biến quyết định, có biên Pareto 3 chiều cong phức tạp và hình chiếu 2D đặc trưng.',
  difficulty: 'Trung bình',
  defaultVariables: 2,
  minVariables: 2,
  maxVariables: 2,
  allowVariableChange: false,
  defaultObjectives: 3,
  minObjectives: 3,
  maxObjectives: 3,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 160,
  boundsDescription: 'x₁, x₂ ∈ [-3, 3]',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x), f₂(x), f₃(x)',
  hasTrueParetoFront: true,
  getBounds: () => [
    { min: -3, max: 3, label: 'x1' },
    { min: -3, max: 3, label: 'x2' },
  ],
  getObjectivesInfo: () => [
    { name: 'f₁(x)', formula: 'f₁(x) = 0.5(x₁² + x₂²) + sin(x₁² + x₂²)', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: 'f₂(x) = (3x₁ - 2x₂ + 4)²/8 + (x₁ - x₂ + 1)²/27 + 15',
      direction: 'min',
    },
    {
      name: 'f₃(x)',
      formula: 'f₃(x) = 1 / (x₁² + x₂² + 1) - 1.1·exp(-(x₁² + x₂²))',
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const x1 = x[0];
    const x2 = x[1];
    const r2 = x1 * x1 + x2 * x2;
    const f1 = 0.5 * r2 + Math.sin(r2);
    const f2 = ((3 * x1 - 2 * x2 + 4) ** 2) / 8 + ((x1 - x2 + 1) ** 2) / 27 + 15;
    const f3 = 1 / (r2 + 1) - 1.1 * Math.exp(-r2);
    return [f1, f2, f3];
  },
  getReferenceParetoFront: (_numObjs, count = 150) => {
    const pts: number[][] = [];
    const steps = 65;
    for (let i = 0; i <= steps; i++) {
      const x1 = -3 + (6 * i) / steps;
      for (let j = 0; j <= steps; j++) {
        const x2 = -3 + (6 * j) / steps;
        const r2 = x1 * x1 + x2 * x2;
        pts.push([
          0.5 * r2 + Math.sin(r2),
          ((3 * x1 - 2 * x2 + 4) ** 2) / 8 + ((x1 - x2 + 1) ** 2) / 27 + 15,
          1 / (r2 + 1) - 1.1 * Math.exp(-r2),
        ]);
      }
    }
    const nd: number[][] = [];
    for (let i = 0; i < pts.length; i++) {
      let dominated = false;
      for (let j = 0; j < pts.length; j++) {
        if (i !== j && dominates3D(pts[j], pts[i])) {
          dominated = true;
          break;
        }
      }
      if (!dominated) nd.push(pts[i]);
    }
    nd.sort((a, b) => a[0] - b[0]);
    if (nd.length <= count) return nd;
    const step = (nd.length - 1) / (count - 1);
    return Array.from({ length: count }, (_, idx) => nd[Math.round(idx * step)]);
  },
};
