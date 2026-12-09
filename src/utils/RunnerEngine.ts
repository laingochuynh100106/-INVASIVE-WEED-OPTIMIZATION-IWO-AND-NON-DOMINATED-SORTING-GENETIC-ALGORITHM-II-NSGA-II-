import { RawAlgorithmOutput, runIWO } from '../algorithms/IWO';
import { runNSGAII } from '../algorithms/NSGAII';
import { computeConvergenceGeneration } from '../metrics/Convergence';
import { computeHypervolume, computeSharedReferencePoint } from '../metrics/Hypervolume';
import { computeIGD } from '../metrics/IGD';
import { computeSpacing, toMinimizationSpace } from '../metrics/Pareto';
import { resolveProblemDefinition } from '../problems/ProblemRegistry';
import {
  AlgorithmAggregateStats,
  AlgorithmName,
  ExperimentConfig,
  ExperimentRecord,
  GenerationSnapshot,
  ObjectiveDirection,
  ProgressState,
  SingleRunResult,
} from '../types/optimization';
import { generateAutoAnalysis } from './AutoAnalysis';

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const m = mean(arr);
  const v = arr.reduce((acc, x) => acc + (x - m) ** 2, 0) / arr.length;
  return Math.sqrt(v);
}

function finalizeAlgorithmStats(
  algorithm: AlgorithmName,
  rawRuns: { seed: number; output: RawAlgorithmOutput }[],
  refPoint: number[],
  refParetoMin: number[][],
  directions: ObjectiveDirection[]
): AlgorithmAggregateStats {
  const runs: SingleRunResult[] = rawRuns.map((entry, idx) => {
    const history: GenerationSnapshot[] = entry.output.generationRecords.map((rec) => {
      const hv = computeHypervolume(rec.paretoFront, refPoint, directions);
      const igd =
        refParetoMin.length > 0 ? computeIGD(rec.paretoFront, refParetoMin) : null;
      return {
        generation: rec.generation,
        hv,
        igd,
        paretoCount: rec.paretoFront.length,
        convergenceMetric: hv,
        elapsedMs: rec.elapsedMs,
      };
    });

    const hv = computeHypervolume(entry.output.paretoFront, refPoint, directions);
    const igd =
      refParetoMin.length > 0 ? computeIGD(entry.output.paretoFront, refParetoMin) : null;
    const convergenceGeneration = computeConvergenceGeneration(history);
    const spacing = computeSpacing(entry.output.paretoFront);

    return {
      algorithm,
      runIndex: idx + 1,
      seed: entry.seed,
      runtimeMs: entry.output.runtimeMs,
      paretoFront: entry.output.paretoFront,
      hv,
      igd,
      paretoCount: entry.output.paretoFront.length,
      convergenceGeneration,
      spacing,
      history,
    };
  });

  // Chọn lần chạy đại diện (trung vị theo HV) để hiển thị Pareto Front & đường hội tụ
  const sortedByHV = [...runs].sort((a, b) => a.hv - b.hv);
  const representative = sortedByHV[Math.floor(sortedByHV.length / 2)] ?? runs[0];

  const runtimesSec = runs.map((r) => r.runtimeMs / 1000);
  const hvs = runs.map((r) => r.hv);
  const igdVals = runs.map((r) => r.igd).filter((v): v is number => v !== null);
  const counts = runs.map((r) => r.paretoCount);
  const convGens = runs.map((r) => r.convergenceGeneration);
  const spacings = runs.map((r) => r.spacing);

  return {
    algorithm,
    runs,
    meanRuntimeSec: mean(runtimesSec),
    stdRuntimeSec: stdDev(runtimesSec),
    meanHV: mean(hvs),
    stdHV: stdDev(hvs),
    meanIGD: igdVals.length > 0 ? mean(igdVals) : null,
    stdIGD: igdVals.length > 0 ? stdDev(igdVals) : null,
    meanParetoCount: mean(counts),
    stdParetoCount: stdDev(counts),
    meanConvergenceGen: mean(convGens),
    stdConvergenceGen: stdDev(convGens),
    meanSpacing: mean(spacings),
    stdSpacing: stdDev(spacings),
    representativeFront: representative.paretoFront,
    representativeHistory: representative.history,
  };
}

export interface ExecuteExperimentOptions {
  config: ExperimentConfig;
  onProgress?: (progress: ProgressState) => void;
  shouldStop?: () => boolean;
}

/**
 * Thực thi thí nghiệm đầy đủ (đồng nhất bài toán, biến, quần thể, thế hệ, biên và số lần chạy)
 * và tính toán toàn bộ chỉ số với điểm tham chiếu chung.
 */
