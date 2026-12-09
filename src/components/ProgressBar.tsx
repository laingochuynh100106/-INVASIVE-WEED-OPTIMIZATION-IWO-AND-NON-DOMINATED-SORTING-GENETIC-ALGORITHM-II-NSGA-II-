import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, OctagonX, Play, RotateCcw, Square } from 'lucide-react';
import { ProgressState } from '../types/optimization';

interface ProgressBarProps {
  progress: ProgressState;
  onStart: () => void;
  onStop: () => void;
  onRerunSameSeed: () => void;
  canRun: boolean;
}

const STATUS_LABELS: Record<ProgressState['status'], string> = {
  idle: 'Đang chờ',
  running: 'Đang chạy',
  completed: 'Hoàn thành',
  stopped: 'Đã dừng',
  failed: 'Thất bại',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  onStart,
  onStop,
  onRerunSameSeed,
  canRun,
}) => {
  const isRunning = progress.status === 'running';

  const renderStatusIcon = () => {
    switch (progress.status) {
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />;
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case 'stopped':
        return <OctagonX className="h-4 w-4 text-amber-600" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-rose-600" />;
      default:
        return <Clock className="h-4 w-4 text-slate-500" />;
    }
  };

  const statusTextColor =
    progress.status === 'completed'
      ? 'text-emerald-700'
      : progress.status === 'running'
      ? 'text-blue-700'
      : progress.status === 'stopped'
      ? 'text-amber-700'
      : progress.status === 'failed'
      ? 'text-rose-700'
      : 'text-slate-600';

  return (
    <section className="surface-card p-5" aria-label="Tiến trình thực thi thuật toán">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Theo dõi tiến trình thực nghiệm</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${statusTextColor}`}>
              {renderStatusIcon()}
              <span>Trạng thái: {STATUS_LABELS[progress.status]}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Thuật toán:{' '}
              <strong className="font-semibold text-slate-800">
                {progress.currentAlgorithm ?? 'Chưa kích hoạt'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Bài toán: <strong className="font-semibold text-slate-800">{progress.problemName}</strong>
            </span>
            {progress.totalRuns > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Lần chạy {progress.currentRun}/{progress.totalRuns}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRunning ? (
            <>
              <button
                type="button"
                onClick={onStart}
                disabled={!canRun}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Bắt đầu chạy</span>
              </button>
              <button
                type="button"
                onClick={onRerunSameSeed}
                disabled={!canRun}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Chạy lại cùng Seed</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 whitespace-nowrap"
            >
              <Square className="h-4 w-4" />
              <span>Dừng quá trình chạy</span>
            </button>
          )}
        </div>
      </div>

      {/* Thanh tiến trình phản ánh đúng số thế hệ thực tế */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
          <span className="font-mono tabular-nums">
            Thế hệ: {progress.currentGeneration} / {progress.totalGenerations}
          </span>
          <span className="font-mono tabular-nums">
            {progress.percent}% · {(progress.elapsedMs / 1000).toFixed(2)}s
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full transition-all duration-150 ${
              progress.status === 'failed'
                ? 'bg-rose-500'
                : progress.status === 'stopped'
                ? 'bg-amber-500'
                : progress.status === 'completed'
                ? 'bg-emerald-600'
                : 'bg-blue-600'
            }`}
            style={{ width: `${progress.percent}%` }}
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {progress.status === 'completed' && (
        <div
          className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          role="status"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Đã hoàn thành chạy thực nghiệm trong {(progress.elapsedMs / 1000).toFixed(3)} giây. Bảng số liệu, biểu đồ Pareto Front và nhận xét đã được cập nhật từ kết quả thực tế.
          </span>
        </div>
      )}

      {progress.status === 'stopped' && (
        <div
          className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
          role="status"
        >
          <OctagonX className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Quá trình chạy đã được dừng bởi người dùng. Các thế hệ đã tính xong vẫn được thống kê bên dưới.
          </span>
        </div>
      )}

      {progress.status === 'failed' && progress.errorMessage && (
        <div
          className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Lỗi thực thi: {progress.errorMessage}</span>
        </div>
      )}
    </section>
  );
};
