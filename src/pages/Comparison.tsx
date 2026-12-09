import React, { useState } from 'react';
import { AutoAnalysisCard } from '../components/AutoAnalysisCard';
import { ComparisonChart } from '../components/ComparisonChart';
import { ParetoChart } from '../components/ParetoChart';
import { ResultTable } from '../components/ResultTable';
import { ExperimentRecord } from '../types/optimization';

interface ComparisonProps {
  record: ExperimentRecord | null;
  onGoToRunner: () => void;
}

export const Comparison: React.FC<ComparisonProps> = ({ record, onGoToRunner }) => {
  const [solutionFilter, setSolutionFilter] = useState<'ALL' | 'IWO' | 'NSGA-II'>('ALL');

  if (!record) {
    return (
      <section className="surface-card p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">Chưa có dữ liệu so sánh</h2>
        <p className="mt-2 text-sm text-slate-600">
          Hãy chạy thực nghiệm trên một bài toán tối ưu để xem bảng đối chiếu chi tiết, biểu đồ Pareto Front và phân tích tự động.
        </p>
        <button
          type="button"
          onClick={onGoToRunner}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Chuyển đến trang Chạy thuật toán
        </button>
      </section>
    );
  }

  const iwoSols =
    record.iwoStats?.representativeFront.map((ind, idx) => ({
      algo: 'IWO' as const,
      idx: idx + 1,
      ind,
    })) ?? [];
  const nsgSols =
    record.nsgaStats?.representativeFront.map((ind, idx) => ({
      algo: 'NSGA-II' as const,
      idx: idx + 1,
      ind,
    })) ?? [];

  const combinedSolutions =
    solutionFilter === 'IWO'
      ? iwoSols
      : solutionFilter === 'NSGA-II'
      ? nsgSols
      : [...iwoSols, ...nsgSols];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-5">
          <ResultTable record={record} />
        </div>
        <div className="xl:col-span-7">
          <ParetoChart record={record} />
        </div>
      </div>

      <ComparisonChart record={record} />

      <AutoAnalysisCard record={record} />

      {/* Bảng liệt kê nghiệm Pareto thực tế */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Danh sách các nghiệm Pareto thu được ({combinedSolutions.length} nghiệm)
            </h2>
            <p className="text-xs text-slate-500">
              Hiển thị giá trị các hàm mục tiêu và các biến quyết định đầu tiên của nghiệm không bị trội
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['ALL', 'IWO', 'NSGA-II'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSolutionFilter(f)}
                className={`rounded-md px-3 py-1 transition-colors ${
                  solutionFilter === f
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f === 'ALL' ? 'Tất cả' : f}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-96 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Thuật toán</th>
                <th className="px-4 py-2.5 text-right">#</th>
                {record.objectiveNames.map((name, i) => (
                  <th key={i} className="px-4 py-2.5 text-right">
                    {name}
                  </th>
                ))}
                <th className="px-4 py-2.5">Biến quyết định (x₁, x₂, ...)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {combinedSolutions.slice(0, 150).map((row, rIdx) => (
                <tr key={`${row.algo}-${rIdx}`} className="hover:bg-slate-50">
                  <td
                    className={`px-4 py-2 font-sans font-semibold ${
                      row.algo === 'IWO' ? 'text-blue-700' : 'text-orange-700'
                    }`}
                  >
                    {row.algo}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-500">{row.idx}</td>
                  {row.ind.f.map((val, cIdx) => (
                    <td key={cIdx} className="px-4 py-2 text-right text-slate-800">
                      {val.toFixed(5)}
                    </td>
                  ))}
                  <td className="px-4 py-2 text-slate-600">
                    [{row.ind.x.slice(0, 5).map((v) => v.toFixed(3)).join(', ')}
                    {row.ind.x.length > 5 ? ', ...' : ''}]
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
