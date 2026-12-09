import { Individual, ObjectiveDirection } from '../types/optimization';

/**
 * Quy đổi vector hàm mục tiêu về không gian tối thiểu hóa (Min)
 */
export function toMinimizationSpace(f: number[], directions: ObjectiveDirection[]): number[] {
  return f.map((val, idx) => (directions[idx] === 'max' ? -val : val));
}

/**
 * Kiểm tra cá thể A có trội (dominate) cá thể B trong không gian tối thiểu hóa hay không
 */
export function dominatesMin(a: number[], b: number[]): boolean {
  let strictlyBetter = false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] > b[i]) return false;
    if (a[i] < b[i]) strictlyBetter = true;
  }
  return strictlyBetter;
}

/**
 * Lọc tập nghiệm không bị trội (Pareto Front) từ quần thể
 */
export function filterNonDominated(
  population: Individual[],
  directions: ObjectiveDirection[]
): Individual[] {
  const norms = population.map((ind) => ind.normF ?? toMinimizationSpace(ind.f, directions));
  const nonDominated: Individual[] = [];

  for (let i = 0; i < population.length; i++) {
    let dominated = false;
    for (let j = 0; j < population.length; j++) {
      if (i !== j && dominatesMin(norms[j], norms[i])) {
        dominated = true;
        break;
      }
    }
    if (!dominated) {
      // Loại bỏ các điểm trùng hệt nhau trong không gian mục tiêu để tránh phồng số lượng nghiệm giả
      const isDuplicate = nonDominated.some((kept) =>
        kept.f.every((v, k) => Math.abs(v - population[i].f[k]) < 1e-9)
      );
      if (!isDuplicate) {
        nonDominated.push({ ...population[i], normF: norms[i] });
      }
    }
  }

  return nonDominated.sort((a, b) => (a.normF![0] ?? 0) - (b.normF![0] ?? 0));
}

/**
 * Phân tầng không trội nhanh (Fast Non-Dominated Sorting - Deb et al. 2002)
 */
export function fastNonDominatedSort(
  population: Individual[],
  directions: ObjectiveDirection[]
): number[][] {
  const n = population.length;
  const norms = population.map((ind) => {
    const nf = ind.normF ?? toMinimizationSpace(ind.f, directions);
    ind.normF = nf;
    return nf;
  });

  const S: number[][] = Array.from({ length: n }, () => []);
  const domCount = new Int32Array(n);
  const fronts: number[][] = [[]];

  for (let p = 0; p < n; p++) {
    for (let q = 0; q < n; q++) {
      if (p === q) continue;
      if (dominatesMin(norms[p], norms[q])) {
        S[p].push(q);
      } else if (dominatesMin(norms[q], norms[p])) {
        domCount[p]++;
      }
    }
    if (domCount[p] === 0) {
      population[p].rank = 0;
      fronts[0].push(p);
    }
  }

  let i = 0;
  while (fronts[i] && fronts[i].length > 0) {
    const nextFront: number[] = [];
    for (const p of fronts[i]) {
      for (const q of S[p]) {
        domCount[q]--;
        if (domCount[q] === 0) {
          population[q].rank = i + 1;
          nextFront.push(q);
        }
      }
    }
    i++;
    if (nextFront.length > 0) {
      fronts.push(nextFront);
    } else {
      break;
    }
  }

  return fronts;
}

/**
 * Tính khoảng cách đông đúc (Crowding Distance) cho một tầng Pareto
 */
export function assignCrowdingDistance(population: Individual[], frontIndices: number[]): void {
  const l = frontIndices.length;
  if (l === 0) return;

  for (const idx of frontIndices) {
    population[idx].crowdingDistance = 0;
  }
  if (l <= 2) {
    for (const idx of frontIndices) {
      population[idx].crowdingDistance = Infinity;
    }
    return;
  }

  const m = population[frontIndices[0]].f.length;
  for (let obj = 0; obj < m; obj++) {
    const sorted = [...frontIndices].sort(
      (a, b) => (population[a].normF![obj] ?? 0) - (population[b].normF![obj] ?? 0)
    );
    population[sorted[0]].crowdingDistance = Infinity;
    population[sorted[l - 1]].crowdingDistance = Infinity;

    const fMin = population[sorted[0]].normF![obj];
    const fMax = population[sorted[l - 1]].normF![obj];
    const range = fMax - fMin;
    if (range < 1e-12) continue;

    for (let k = 1; k < l - 1; k++) {
      const prev = population[sorted[k - 1]].normF![obj];
      const next = population[sorted[k + 1]].normF![obj];
      const current = population[sorted[k]].crowdingDistance ?? 0;
      if (Number.isFinite(current)) {
        population[sorted[k]].crowdingDistance = current + (next - prev) / range;
      }
    }
  }
}

/**
 * Chỉ số Schott's Spacing đánh giá độ phân bố đều của tập nghiệm Pareto (càng nhỏ càng đều)
 */
export function computeSpacing(front: Individual[]): number {
  if (front.length < 2) return 0;
  const distances: number[] = [];
  const m = front[0].f.length;

  for (let i = 0; i < front.length; i++) {
    let minD = Infinity;
    for (let j = 0; j < front.length; j++) {
      if (i === j) continue;
      let manhattan = 0;
      for (let k = 0; k < m; k++) {
        manhattan += Math.abs((front[i].normF?.[k] ?? front[i].f[k]) - (front[j].normF?.[k] ?? front[j].f[k]));
      }
      if (manhattan < minD) minD = manhattan;
    }
    distances.push(minD);
  }

  const meanD = distances.reduce((a, b) => a + b, 0) / distances.length;
  const variance = distances.reduce((acc, d) => acc + (d - meanD) ** 2, 0) / distances.length;
  return Math.sqrt(variance);
}
