import { Individual, ObjectiveDirection } from '../types/optimization';
import { toMinimizationSpace } from './Pareto';

/**
 * Tạo điểm tham chiếu chung cho cả hai thuật toán trong không gian tối thiểu hóa
 */
export function computeSharedReferencePoint(
  allPointsList: number[][][],
  numObjectives: number
): number[] {
  const maxVals = new Array<number>(numObjectives).fill(-Infinity);
  const minVals = new Array<number>(numObjectives).fill(Infinity);

  for (const pts of allPointsList) {
    for (const p of pts) {
      for (let k = 0; k < numObjectives; k++) {
        if (p[k] > maxVals[k]) maxVals[k] = p[k];
        if (p[k] < minVals[k]) minVals[k] = p[k];
      }
    }
  }

  return maxVals.map((mx, k) => {
    if (!Number.isFinite(mx)) return 1.1;
    const span = Math.max(1e-3, mx - minVals[k]);
    return mx + 0.1 * span;
  });
}

/**
 * Tính Hypervolume chính xác cho 2 mục tiêu bằng thuật toán quét (sweep-line)
 */
function hypervolume2D(points: number[][], refPoint: number[]): number {
  const valid = points
    .filter((p) => p[0] < refPoint[0] && p[1] < refPoint[1])
    .sort((a, b) => a[0] - b[0]);

  if (valid.length === 0) return 0;

  let hv = 0;
  let prevY = refPoint[1];

  for (let i = 0; i < valid.length; i++) {
    const [x, y] = valid[i];
    if (y < prevY) {
      const width = refPoint[0] - x;
      const height = prevY - y;
      hv += width * height;
      prevY = y;
    }
  }
  return hv;
}

/**
 * Tính Hypervolume chính xác cho 3 mục tiêu bằng phương pháp cắt lớp theo trục f3
 */
function hypervolume3D(points: number[][], refPoint: number[]): number {
  const valid = points
    .filter((p) => p[0] < refPoint[0] && p[1] < refPoint[1] && p[2] < refPoint[2])
    .sort((a, b) => a[2] - b[2]);

  if (valid.length === 0) return 0;

  let hv = 0;
  const active2D: number[][] = [];

  for (let i = 0; i < valid.length; i++) {
    active2D.push([valid[i][0], valid[i][1]]);
    const nextZ = i + 1 < valid.length ? valid[i + 1][2] : refPoint[2];
    const dz = nextZ - valid[i][2];
    if (dz > 0) {
      hv += dz * hypervolume2D(active2D, [refPoint[0], refPoint[1]]);
    }
  }

  return hv;
}

// Sinh chuỗi Halton tất định cho tích phân Hypervolume nhiều hơn 3 chiều
function haltonValue(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

function hypervolumeNDHalton(points: number[][], refPoint: number[]): number {
  const m = refPoint.length;
  const valid = points.filter((p) => p.every((v, k) => v < refPoint[k]));
  if (valid.length === 0) return 0;

  const ideal = new Array<number>(m).fill(Infinity);
  for (const p of valid) {
    for (let k = 0; k < m; k++) {
      if (p[k] < ideal[k]) ideal[k] = p[k];
    }
  }

  let boxVolume = 1;
  for (let k = 0; k < m; k++) {
    boxVolume *= Math.max(0, refPoint[k] - ideal[k]);
  }
  if (boxVolume <= 0) return 0;

  const primes = [2, 3, 5, 7, 11, 13, 17, 19];
  const samples = 12000;
  let dominatedCount = 0;

  for (let s = 1; s <= samples; s++) {
    let isDom = false;
    for (let i = 0; i < valid.length; i++) {
      let allLe = true;
      for (let k = 0; k < m; k++) {
        const coord = ideal[k] + haltonValue(s, primes[k]) * (refPoint[k] - ideal[k]);
        if (valid[i][k] > coord) {
          allLe = false;
          break;
        }
      }
      if (allLe) {
        isDom = true;
        break;
      }
    }
    if (isDom) dominatedCount++;
  }

  return boxVolume * (dominatedCount / samples);
}

/**
 * Tính chỉ số Hypervolume (HV) trên tập nghiệm Pareto với điểm tham chiếu xác định
 */
export function computeHypervolume(
  front: Individual[] | number[][],
  refPoint: number[],
  directions?: ObjectiveDirection[]
): number {
  if (front.length === 0 || refPoint.length === 0) return 0;

  const points: number[][] = front.map((item) => {
    if (Array.isArray(item)) return item;
    if (item.normF) return item.normF;
    return directions ? toMinimizationSpace(item.f, directions) : item.f;
  });

  const m = refPoint.length;
  if (m === 2) return hypervolume2D(points, refPoint);
  if (m === 3) return hypervolume3D(points, refPoint);
  return hypervolumeNDHalton(points, refPoint);
}
