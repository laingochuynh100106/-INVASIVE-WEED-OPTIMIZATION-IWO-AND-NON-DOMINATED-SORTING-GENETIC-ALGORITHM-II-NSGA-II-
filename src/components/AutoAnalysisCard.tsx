import React from 'react';
import { Sparkles } from 'lucide-react';
import { ExperimentRecord } from '../types/optimization';

interface AutoAnalysisCardProps {
  record: ExperimentRecord | null;
}

export const AutoAnalysisCard: React.FC<AutoAnalysisCardProps> = ({ record }) => {
  if (!record || !record.analysis) {
    return (
      <section className="surface-card p-5">
        <h2 className="text-base font-bold text-slate-900">Nhận xét tự động</h2>
        <p className="mt-2 text-sm text-slate-500">
          Sau khi hoàn tất chạy thuật toán, hệ thống sẽ tự động phân tích tốc độ, HV, IGD, số nghiệm Pareto, độ đa dạng và sự đánh đổi giữa IWO và NSGA-II.
        </p>
      </section>
    );
  }

  const { analysis } = record;

  return (
    <section className="surface-card p-5">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <Sparkles className="h-4 w-4 text-blue-600" />
        <h2 className="text-base font-bold text-slate-900">Nhận xét và đánh giá tự động</h2>
      </div>

      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
        {analysis.summaryPoints.map((pt, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
            <span>{pt}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/70 p-4">
        <div className="text-xs font-bold uppercase tracking-wide text-blue-900">
          Kết luận tổng quan
        </div>
        <p className="mt-1 text-sm font-medium leading-relaxed text-slate-800">
          {analysis.tradeoffConclusion}
        </p>
      </div>
    </section>
  );
};
