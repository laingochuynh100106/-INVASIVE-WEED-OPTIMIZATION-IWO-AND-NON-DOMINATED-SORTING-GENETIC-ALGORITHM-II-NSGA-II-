import React from 'react';
import { AlgorithmAggregateStats, ExperimentRecord } from '../types/optimization';

interface ResultTableProps {
  record: ExperimentRecord | null;
}

function formatMetric(
  stats: AlgorithmAggregateStats | undefined,
  getter: (s: AlgorithmAggregateStats) => number | null,
  stdGetter: (s: AlgorithmAggregateStats) => number | null,
  decimals: number,
  multiRun: boolean,
  nullText = 'Chưa chạy'
): string {
  if (!stats) return nullText;
  const val = getter(stats);
  if (val === null) return 'Không có tập tham chiếu';
  const std = stdGetter(stats);
  const formatted = val.toFixed(decimals);
  if (multiRun && std !== null && stats.runs.length > 1) {
    return `${formatted} ± ${std.toFixed(decimals)}`;
  }
  return formatted;
}

export const ResultTable: React.FC<ResultTableProps> = ({ record }) => {
  if (!record) {
    return (
      <section className="surface-card p-5">
        <h2 className="text-base font-bold text-slate-900">Bảng kết quả so sánh thực nghiệm</h2>
        <p className="mt-2 text-sm text-slate-500">
          Chưa có kết quả thực nghiệm. Nhấn &ldquo;Bắt đầu chạy&rdquo; để thực thi IWO và NSGA-II và thu thập các chỉ số thực tế.
        </p>
      </section>
    );
  }

  const iwo = record.iwoStats;
  const nsg = record.nsgaStats;
  const multiRun = record.config.numRuns > 1;

  const rows = [
    {
      label: 'Thời gian chạy (s)',
      hint: 'Đo trực tiếp bằng performance.now()',
      iwoVal: formatMetric(
        iwo,
        (s) => s.meanRuntimeSec,
        (s) => s.stdRuntimeSec,
        4,
        multiRun
      ),
      nsgVal: formatMetric(
        nsg,
        (s) => s.meanRuntimeSec,
        (s) => s.stdRuntimeSec,
        4,
        multiRun
      ),
      better:
        iwo && nsg
          ? iwo.meanRuntimeSec < nsg.meanRuntimeSec
            ? 'IWO'
            : nsg.meanRuntimeSec < iwo.meanRuntimeSec
            ? 'NSGA-II'
            : null
          : null,
    },
    {
      label: 'Hypervolume (HV)',
      hint: 'Càng lớn càng tốt · Dùng chung điểm tham chiếu',
      iwoVal: formatMetric(iwo, (s) => s.meanHV, (s) => s.stdHV, 5, multiRun),
      nsgVal: formatMetric(nsg, (s) => s.meanHV, (s) => s.stdHV, 5, multiRun),
      better:
        iwo && nsg
          ? iwo.meanHV > nsg.meanHV
            ? 'IWO'
            : nsg.meanHV > iwo.meanHV
            ? 'NSGA-II'
            : null
          : null,
    },
    {
      label: 'IGD',
      hint: 'Càng nhỏ càng tốt · Khoảng cách tới Pareto tham chiếu',
      iwoVal: formatMetric(iwo, (s) => s.meanIGD, (s) => s.stdIGD, 5, multiRun),
      nsgVal: formatMetric(nsg, (s) => s.meanIGD, (s) => s.stdIGD, 5, multiRun),
      better:
        iwo && nsg && iwo.meanIGD !== null && nsg.meanIGD !== null
          ? iwo.meanIGD < nsg.meanIGD
            ? 'IWO'
            : nsg.meanIGD < iwo.meanIGD
            ? 'NSGA-II'
            : null
          : null,
    },
    {
      label: 'Số nghiệm Pareto',
      hint: 'Số nghiệm không bị trội trong tập cuối',
      iwoVal: formatMetric(
        iwo,
        (s) => s.meanParetoCount,
        (s) => s.stdParetoCount,
        multiRun ? 1 : 0,
        multiRun
      ),
      nsgVal: formatMetric(
        nsg,
        (s) => s.meanParetoCount,
        (s) => s.stdParetoCount,
        multiRun ? 1 : 0,
        multiRun
      ),
      better:
        iwo && nsg
          ? iwo.meanParetoCount > nsg.meanParetoCount
            ? 'IWO'
            : nsg.meanParetoCount > iwo.meanParetoCount
            ? 'NSGA-II'
            : null
          : null,
    },
    {
      label: 'Số thế hệ hội tụ',
      hint: 'Thế hệ đầu tiên đạt ≥ 95% HV cuối cùng',
      iwoVal: formatMetric(
        iwo,
        (s) => s.meanConvergenceGen,
        (s) => s.stdConvergenceGen,
        multiRun ? 1 : 0,
        multiRun
      ),
      nsgVal: formatMetric(
        nsg,
        (s) => s.meanConvergenceGen,
        (s) => s.stdConvergenceGen,
        multiRun ? 1 : 0,
        multiRun
      ),
      better:
        iwo && nsg
          ? iwo.meanConvergenceGen < nsg.meanConvergenceGen
            ? 'IWO'
            : nsg.meanConvergenceGen < iwo.meanConvergenceGen
            ? 'NSGA-II'
            : null
          : null,
    },
  ];

  return (
    <section className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Bảng kết quả so sánh</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Bài toán: {record.problemName} · Quần thể: {record.config.populationSize} · Thế hệ:{' '}
            {record.config.generations} · Điểm tham chiếu HV: (
            {record.referencePoint.map((v) => v.toFixed(2)).join(', ')})
          </p>
        </div>
        {!record.hasReferenceFront && (
          <span className="text-xs font-medium text-amber-700">
            Bài toán tùy chỉnh chưa có tập tham chiếu cho IGD
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-5 py-3">Tiêu chí</th>
              <th className="px-5 py-3 text-right text-blue-700">IWO</th>
              <th className="px-5 py-3 text-right text-orange-700">NSGA-II</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-slate-900">{row.label}</div>
                  <div className="text-xs text-slate-500">{row.hint}</div>
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-mono tabular-nums align-top ${
                    row.better === 'IWO' ? 'font-bold text-blue-700' : 'text-slate-800'
                  }`}
                >
                  <div className="whitespace-nowrap">{row.iwoVal}</div>
                  {row.better === 'IWO' && (
                    <div className="mt-0.5 text-[11px] font-sans font-semibold text-emerald-700 whitespace-nowrap">
                      Tốt hơn
                    </div>
                  )}
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-mono tabular-nums align-top ${
                    row.better === 'NSGA-II' ? 'font-bold text-orange-700' : 'text-slate-800'
                  }`}
                >
                  <div className="whitespace-nowrap">{row.nsgVal}</div>
                  {row.better === 'NSGA-II' && (
                    <div className="mt-0.5 text-[11px] font-sans font-semibold text-emerald-700 whitespace-nowrap">
                      Tốt hơn
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
