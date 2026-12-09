import test from 'node:test';
import assert from 'node:assert/strict';

import { ZDT1, ZDT2, ZDT3, ZDT4, ZDT6 } from '../problems/ZDTProblems';
import { SCH_PROBLEM } from '../problems/SCH';
import { KUR_PROBLEM } from '../problems/KUR';
import { VNT_PROBLEM } from '../problems/VNT';
import { DTLZ1_PROBLEM, DTLZ2_PROBLEM } from '../problems/DTLZ';
import {
  EV_PROBLEM,
  MANUFACTURING_PROBLEM,
  NETWORK_PROBLEM,
  SOLAR_PROBLEM,
} from '../problems/ApplicationProblems';
import { buildCustomProblemDefinition, validateCustomProblem } from '../problems/CustomProblem';
import { createDefaultConfigForProblem } from '../problems/ProblemRegistry';
import { parseSafeMathExpression } from '../utils/SafeMathParser';
import {
  assignCrowdingDistance,
  dominatesMin,
  fastNonDominatedSort,
  filterNonDominated,
} from '../metrics/Pareto';
import { computeHypervolume } from '../metrics/Hypervolume';
import { computeIGD } from '../metrics/IGD';
import { runIWO } from '../algorithms/IWO';
import { runNSGAII } from '../algorithms/NSGAII';
import { executeExperimentSync } from '../utils/RunnerEngine';
import { Individual } from '../types/optimization';

test('Kiểm thử công thức chuẩn của các bài toán ZDT1, ZDT2, ZDT3, ZDT4, ZDT6', () => {
  // Khi x1 = 0.25 và x2..xn = 0 => g = 1 trên ZDT1, ZDT2, ZDT3, ZDT4
  const x30 = [0.25, ...Array(29).fill(0)];
  const z1 = ZDT1.evaluate(x30, 2);
  assert.ok(Math.abs(z1[0] - 0.25) < 1e-9);
  assert.ok(Math.abs(z1[1] - 0.5) < 1e-9);

  const z2 = ZDT2.evaluate(x30, 2);
  assert.ok(Math.abs(z2[0] - 0.25) < 1e-9);
  assert.ok(Math.abs(z2[1] - (1 - 0.0625)) < 1e-9);

  const z3 = ZDT3.evaluate(x30, 2);
  const expectedZ3 = 1 - Math.sqrt(0.25) - 0.25 * Math.sin(10 * Math.PI * 0.25);
  assert.ok(Math.abs(z3[1] - expectedZ3) < 1e-9);

  const x10ZeroTail = [0.25, ...Array(9).fill(0)];
  const z4 = ZDT4.evaluate(x10ZeroTail, 2);
  assert.ok(Math.abs(z4[0] - 0.25) < 1e-9);
  assert.ok(Math.abs(z4[1] - 0.5) < 1e-9);

  const z6 = ZDT6.evaluate([0, ...Array(9).fill(0)], 2);
  assert.ok(Math.abs(z6[0] - 1) < 1e-9);
  assert.ok(Math.abs(z6[1] - 0) < 1e-9);
});

test('Kiểm thử công thức các bài toán chuẩn SCH, KUR, VNT, DTLZ1, DTLZ2 và bài toán ứng dụng', () => {
  assert.deepEqual(SCH_PROBLEM.evaluate([1], 2), [1, 1]);
  assert.deepEqual(SCH_PROBLEM.evaluate([2], 2), [4, 0]);

  const kurVal = KUR_PROBLEM.evaluate([0, 0, 0], 2);
  assert.ok(Math.abs(kurVal[0] - -20) < 1e-9);
  assert.ok(Math.abs(kurVal[1] - 0) < 1e-9);

  const vntVal = VNT_PROBLEM.evaluate([0, 0], 3);
  assert.ok(Math.abs(vntVal[0] - 0) < 1e-9);
  assert.ok(Math.abs(vntVal[1] - (16 / 8 + 1 / 27 + 15)) < 1e-9);
  assert.ok(Math.abs(vntVal[2] - (1 - 1.1)) < 1e-9);

  const d1 = DTLZ1_PROBLEM.evaluate([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], 3);
  assert.ok(Math.abs(d1[0] + d1[1] + d1[2] - 0.5) < 1e-9);

  const d2 = DTLZ2_PROBLEM.evaluate([0.5, 0.5, ...Array(10).fill(0.5)], 3);
  const normSq = d2[0] ** 2 + d2[1] ** 2 + d2[2] ** 2;
  assert.ok(Math.abs(normSq - 1) < 1e-9);

  for (const appProb of [EV_PROBLEM, MANUFACTURING_PROBLEM, NETWORK_PROBLEM, SOLAR_PROBLEM]) {
    const bounds = appProb.getBounds(appProb.defaultVariables);
    const midX = bounds.map((b) => (b.min + b.max) / 2);
    const f = appProb.evaluate(midX, 2);
    assert.equal(f.length, 2);
    assert.ok(Number.isFinite(f[0]) && Number.isFinite(f[1]));
  }
});

test('Kiểm thử bộ phân tích biểu thức toán học an toàn (SafeMathParser)', () => {
  const valid = parseSafeMathExpression('(x1 - 2)^2 + sin(pi * x2 / 2)', 3);
  assert.equal(valid.valid, true);
  assert.ok(valid.evaluate);
  const val = valid.evaluate([2, 1, 0]);
  assert.ok(Math.abs(val - 1) < 1e-9);

  const outOfRange = parseSafeMathExpression('x1 + x5', 2);
  assert.equal(outOfRange.valid, false);

  const banned = parseSafeMathExpression('eval(x1)', 2);
  assert.equal(banned.valid, false);

  const jsGlobal = parseSafeMathExpression('window + x1', 2);
  assert.equal(jsGlobal.valid, false);
});

