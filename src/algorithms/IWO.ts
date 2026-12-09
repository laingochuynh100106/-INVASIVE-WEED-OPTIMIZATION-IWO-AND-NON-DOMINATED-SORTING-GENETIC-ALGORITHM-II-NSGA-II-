import {
  ExperimentConfig,
  Individual,
  ProblemDefinition,
} from '../types/optimization';
import {
  assignCrowdingDistance,
  fastNonDominatedSort,
  filterNonDominated,
  toMinimizationSpace,
} from '../metrics/Pareto';
import { SeededRandom } from '../utils/Random';

export interface AlgorithmGenerationRecord {
  generation: number;
  elapsedMs: number;
  paretoFront: Individual[];
}

export interface RawAlgorithmOutput {
  paretoFront: Individual[];
  generationRecords: AlgorithmGenerationRecord[];
  runtimeMs: number;
  stopped: boolean;
}

export interface RunCallbacks {
  onGeneration?: (gen: number, totalGen: number, elapsedMs: number) => void;
  shouldStop?: () => boolean;
}

/**
 * Cài đặt thuật toán Invasive Weed Optimization (IWO) mở rộng cho bài toán tối ưu đa mục tiêu.
 * Sử dụng Fast Non-Dominated Sorting + Crowding Distance để xếp hạng chất lượng cỏ dại và
 * cạnh tranh sinh tồn nhằm duy trì tập nghiệm Pareto đa dạng.
 */
export function runIWO(
  problem: ProblemDefinition,
  config: ExperimentConfig,
  seed: number,
  callbacks: RunCallbacks = {}
): RawAlgorithmOutput {
  const tStart = performance.now();
  const rng = new SeededRandom(seed);
  const { numVariables, numObjectives, bounds, populationSize, generations, iwoParams } = config;
  const directions = problem.getObjectivesInfo(numVariables, numObjectives).map((o) => o.direction);

  const clampVar = (val: number, j: number): number => {
    const { min, max } = bounds[j];
    if (val < min) return min;
    if (val > max) return max;
    return val;
  };

  const createIndividual = (x: number[]): Individual => {
    const f = problem.evaluate(x, numObjectives);
    return {
      x,
      f,
      normF: toMinimizationSpace(f, directions),
    };
  };

  // Bước 1: Khởi tạo quần thể cỏ dại ban đầu ngẫu nhiên trong miền giới hạn
  let population: Individual[] = Array.from({ length: populationSize }, () => {
    const x = bounds.slice(0, numVariables).map((b) => rng.range(b.min, b.max));
    return createIndividual(x);
  });

  const rankAndSortPopulation = (pop: Individual[]) => {
    const fronts = fastNonDominatedSort(pop, directions);
    for (const front of fronts) {
      assignCrowdingDistance(pop, front);
    }
    pop.sort((a, b) => {
      const ra = a.rank ?? 9999;
      const rb = b.rank ?? 9999;
      if (ra !== rb) return ra - rb;
      return (b.crowdingDistance ?? 0) - (a.crowdingDistance ?? 0);
    });
  };

  rankAndSortPopulation(population);

  const generationRecords: AlgorithmGenerationRecord[] = [];
  const totalGen = Math.max(1, generations);
  let stopped = false;

  for (let gen = 1; gen <= totalGen; gen++) {
    if (callbacks.shouldStop?.()) {
      stopped = true;
      break;
    }

    // Bước 2: Cập nhật độ lệch chuẩn không gian theo thế hệ hiện tại
    const progressRatio = (totalGen - gen) / Math.max(1, totalGen - 1);
    const sigma =
      Math.pow(Math.max(0, progressRatio), iwoParams.modulationIndex) *
        (iwoParams.initialSigma - iwoParams.finalSigma) +
      iwoParams.finalSigma;

    // Nhóm nghiệm Rank 0 làm điểm tham chiếu định hướng nhẹ (duy trì khai thác)
    const elitePool = population.filter((ind) => ind.rank === 0);
    const nPop = population.length;

    // Bước 3 & 4: Sinh sản số lượng hạt tỷ lệ theo thứ hạng đa mục tiêu và phát tán phân phối chuẩn
    const seeds: Individual[] = [];
    for (let i = 0; i < nPop; i++) {
      // Chất lượng chuẩn hóa từ 1 (tốt nhất) xuống 0 (kém nhất)
      const quality = nPop > 1 ? 1 - i / (nPop - 1) : 1;
      const numSeeds = Math.floor(
        iwoParams.minSeeds + (iwoParams.maxSeeds - iwoParams.minSeeds) * quality
      );
      const parent = population[i];

      for (let s = 0; s < numSeeds; s++) {
        const childX = new Array<number>(numVariables);
        const useEliteGuidance = elitePool.length > 0 && rng.next() < 0.15;
        const elite = useEliteGuidance ? elitePool[rng.int(0, elitePool.length - 1)] : null;

        for (let j = 0; j < numVariables; j++) {
          const span = bounds[j].max - bounds[j].min;
          const step = rng.nextGaussian(0, sigma * span);
          let val = parent.x[j] + step;
          if (elite) {
            val += rng.next() * 0.5 * (elite.x[j] - parent.x[j]);
          }
          childX[j] = clampVar(val, j);
        }
        seeds.push(createIndividual(childX));
      }
    }

    // Bước 5 & 6: Hợp nhất quần thể và cạnh tranh sinh tồn giữ lại N cá thể tốt nhất & đa dạng nhất
    const combined = population.concat(seeds);
    rankAndSortPopulation(combined);
    population = combined.slice(0, populationSize);

    const elapsedMs = performance.now() - tStart;
    const currentFront = filterNonDominated(population, directions);

    generationRecords.push({
      generation: gen,
      elapsedMs,
      paretoFront: currentFront,
    });

    callbacks.onGeneration?.(gen, totalGen, elapsedMs);
  }

  const runtimeMs = performance.now() - tStart;
  const finalFront = filterNonDominated(population, directions);

  return {
    paretoFront: finalFront,
    generationRecords,
    runtimeMs,
    stopped,
  };
}
