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
import { AlgorithmGenerationRecord, RawAlgorithmOutput, RunCallbacks } from './IWO';

/**
 * Cài đặt đầy đủ thuật toán NSGA-II (Deb et al., 2002):
 * Fast Non-Dominated Sorting, Crowding Distance, Tournament Selection,
 * Simulated Binary Crossover (SBX), Polynomial Mutation và Elitist Replacement.
 */
export function runNSGAII(
  problem: ProblemDefinition,
  config: ExperimentConfig,
  seed: number,
  callbacks: RunCallbacks = {}
): RawAlgorithmOutput {
  const tStart = performance.now();
  const rng = new SeededRandom(seed);
  const { numVariables, numObjectives, bounds, populationSize, generations, nsgaParams } = config;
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

  // Toán tử so sánh Crowded-Comparison (rank nhỏ hơn tốt hơn; cùng rank thì crowdingDistance lớn hơn tốt hơn)
  const crowdedBetter = (a: Individual, b: Individual): boolean => {
    const ra = a.rank ?? 9999;
    const rb = b.rank ?? 9999;
    if (ra < rb) return true;
    if (ra > rb) return false;
    return (a.crowdingDistance ?? 0) > (b.crowdingDistance ?? 0);
  };

  const selectParent = (pop: Individual[]): Individual => {
    const i1 = rng.int(0, pop.length - 1);
    const i2 = rng.int(0, pop.length - 1);
    if (nsgaParams.selectionMethod === 'random_tournament') {
      const i3 = rng.int(0, pop.length - 1);
      let best = pop[i1];
      if (crowdedBetter(pop[i2], best)) best = pop[i2];
      if (crowdedBetter(pop[i3], best)) best = pop[i3];
      return best;
    }
    return crowdedBetter(pop[i1], pop[i2]) ? pop[i1] : pop[i2];
  };

  // Simulated Binary Crossover (SBX)
  const sbxCrossover = (p1: Individual, p2: Individual): [number[], number[]] => {
    const c1 = [...p1.x];
    const c2 = [...p2.x];
    if (rng.next() > nsgaParams.crossoverProb) {
      return [c1, c2];
    }

    const etaC = Math.max(1, nsgaParams.crossoverEta || 20);
    for (let j = 0; j < numVariables; j++) {
      if (rng.next() <= 0.5) {
        const y1 = Math.min(p1.x[j], p2.x[j]);
        const y2 = Math.max(p1.x[j], p2.x[j]);
        const yl = bounds[j].min;
        const yu = bounds[j].max;

        if (Math.abs(y2 - y1) > 1e-12) {
          const rand = rng.next();
          let beta = 1 + (2 * (y1 - yl)) / (y2 - y1);
          let alpha = 2 - Math.pow(beta, -(etaC + 1));
          let betaq =
            rand <= 1 / alpha
              ? Math.pow(rand * alpha, 1 / (etaC + 1))
              : Math.pow(1 / (2 - rand * alpha), 1 / (etaC + 1));
          let child1 = 0.5 * (y1 + y2 - betaq * (y2 - y1));

          beta = 1 + (2 * (yu - y2)) / (y2 - y1);
          alpha = 2 - Math.pow(beta, -(etaC + 1));
          betaq =
            rand <= 1 / alpha
              ? Math.pow(rand * alpha, 1 / (etaC + 1))
              : Math.pow(1 / (2 - rand * alpha), 1 / (etaC + 1));
          let child2 = 0.5 * (y1 + y2 + betaq * (y2 - y1));

          child1 = clampVar(child1, j);
          child2 = clampVar(child2, j);
          if (rng.next() <= 0.5) {
            c1[j] = child2;
            c2[j] = child1;
          } else {
            c1[j] = child1;
            c2[j] = child2;
          }
        }
      }
    }
    return [c1, c2];
  };

  // Polynomial Mutation
  const polynomialMutation = (x: number[]): number[] => {
    const etaM = Math.max(1, nsgaParams.mutationEta || 20);
    const out = [...x];
    for (let j = 0; j < numVariables; j++) {
      if (rng.next() <= nsgaParams.mutationProb) {
        const y = out[j];
        const yl = bounds[j].min;
        const yu = bounds[j].max;
        const span = yu - yl;
        if (span <= 1e-12) continue;

        const delta1 = (y - yl) / span;
        const delta2 = (yu - y) / span;
        const rnd = rng.next();
        const mutPow = 1 / (etaM + 1);
        let deltaq: number;

        if (rnd <= 0.5) {
          const xy = 1 - delta1;
          const val = 2 * rnd + (1 - 2 * rnd) * Math.pow(xy, etaM + 1);
          deltaq = Math.pow(val, mutPow) - 1;
        } else {
          const xy = 1 - delta2;
          const val = 2 * (1 - rnd) + 2 * (rnd - 0.5) * Math.pow(xy, etaM + 1);
          deltaq = 1 - Math.pow(val, mutPow);
        }

        out[j] = clampVar(y + deltaq * span, j);
      }
    }
    return out;
  };

  // Bước 1: Khởi tạo quần thể ban đầu
  let population: Individual[] = Array.from({ length: populationSize }, () => {
    const x = bounds.slice(0, numVariables).map((b) => rng.range(b.min, b.max));
    return createIndividual(x);
  });

  const initialFronts = fastNonDominatedSort(population, directions);
  for (const front of initialFronts) {
    assignCrowdingDistance(population, front);
  }

  const generationRecords: AlgorithmGenerationRecord[] = [];
  const totalGen = Math.max(1, generations);
  let stopped = false;

  for (let gen = 1; gen <= totalGen; gen++) {
    if (callbacks.shouldStop?.()) {
      stopped = true;
      break;
    }

    // Tạo quần thể con Q_t thông qua lựa chọn, lai ghép SBX và đột biến đa thức
    const offspring: Individual[] = [];
    while (offspring.length < populationSize) {
      const p1 = selectParent(population);
      const p2 = selectParent(population);
      const [c1x, c2x] = sbxCrossover(p1, p2);
      offspring.push(createIndividual(polynomialMutation(c1x)));
      if (offspring.length < populationSize) {
        offspring.push(createIndividual(polynomialMutation(c2x)));
      }
    }

    // Kết hợp P_t và Q_t -> R_t (kích thước 2N)
    const combined = population.concat(offspring);
    const fronts = fastNonDominatedSort(combined, directions);

    // Chọn lọc tinh hoa (Elitist Replacement) theo từng tầng không trội và Crowding Distance
    const nextPop: Individual[] = [];
    for (const front of fronts) {
      assignCrowdingDistance(combined, front);
      if (nextPop.length + front.length <= populationSize) {
        for (const idx of front) nextPop.push(combined[idx]);
      } else {
        const sortedFront = [...front].sort(
          (a, b) => (combined[b].crowdingDistance ?? 0) - (combined[a].crowdingDistance ?? 0)
        );
        const remaining = populationSize - nextPop.length;
        for (let k = 0; k < remaining; k++) {
          nextPop.push(combined[sortedFront[k]]);
        }
        break;
      }
    }

    population = nextPop;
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
