import { GenerationSnapshot } from '../types/optimization';

/**
 * Xác định số thế hệ hội tụ từ chuỗi lịch sử HV/IGD thực tế theo từng thế hệ.
 * Định nghĩa rõ ràng: Thế hệ đầu tiên đạt >= 95% giá trị Hypervolume cuối cùng (hoặc duy trì ổn định trong vùng hội tụ).
 */
export function computeConvergenceGeneration(history: GenerationSnapshot[]): number {
  if (history.length === 0) return 0;
  const finalHV = history[history.length - 1].hv;
  if (finalHV <= 1e-12) {
    return history[history.length - 1].generation;
  }

  const threshold = finalHV * 0.95;
  for (let i = 0; i < history.length; i++) {
    if (history[i].hv >= threshold) {
      return history[i].generation;
    }
  }
  return history[history.length - 1].generation;
}
