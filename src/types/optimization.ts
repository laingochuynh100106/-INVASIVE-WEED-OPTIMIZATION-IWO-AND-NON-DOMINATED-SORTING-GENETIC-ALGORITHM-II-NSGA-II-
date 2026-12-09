// Định nghĩa các kiểu dữ liệu dùng chung cho bài toán, thuật toán và kết quả thực nghiệm

export type ObjectiveDirection = 'min' | 'max';

export type ProblemCategory = 'ZDT' | 'BENCHMARK' | 'APPLICATION' | 'CUSTOM';

export type AlgorithmName = 'IWO' | 'NSGA-II';

export type RunMode = 'BOTH' | 'IWO' | 'NSGA-II';

export type SelectionMethod = 'binary_tournament' | 'random_tournament';

export type RunStatus = 'idle' | 'running' | 'completed' | 'stopped' | 'failed';

export type NavigationTab =
  | 'home'
  | 'intro'
  | 'problem'
  | 'runner'
  | 'comparison'
  | 'history'
  | 'report';

export interface VariableBound {
  min: number;
  max: number;
  label?: string;
}

export interface ObjectiveFormulaInfo {
  name: string;
  formula: string;
  direction: ObjectiveDirection;
  unit?: string;
}

export interface CustomObjectiveInput {
  id: string;
  name: string;
  formula: string;
  direction: ObjectiveDirection;
}

export interface CustomProblemSpec {
  id: string;
  name: string;
  description: string;
  numVariables: number;
  bounds: VariableBound[];
  objectives: CustomObjectiveInput[];
}

export interface ProblemDefinition {
  id: string;
  shortName: string;
  name: string;
  category: ProblemCategory;
  description: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Khó' | 'Rất khó';
  defaultVariables: number;
  minVariables: number;
  maxVariables: number;
  allowVariableChange: boolean;
  defaultObjectives: number;
  minObjectives: number;
  maxObjectives: number;
  allowObjectiveChange: boolean;
  defaultPopulation: number;
  defaultGenerations: number;
  boundsDescription: string;
  optimizationGoal: string;
  applicationContext?: string;
  hasTrueParetoFront: boolean;
  referenceParetoNote?: string;
  getBounds: (numVars: number) => VariableBound[];
  getObjectivesInfo: (numVars: number, numObjs: number) => ObjectiveFormulaInfo[];
  evaluate: (x: number[], numObjs: number) => number[];
  getReferenceParetoFront: (numObjs: number, count?: number) => number[][];
}

export interface IWOParams {
  minSeeds: number;
  maxSeeds: number;
  initialSigma: number;
  finalSigma: number;
  modulationIndex: number;
}

export interface NSGAIIParams {
  crossoverProb: number;
  mutationProb: number;
  selectionMethod: SelectionMethod;
  crossoverEta: number;
  mutationEta: number;
}

export interface ExperimentConfig {
  problemId: string;
  customProblem?: CustomProblemSpec;
  numVariables: number;
  numObjectives: number;
  bounds: VariableBound[];
  populationSize: number;
  generations: number;
  numRuns: number;
  seed: number;
  runMode: RunMode;
  iwoParams: IWOParams;
  nsgaParams: NSGAIIParams;
}

export interface Individual {
  x: number[];
  f: number[]; // Giá trị hàm mục tiêu gốc (theo Min hoặc Max của bài toán)
  normF?: number[]; // Giá trị quy đổi về bài toán tối thiểu hóa (-f nếu là Max)
  rank?: number;
  crowdingDistance?: number;
}

export interface GenerationSnapshot {
  generation: number;
  hv: number;
  igd: number | null;
  paretoCount: number;
  convergenceMetric: number;
  elapsedMs: number;
}

export interface SingleRunResult {
  algorithm: AlgorithmName;
  runIndex: number;
  seed: number;
  runtimeMs: number;
  paretoFront: Individual[];
  hv: number;
  igd: number | null;
  paretoCount: number;
  convergenceGeneration: number;
  spacing: number;
  history: GenerationSnapshot[];
}

export interface AlgorithmAggregateStats {
  algorithm: AlgorithmName;
  runs: SingleRunResult[];
  meanRuntimeSec: number;
  stdRuntimeSec: number;
  meanHV: number;
  stdHV: number;
  meanIGD: number | null;
  stdIGD: number | null;
  meanParetoCount: number;
  stdParetoCount: number;
  meanConvergenceGen: number;
  stdConvergenceGen: number;
  meanSpacing: number;
  stdSpacing: number;
  representativeFront: Individual[];
  representativeHistory: GenerationSnapshot[];
}

export interface AutoAnalysisResult {
  fasterAlgorithm: AlgorithmName | 'Hòa' | null;
  higherHVAlgorithm: AlgorithmName | 'Hòa' | null;
  lowerIGDAlgorithm: AlgorithmName | 'Hòa' | null;
  moreParetoAlgorithm: AlgorithmName | 'Hòa' | null;
  betterDiversityAlgorithm: AlgorithmName | 'Hòa' | null;
  moreStableAlgorithm: AlgorithmName | 'Hòa' | null;
  summaryPoints: string[];
  tradeoffConclusion: string;
}

export interface ExperimentRecord {
  id: string;
  timestamp: string;
  problemId: string;
  problemName: string;
  problemCategory: ProblemCategory;
  objectiveNames: string[];
  objectiveDirections: ObjectiveDirection[];
  config: ExperimentConfig;
  referencePoint: number[];
  hasReferenceFront: boolean;
  referenceParetoSample: number[][];
  iwoStats?: AlgorithmAggregateStats;
  nsgaStats?: AlgorithmAggregateStats;
  analysis?: AutoAnalysisResult;
}

export interface ProgressState {
  status: RunStatus;
  currentAlgorithm: AlgorithmName | null;
  problemName: string;
  currentRun: number;
  totalRuns: number;
  currentGeneration: number;
  totalGenerations: number;
  percent: number;
  elapsedMs: number;
  errorMessage?: string;
}
