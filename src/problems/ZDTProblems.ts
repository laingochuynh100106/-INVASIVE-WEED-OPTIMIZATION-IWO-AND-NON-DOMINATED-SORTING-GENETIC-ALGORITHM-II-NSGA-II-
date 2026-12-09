import { ProblemDefinition, VariableBound } from '../types/optimization';

// Hàm lọc nghiệm không trội dùng để xây dựng tập Pareto lý thuyết cho ZDT3
function filterPareto2D(points: number[][]): number[][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const front: number[][] = [];
  let minF2 = Infinity;
  for (const p of sorted) {
    if (p[1] < minF2) {
      front.push(p);
      minF2 = p[1];
    }
  }
  return front;
}

const uniform01Bounds = (n: number): VariableBound[] =>
  Array.from({ length: n }, (_, i) => ({ min: 0, max: 1, label: `x${i + 1}` }));

export const ZDT1: ProblemDefinition = {
  id: 'ZDT1',
  shortName: 'ZDT1',
  name: 'ZDT1 — Pareto Front lồi cơ bản',
  category: 'ZDT',
  description:
    'Bài toán chuẩn kinh điển với mặt biên Pareto lồi, liên tục. Thích hợp để kiểm tra tốc độ hội tụ và khả năng trải đều nghiệm dọc theo biên tối ưu.',
  difficulty: 'Cơ bản',
  defaultVariables: 30,
  minVariables: 2,
  maxVariables: 60,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: uniform01Bounds,
  getObjectivesInfo: (n) => [
    { name: 'f₁(x)', formula: 'f₁(x) = x₁', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = g(x)·[1 - √(f₁/g(x))], với g(x) = 1 + 9/(${n}-1)·∑x_i`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    const f1 = x[0];
    let sum = 0;
    for (let i = 1; i < n; i++) sum += x[i];
    const g = 1 + (9 * sum) / Math.max(1, n - 1);
    const f2 = g * (1 - Math.sqrt(Math.max(0, f1 / g)));
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    const pts: number[][] = [];
    for (let i = 0; i < count; i++) {
      const f1 = i / (count - 1);
      pts.push([f1, 1 - Math.sqrt(f1)]);
    }
    return pts;
  },
};

export const ZDT2: ProblemDefinition = {
  id: 'ZDT2',
  shortName: 'ZDT2',
  name: 'ZDT2 — Pareto Front không lồi',
  category: 'ZDT',
  description:
    'Bài toán có biên Pareto lõm (không lồi), gây khó khăn cho các phương pháp tổng hợp trọng số tuyến tính và đòi hỏi cơ chế duy trì đa dạng tốt.',
  difficulty: 'Trung bình',
  defaultVariables: 30,
  minVariables: 2,
  maxVariables: 60,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: uniform01Bounds,
  getObjectivesInfo: (n) => [
    { name: 'f₁(x)', formula: 'f₁(x) = x₁', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = g(x)·[1 - (f₁/g(x))²], với g(x) = 1 + 9/(${n}-1)·∑x_i`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    const f1 = x[0];
    let sum = 0;
    for (let i = 1; i < n; i++) sum += x[i];
    const g = 1 + (9 * sum) / Math.max(1, n - 1);
    const ratio = f1 / g;
    const f2 = g * (1 - ratio * ratio);
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    const pts: number[][] = [];
    for (let i = 0; i < count; i++) {
      const f1 = i / (count - 1);
      pts.push([f1, 1 - f1 * f1]);
    }
    return pts;
  },
};

export const ZDT3: ProblemDefinition = {
  id: 'ZDT3',
  shortName: 'ZDT3',
  name: 'ZDT3 — Pareto Front nhiều vùng rời rạc',
  category: 'ZDT',
  description:
    'Biên Pareto gồm 5 đoạn lồi rời rạc do thành phần tuần hoàn sin(10π·f₁). Thử thách khả năng phân bổ nghiệm đều trên cả 5 nhánh không liên tục.',
  difficulty: 'Trung bình',
  defaultVariables: 30,
  minVariables: 2,
  maxVariables: 60,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: uniform01Bounds,
  getObjectivesInfo: (n) => [
    { name: 'f₁(x)', formula: 'f₁(x) = x₁', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = g(x)·[1 - √(f₁/g) - (f₁/g)·sin(10π·f₁)], g = 1 + 9/(${n}-1)·∑x_i`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    const f1 = x[0];
    let sum = 0;
    for (let i = 1; i < n; i++) sum += x[i];
    const g = 1 + (9 * sum) / Math.max(1, n - 1);
    const ratio = f1 / g;
    const f2 = g * (1 - Math.sqrt(Math.max(0, ratio)) - ratio * Math.sin(10 * Math.PI * f1));
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    const raw: number[][] = [];
    const samples = 2500;
    for (let i = 0; i < samples; i++) {
      const f1 = i / (samples - 1);
      const f2 = 1 - Math.sqrt(f1) - f1 * Math.sin(10 * Math.PI * f1);
      raw.push([f1, f2]);
    }
    const pf = filterPareto2D(raw);
    if (pf.length <= count) return pf;
    const step = (pf.length - 1) / (count - 1);
    return Array.from({ length: count }, (_, idx) => pf[Math.round(idx * step)]);
  },
};

export const ZDT4: ProblemDefinition = {
  id: 'ZDT4',
  shortName: 'ZDT4',
  name: 'ZDT4 — Nhiều cực trị cục bộ (Multi-modal)',
  category: 'ZDT',
  description:
    'Chứa tới 21⁹ mặt biên Pareto cục bộ do hàm cos(4π·x_i) trên miền [-5, 5], dễ làm thuật toán mắc kẹt tại cực trị địa phương trước khi chạm biên toàn cục.',
  difficulty: 'Rất khó',
  defaultVariables: 10,
  minVariables: 2,
  maxVariables: 30,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x₁ ∈ [0, 1]; các biến x₂..xₙ ∈ [-5, 5]',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: (n) =>
    Array.from({ length: n }, (_, i) =>
      i === 0 ? { min: 0, max: 1, label: 'x1' } : { min: -5, max: 5, label: `x${i + 1}` }
    ),
  getObjectivesInfo: (n) => [
    { name: 'f₁(x)', formula: 'f₁(x) = x₁', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = g(x)·[1 - √(f₁/g)], g(x) = 1 + 10(${n}-1) + ∑(x_i² - 10cos(4πx_i))`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    const f1 = x[0];
    let sum = 0;
    for (let i = 1; i < n; i++) {
      sum += x[i] * x[i] - 10 * Math.cos(4 * Math.PI * x[i]);
    }
    const g = 1 + 10 * (n - 1) + sum;
    const f2 = g * (1 - Math.sqrt(Math.max(0, f1 / g)));
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    const pts: number[][] = [];
    for (let i = 0; i < count; i++) {
      const f1 = i / (count - 1);
      pts.push([f1, 1 - Math.sqrt(f1)]);
    }
    return pts;
  },
};

export const ZDT6: ProblemDefinition = {
  id: 'ZDT6',
  shortName: 'ZDT6',
  name: 'ZDT6 — Phi tuyến, mật độ không đều',
  category: 'ZDT',
  description:
    'Bài toán phi tuyến không lồi với mật độ nghiệm trên không gian mục tiêu phân bố rất thưa ở gần f₁ nhỏ và dày đặc ở cuối biên, rất khó hội tụ đều.',
  difficulty: 'Khó',
  defaultVariables: 10,
  minVariables: 2,
  maxVariables: 30,
  allowVariableChange: true,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 100,
  defaultGenerations: 200,
  boundsDescription: 'x_i ∈ [0, 1] với mọi i = 1..n',
  optimizationGoal: 'Tối thiểu hóa đồng thời f₁(x) và f₂(x)',
  hasTrueParetoFront: true,
  getBounds: uniform01Bounds,
  getObjectivesInfo: (n) => [
    { name: 'f₁(x)', formula: 'f₁(x) = 1 - exp(-4x₁)·sin⁶(6πx₁)', direction: 'min' },
    {
      name: 'f₂(x)',
      formula: `f₂(x) = g(x)·[1 - (f₁/g)²], g(x) = 1 + 9·(∑x_i/(${n}-1))^0.25`,
      direction: 'min',
    },
  ],
  evaluate: (x) => {
    const n = x.length;
    const s = Math.sin(6 * Math.PI * x[0]);
    const f1 = 1 - Math.exp(-4 * x[0]) * Math.pow(s, 6);
    let sum = 0;
    for (let i = 1; i < n; i++) sum += x[i];
    const g = 1 + 9 * Math.pow(sum / Math.max(1, n - 1), 0.25);
    const ratio = f1 / g;
    const f2 = g * (1 - ratio * ratio);
    return [f1, f2];
  },
  getReferenceParetoFront: (_numObjs, count = 200) => {
    // Giá trị nhỏ nhất của f1 trên [0,1] xấp xỉ 0.280775319
    const f1Min = 0.280775319;
    const pts: number[][] = [];
    for (let i = 0; i < count; i++) {
      const f1 = f1Min + ((1 - f1Min) * i) / (count - 1);
      pts.push([f1, 1 - f1 * f1]);
    }
    return pts;
  },
};

export const ZDT_PROBLEMS: ProblemDefinition[] = [ZDT1, ZDT2, ZDT3, ZDT4, ZDT6];
