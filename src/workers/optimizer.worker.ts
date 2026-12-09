import { ExperimentConfig, ProgressState } from '../types/optimization';
import { executeExperimentSync } from '../utils/RunnerEngine';

// Web Worker chạy thuật toán IWO và NSGA-II ở luồng nền để tránh treo giao diện

let stopRequested = false;

self.onmessage = (event: MessageEvent) => {
  const { type, payload } = event.data as { type: string; payload?: ExperimentConfig };

  if (type === 'STOP') {
    stopRequested = true;
    return;
  }

  if (type === 'START' && payload) {
    stopRequested = false;
    try {
      let lastReportTime = 0;
      const result = executeExperimentSync({
        config: payload,
        shouldStop: () => stopRequested,
        onProgress: (progress: ProgressState) => {
          const now = performance.now();
          // Tiết chế tần suất gửi thông điệp về UI (~20fps) hoặc tại thế hệ đầu/cuối
          if (
            now - lastReportTime >= 50 ||
            progress.currentGeneration === 1 ||
            progress.currentGeneration === progress.totalGenerations
          ) {
            lastReportTime = now;
            self.postMessage({ type: 'PROGRESS', payload: progress });
          }
        },
      });

      self.postMessage({
        type: result.stopped ? 'STOPPED' : 'COMPLETED',
        payload: result.record,
      });
    } catch (err) {
      self.postMessage({
        type: 'ERROR',
        payload: err instanceof Error ? err.message : 'Lỗi không xác định khi chạy thuật toán.',
      });
    }
  }
};