test('Kiểm thử cơ chế Pareto Dominance, Fast Non-Dominated Sorting và Crowding Distance', () => {
  assert.equal(dominatesMin([1, 2], [2, 3]), true);
  assert.equal(dominatesMin([1, 3], [2, 2]), false);
  assert.equal(dominatesMin([1, 2], [1, 2]), false);

  const pop: Individual[] = [
    { x: [0], f: [1, 5] },
    { x: [1], f: [2, 3] },
    { x: [2], f: [4, 1] },
    { x: [3], f: [3, 4] }, // Bị trội bởi [2, 3]
  ];
  const fronts = fastNonDominatedSort(pop, ['min', 'min']);
  assert.equal(fronts.length, 2);
  assert.deepEqual(fronts[0], [0, 1, 2]);
  assert.deepEqual(fronts[1], [3]);

  assignCrowdingDistance(pop, fronts[0]);
  assert.equal(pop[0].crowdingDistance, Infinity);
  assert.equal(pop[2].crowdingDistance, Infinity);
  assert.ok((pop[1].crowdingDistance ?? 0) > 0);

  // Kiểm tra hướng Max
  const maxPop: Individual[] = [
    { x: [0], f: [10, 5] },
    { x: [1], f: [8, 4] }, // Bị trội theo (Max, Max)
    { x: [2], f: [6, 9] },
  ];
  const maxNd = filterNonDominated(maxPop, ['max', 'max']);
  assert.equal(maxNd.length, 2);
});

test('Kiểm thử chỉ số Hypervolume (2D, 3D) và IGD', () => {
  // 2 điểm (1, 3) và (3, 1) với điểm tham chiếu (4, 4):
  // Hình chữ nhật [1,4]x[3,4] = 3*1 = 3, cộng [3,4]x[1,3] = 1*2 = 2 -> Tổng = 5
  const hv2 = computeHypervolume(
    [
      [1, 3],
      [3, 1],
    ],
    [4, 4]
  );
  assert.ok(Math.abs(hv2 - 5) < 1e-9);

  // 1 điểm (1, 1, 1) với điểm tham chiếu (3, 3, 3) -> Thể tích 2*2*2 = 8
  const hv3 = computeHypervolume([[1, 1, 1]], [3, 3, 3]);
  assert.ok(Math.abs(hv3 - 8) < 1e-9);

  // IGD trên tập trùng khớp phải bằng 0
  const ref = [
    [0, 1],
    [0.5, 0.5],
    [1, 0],
  ];
  assert.equal(computeIGD(ref, ref), 0);

  // Không có tập tham chiếu trả về null
  assert.equal(computeIGD([[0, 1]], []), null);
});

test('Kiểm thử chạy thực nghiệm IWO, NSGA-II, tái lập theo Seed và Bài toán tùy chỉnh', () => {
  const config = createDefaultConfigForProblem('ZDT1');
  config.populationSize = 30;
  config.generations = 25;
  config.numRuns = 1;
  config.seed = 12345;

  const run1 = runIWO(ZDT1, config, 12345);
  const run2 = runIWO(ZDT1, config, 12345);
  assert.ok(run1.paretoFront.length > 0);
  assert.deepEqual(
    run1.paretoFront.map((i) => i.f),
    run2.paretoFront.map((i) => i.f)
  );

  const nsg1 = runNSGAII(ZDT1, config, 12345);
  assert.ok(nsg1.paretoFront.length > 0);

  const exp = executeExperimentSync({ config });
  assert.ok(exp.record.iwoStats);
  assert.ok(exp.record.nsgaStats);
  assert.ok(exp.record.iwoStats!.meanHV > 0);
  assert.ok(exp.record.nsgaStats!.meanHV > 0);
  assert.ok(exp.record.iwoStats!.meanIGD !== null);
  assert.ok(exp.record.analysis && exp.record.analysis.summaryPoints.length > 0);

  // Kiểm thử bài toán tùy chỉnh (không tự tạo tập tham chiếu giả -> IGD = null)
  const customSpec = {
    id: 'CUSTOM',
    name: 'Test Custom Min-Max',
    description: 'Test',
    numVariables: 2,
    bounds: [
      { min: 0, max: 5 },
      { min: 0, max: 5 },
    ],
    objectives: [
      { id: 'o1', name: 'f1', formula: 'x1 + x2', direction: 'min' as const },
      { id: 'o2', name: 'f2', formula: 'x1 * x2', direction: 'max' as const },
    ],
  };
  assert.equal(validateCustomProblem(customSpec).valid, true);
  const customProb = buildCustomProblemDefinition(customSpec);
  assert.equal(customProb.hasTrueParetoFront, false);

  const customCfg = createDefaultConfigForProblem('CUSTOM', customSpec);
  customCfg.populationSize = 20;
  customCfg.generations = 15;
  const customExp = executeExperimentSync({ config: customCfg });
  assert.equal(customExp.record.hasReferenceFront, false);
  assert.equal(customExp.record.iwoStats?.meanIGD, null);
  assert.equal(customExp.record.nsgaStats?.meanIGD, null);
});
