import { ProblemDefinition } from '../types/optimization';

function generateSimplexGrid(m: number, divisions: number): number[][] {
  const results: number[][] = [];
  function recurse(idx: number, remaining: number, current: number[]) {
    if (idx === m - 1) {
      results.push([...current, remaining / divisions]);
      return;
    }
    for (let v = 0; v <= remaining; v++) {
      recurse(idx + 1, remaining - v, [...current, v / divisions]);
    }
  }
  recurse(0, divisions, []);
  return results;
}

export const DTLZ1_PROBLEM: ProblemDefinition = {
  id: 'DTLZ1',
  shortName: 'DTLZ1',
  name: 'DTLZ1 — Siêu phẳng tuyến tính đa mục tiêu',
  category: 'BENCHMARK',
  description:
    'Bài toán mở rộng nhiều mục tiêu (mặc định 3 mục tiêu) với biên Pareto là siêu phẳng ∑f_i = 0.5 và nhiều điểm cực trị cục bộ do hàm dao động cos(20π·x).',
  difficulty: 'Khó',
  defaultVariables: 7,
  minVariables: 3,
  maxVariables: 20,
  allowVariableChange: true,
  defaultObjectives: 3,
  minObjectives: 2,
  maxObjectives: 4,
  allowObjectiveChange: true,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n (n = M + k - 1)',
  optimizationGoal: 'Tối thiểu hóa đồng thời M hàm mục tiêu hướng về mặt phẳng ∑f_i = 0.5',
  hasTrueParetoFront: true,
  getBounds: (n) => Array.from({ length: n }, (_, i) => ({ min: 0, max: 1, label: `x${i + 1}` })),
  getObjectivesInfo: (_n, m) =>
    Array.from({ length: m }, (_, i) => ({
      name: `f${i + 1}(x)`,
      formula:
        i === 0
          ? `f₁(x) = 0.5·(1 + g)·∏_{j=1}^{${m - 1}} x_j`
          : i === m - 1
          ? `f_${m}(x) = 0.5·(1 + g)·(1 - x₁)`
          : `f_${i + 1}(x) = 0.5·(1 + g)·x₁..x_{${m - i - 1}}·(1 - x_{${m - i}})`,
      direction: 'min' as const,
    })),
  evaluate: (x, m) => {
    const n = x.length;
    const xmStart = Math.min(n, Math.max(1, m - 1));
    const k = n - xmStart;
    let gSum = 0;
    for (let i = xmStart; i < n; i++) {
      const diff = x[i] - 0.5;
      gSum += diff * diff - Math.cos(20 * Math.PI * diff);
    }
    const g = 100 * (k + gSum);
    const f = new Array<number>(m).fill(0.5 * (1 + g));
    for (let i = 0; i < m; i++) {
      const auxLimit = m - (i + 1);
      for (let j = 0; j < auxLimit; j++) {
        f[i] *= x[Math.min(j, n - 1)];
      }
      if (i > 0) {
        const idx = m - i - 1;
        f[i] *= 1 - x[Math.min(idx, n - 1)];
      }
    }
    return f;
  },
  getReferenceParetoFront: (m) => {
    const divisions = m === 2 ? 150 : m === 3 ? 16 : 8;
    const simplex = generateSimplexGrid(m, divisions);
    return simplex.map((pt) => pt.map((v) => v * 0.5));
  },
};

export const DTLZ2_PROBLEM: ProblemDefinition = {
  id: 'DTLZ2',
  shortName: 'DTLZ2',
  name: 'DTLZ2 — Mặt cầu lõm đa mục tiêu',
  category: 'BENCHMARK',
  description:
    'Bài toán kiểm chuẩn 3+ mục tiêu với biên Pareto là phần tư mặt cầu đơn vị ∑f_i² = 1. Dùng để đánh giá khả năng phủ đều không gian mục tiêu nhiều chiều.',
  difficulty: 'Trung bình',
  defaultVariables: 12,
  minVariables: 3,
  maxVariables: 25,
  allowVariableChange: true,
  defaultObjectives: 3,
  minObjectives: 2,
  maxObjectives: 4,
  allowObjectiveChange: true,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời M hàm mục tiêu hướng về mặt cầu ∑f_i² = 1',
  hasTrueParetoFront: true,
  getBounds: (n) => Array.from({ length: n }, (_, i) => ({ min: 0, max: 1, label: `x${i + 1}` })),
  getObjectivesInfo: (_n, m) =>
    Array.from({ length: m }, (_, i) => ({
      name: `f${i + 1}(x)`,
      formula:
        i === 0
          ? `f₁(x) = (1 + g)·∏ cos(x_j·π/2)`
          : `f_${i + 1}(x) = (1 + g)·∏ cos(x_j·π/2)·sin(x_{${m - i}}·π/2)`,
      direction: 'min' as const,
    })),
  evaluate: (x, m) => {
    const n = x.length;
    const xmStart = Math.min(n, Math.max(1, m - 1));
    let g = 0;
    for (let i = xmStart; i < n; i++) {
      const d = x[i] - 0.5;
      g += d * d;
    }
    const f = new Array<number>(m).fill(1 + g);
    for (let i = 0; i < m; i++) {
      const auxLimit = m - (i + 1);
      for (let j = 0; j < auxLimit; j++) {
        f[i] *= Math.cos((x[Math.min(j, n - 1)] * Math.PI) / 2);
      }
      if (i > 0) {
        const idx = m - i - 1;
        f[i] *= Math.sin((x[Math.min(idx, n - 1)] * Math.PI) / 2);
      }
    }
    return f;
  },
  getReferenceParetoFront: (m) => {
    const divisions = m === 2 ? 150 : m === 3 ? 16 : 8;
    const simplex = generateSimplexGrid(m, divisions);
    return simplex.map((pt) => {
      const norm = Math.sqrt(pt.reduce((acc, v) => acc + v * v, 0)) || 1;
      return pt.map((v) => v / norm);
    });
  },
};

export const DTLZ_PROBLEMS: ProblemDefinition[] = [DTLZ1_PROBLEM, DTLZ2_PROBLEM];
