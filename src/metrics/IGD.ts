import { Individual, ObjectiveDirection } from '../types/optimization';
import { toMinimizationSpace } from './Pareto';

/**
 * Tính khoảng cách thế hệ đảo ngược IGD (Inverted Generational Distance).
 * IGD càng nhỏ chứng tỏ tập nghiệm thu được càng sát và bao phủ tốt tập Pareto tham chiếu.
 * Trả về null nếu bài toán chưa có tập Pareto tham chiếu thực sự.
 */
export function computeIGD(
  obtainedFront: Individual[] | number[][],
  referenceFront: number[][],
  directions?: ObjectiveDirection[]
): number | null {
  if (!referenceFront || referenceFront.length === 0) {
    return null;
  }
  if (!obtainedFront || obtainedFront.length === 0) {
    return Infinity;
  }

  const obtainedPts: number[][] = obtainedFront.map((item) => {
    if (Array.isArray(item)) return item;
    if (item.normF) return item.normF;
    return directions ? toMinimizationSpace(item.f, directions) : item.f;
  });

  const refMinPts: number[][] = directions
    ? referenceFront.map((pt) => toMinimizationSpace(pt, directions))
    : referenceFront;

  let sumMinDist = 0;
  const m = refMinPts[0].length;

  for (let i = 0; i < refMinPts.length; i++) {
    const r = refMinPts[i];
    let minDistSq = Infinity;
    for (let j = 0; j < obtainedPts.length; j++) {
      const o = obtainedPts[j];
      let dSq = 0;
      for (let k = 0; k < m; k++) {
        const diff = r[k] - o[k];
        dSq += diff * diff;
      }
      if (dSq < minDistSq) {
        minDistSq = dSq;
      }
    }
    sumMinDist += Math.sqrt(minDistSq);
  }

  return sumMinDist / refMinPts.length;
}
