import { CustomProblemSpec, ExperimentConfig, ProblemDefinition } from '../types/optimization';
import { APPLICATION_PROBLEMS } from './ApplicationProblems';
import { buildCustomProblemDefinition, DEFAULT_CUSTOM_PROBLEM } from './CustomProblem';
import { DTLZ_PROBLEMS } from './DTLZ';
import { KUR_PROBLEM } from './KUR';
import { SCH_PROBLEM } from './SCH';
import { VNT_PROBLEM } from './VNT';
import { ZDT_PROBLEMS } from './ZDTProblems';

export const BUILTIN_PROBLEMS: ProblemDefinition[] = [
  ...ZDT_PROBLEMS,
  SCH_PROBLEM,
  KUR_PROBLEM,
  VNT_PROBLEM,
  ...DTLZ_PROBLEMS,
  ...APPLICATION_PROBLEMS,
];

export const PROBLEM_GROUPS: { label: string; category: ProblemDefinition['category']; problems: ProblemDefinition[] }[] = [
  {
    label: 'Nhóm 1: Bài toán ZDT',
    category: 'ZDT',
    problems: ZDT_PROBLEMS,
  },
  {
    label: 'Nhóm 2: Bài toán chuẩn khác',
    category: 'BENCHMARK',
    problems: [SCH_PROBLEM, KUR_PROBLEM, VNT_PROBLEM, ...DTLZ_PROBLEMS],
  },
  {
    label: 'Nhóm 3: Bài toán ứng dụng thực tế',
    category: 'APPLICATION',
    problems: APPLICATION_PROBLEMS,
  },
];

export function resolveProblemDefinition(
  problemId: string,
  customSpec: CustomProblemSpec = DEFAULT_CUSTOM_PROBLEM
): ProblemDefinition {
  if (problemId === 'CUSTOM') {
    return buildCustomProblemDefinition(customSpec);
  }
  return BUILTIN_PROBLEMS.find((p) => p.id === problemId) ?? ZDT_PROBLEMS[0];
}

export function createDefaultConfigForProblem(
  problemId: string,
  customSpec: CustomProblemSpec = DEFAULT_CUSTOM_PROBLEM
): ExperimentConfig {
  const prob = resolveProblemDefinition(problemId, customSpec);
  return {
    problemId: prob.id,
    customProblem: prob.id === 'CUSTOM' ? customSpec : undefined,
    numVariables: prob.defaultVariables,
    numObjectives: prob.defaultObjectives,
    bounds: prob.getBounds(prob.defaultVariables),
    populationSize: prob.defaultPopulation,
    generations: prob.defaultGenerations,
    numRuns: 1,
    seed: 2025,
    runMode: 'BOTH',
    iwoParams: {
      minSeeds: 0,
      maxSeeds: 5,
      initialSigma: 0.35,
      finalSigma: 0.005,
      modulationIndex: 2.5,
    },
    nsgaParams: {
      crossoverProb: 0.9,
      mutationProb: Number((1 / Math.max(1, prob.defaultVariables)).toFixed(4)),
      selectionMethod: 'binary_tournament',
      crossoverEta: 20,
      mutationEta: 20,
    },
  };
}