export function executeExperimentSync({
  config,
  onProgress,
  shouldStop,
}: ExecuteExperimentOptions): { record: ExperimentRecord; stopped: boolean } {
  const problem = resolveProblemDefinition(config.problemId, config.customProblem);
  const objInfos = problem.getObjectivesInfo(config.numVariables, config.numObjectives);
  const directions = objInfos.map((o) => o.direction);
  const totalRunsPerAlgo = Math.max(1, config.numRuns);
  const algoList: AlgorithmName[] =
    config.runMode === 'BOTH' ? ['IWO', 'NSGA-II'] : [config.runMode];

  const totalSteps = algoList.length * totalRunsPerAlgo * config.generations;
  let completedStepsOffset = 0;
  let globalStopped = false;
  const overallStart = performance.now();

  const rawIWO: { seed: number; output: RawAlgorithmOutput }[] = [];
  const rawNSGA: { seed: number; output: RawAlgorithmOutput }[] = [];

  for (const algo of algoList) {
    for (let r = 0; r < totalRunsPerAlgo; r++) {
      if (shouldStop?.()) {
        globalStopped = true;
        break;
      }

      const runSeed = config.seed + r * 97;
      const runner = algo === 'IWO' ? runIWO : runNSGAII;

      const output = runner(problem, config, runSeed, {
        shouldStop,
        onGeneration: (gen, totalGen) => {
          const currentStep = completedStepsOffset + gen;
          const percent = Math.min(100, Math.round((currentStep / Math.max(1, totalSteps)) * 100));
          onProgress?.({
            status: 'running',
            currentAlgorithm: algo,
            problemName: problem.name,
            currentRun: r + 1,
            totalRuns: totalRunsPerAlgo,
            currentGeneration: gen,
            totalGenerations: totalGen,
            percent,
            elapsedMs: performance.now() - overallStart,
          });
        },
      });

      if (algo === 'IWO') rawIWO.push({ seed: runSeed, output });
      else rawNSGA.push({ seed: runSeed, output });

      completedStepsOffset += output.generationRecords.length;
      if (output.stopped) {
        globalStopped = true;
        break;
      }
    }
    if (globalStopped) break;
  }

  // Lấy tập Pareto tham chiếu (nếu bài toán có) và quy về không gian tối thiểu hóa
  const rawReferenceFront = problem.hasTrueParetoFront
    ? problem.getReferenceParetoFront(config.numObjectives, 180)
    : [];
  const refParetoMin = rawReferenceFront.map((pt) => toMinimizationSpace(pt, directions));

  // Thu thập toàn bộ nghiệm để xác định ĐIỂM THAM CHIẾU CHUNG cho cả IWO và NSGA-II
  const allMinPointSets: number[][][] = [];
  if (refParetoMin.length > 0) allMinPointSets.push(refParetoMin);

  for (const entry of rawIWO) {
    allMinPointSets.push(entry.output.paretoFront.map((ind) => ind.normF ?? toMinimizationSpace(ind.f, directions)));
    for (const rec of entry.output.generationRecords) {
      allMinPointSets.push(rec.paretoFront.map((ind) => ind.normF ?? toMinimizationSpace(ind.f, directions)));
    }
  }
  for (const entry of rawNSGA) {
    allMinPointSets.push(entry.output.paretoFront.map((ind) => ind.normF ?? toMinimizationSpace(ind.f, directions)));
    for (const rec of entry.output.generationRecords) {
      allMinPointSets.push(rec.paretoFront.map((ind) => ind.normF ?? toMinimizationSpace(ind.f, directions)));
    }
  }

  const sharedRefPoint = computeSharedReferencePoint(allMinPointSets, config.numObjectives);

  const iwoStats =
    rawIWO.length > 0
      ? finalizeAlgorithmStats('IWO', rawIWO, sharedRefPoint, refParetoMin, directions)
      : undefined;
  const nsgaStats =
    rawNSGA.length > 0
      ? finalizeAlgorithmStats('NSGA-II', rawNSGA, sharedRefPoint, refParetoMin, directions)
      : undefined;

  const analysis = generateAutoAnalysis(iwoStats, nsgaStats, problem.hasTrueParetoFront);

  const record: ExperimentRecord = {
    id: `exp-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    problemId: problem.id,
    problemName: problem.name,
    problemCategory: problem.category,
    objectiveNames: objInfos.map((o) => o.name),
    objectiveDirections: directions,
    config: JSON.parse(JSON.stringify(config)),
    referencePoint: sharedRefPoint,
    hasReferenceFront: problem.hasTrueParetoFront,
    referenceParetoSample: rawReferenceFront,
    iwoStats,
    nsgaStats,
    analysis,
  };

  return { record, stopped: globalStopped };
}
