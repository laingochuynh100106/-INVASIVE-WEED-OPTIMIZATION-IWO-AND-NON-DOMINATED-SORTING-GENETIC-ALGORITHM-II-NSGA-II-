import { ProblemDefinition } from '../types/optimization';

function filterNonDominated2D(points: number[][]): number[][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const res: number[][] = [];
  let bestF2 = Infinity;
  for (const p of sorted) {
    if (p[1] < bestF2) {
      res.push(p);
      bestF2 = p[1];
    }
  }
  return res;
}

export const KUR_PROBLEM: ProblemDefinition = {
  id: 'KUR',
  shortName: 'KUR',
  name: 'KUR — Kursawe Multi-modal Test',
  category: 'BENCHMARK',
  description:
    'Bài toán Kursawe (1991) có biên Pareto không lồi và gián đoạn, gồm thành phần mũ âm và hàm sin lập phương tạo ra hình học phức tạp.',
  difficulty: 'Khó',
  defaultVariables: 3,
  minVariables: 2,
  maxVariables: 10,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [-5, 5] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: (n) => Array.from({ length: n }, (_, i) => ({ min: -5, max: 5, label: `x${i + 1}` })),
  getObjectivesInfo: (n) => [
    {
      name: 'f₁(x)',
      formula: `f₁(x) = ∑_{i=1}^{${n - 1}} -10·exp(-0.2·√(x_i² + x_{i+1}²))`,
      direction: 'min',
    },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = ∑_{i=1}^{${n}} (|x_i|^0.8 + 5·sin(x_i³))`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    let f1 = 0;
    for (let i = 0; i < n - 1; i++) {
      f1 += -10 * Math.exp(-0.2 * Math.sqrt(x[i] * x[i] + x[i + 1] * x[i + 1]));
    }
    let f2 = 0;
    for (let i = 0; i < n; i++) {
      f2 += Math.pow(Math.abs(x[i]), 0.8) + 5 * Math.sin(x[i] * x[i] * x[i]);
    }
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 180) => {
    // Khảo sát lưới dày trên vùng nghiệm tối ưu đã biết của Kursawe [-2, 2]^3
    const raw: number[][] = [];
    const steps = 38;
    for (let i = 0; i <= steps; i++) {
      const x1 = -1.7 + (3.4 * i) / steps;
      for (let j = 0; j <= steps; j++) {
        const x2 = -1.7 + (3.4 * j) / steps;
        for (let k = 0; k <= steps; k++) {
          const x3 = -1.7 + (3.4 * k) / steps;
          const f1 =
            -10 * Math.exp(-0.2 * Math.sqrt(x1 * x1 + x2 * x2)) -
            10 * Math.exp(-0.2 * Math.sqrt(x2 * x2 + x3 * x3));
          const f2 =
            Math.pow(Math.abs(x1), 0.8) +
            5 * Math.sin(x1 * x1 * x1) +
            Math.pow(Math.abs(x2), 0.8) +
            5 * Math.sin(x2 * x2 * x2) +
            Math.pow(Math.abs(x3), 0.8) +
            5 * Math.sin(x3 * x3 * x3);
          raw.push([f1, f2]);
        }
      }
    }
    const pf = filterNonDominated2D(raw);
    if (pf.length <= count) return pf;
    const step = (pf.length - 1) / (count - 1);
    return Array.from({ length: count }, (_, idx) => pf[Math.round(idx * step)]);
  },
};
