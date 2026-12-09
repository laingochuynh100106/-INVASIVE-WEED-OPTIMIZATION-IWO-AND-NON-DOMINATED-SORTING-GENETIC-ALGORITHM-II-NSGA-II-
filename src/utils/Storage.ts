import { CustomProblemSpec, ExperimentConfig, ExperimentRecord } from '../types/optimization';
import { DEFAULT_CUSTOM_PROBLEM } from '../problems/CustomProblem';

const HISTORY_KEY = 'iwo_nsga_history_v1';
const SAVED_CONFIG_KEY = 'iwo_nsga_saved_config_v1';
const CUSTOM_PROBLEM_KEY = 'iwo_nsga_custom_problem_v1';

export function loadExperimentHistory(): ExperimentRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExperimentHistory(records: ExperimentRecord[]): void {
  try {
    // Giữ tối đa 40 bản ghi gần nhất để tránh vượt hạn mức localStorage
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, 40)));
  } catch {
    // Bỏ qua nếu bộ nhớ đầy
  }
}

export function addExperimentToHistory(record: ExperimentRecord): ExperimentRecord[] {
  const current = loadExperimentHistory();
  const updated = [record, ...current].slice(0, 40);
  saveExperimentHistory(updated);
  return updated;
}

export function deleteExperimentFromHistory(id: string): ExperimentRecord[] {
  const current = loadExperimentHistory();
  const updated = current.filter((item) => item.id !== id);
  saveExperimentHistory(updated);
  return updated;
}

export function clearExperimentHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function saveUserConfig(config: ExperimentConfig): void {
  try {
    localStorage.setItem(SAVED_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadSavedUserConfig(): ExperimentConfig | null {
  try {
    const raw = localStorage.getItem(SAVED_CONFIG_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ExperimentConfig;
  } catch {
    return null;
  }
}

export function saveCustomProblem(spec: CustomProblemSpec): void {
  try {
    localStorage.setItem(CUSTOM_PROBLEM_KEY, JSON.stringify(spec));
  } catch {
    // ignore
  }
}

export function loadCustomProblem(): CustomProblemSpec {
  try {
    const raw = localStorage.getItem(CUSTOM_PROBLEM_KEY);
    if (!raw) return DEFAULT_CUSTOM_PROBLEM;
    return JSON.parse(raw) as CustomProblemSpec;
  } catch {
    return DEFAULT_CUSTOM_PROBLEM;
  }
}
