import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  Eye,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { ExperimentConfig, ExperimentRecord } from '../types/optimization';
import { exportExperimentToCSV, exportHistoryListToCSV } from '../utils/ExportCSV';

interface HistoryProps {
  history: ExperimentRecord[];
  onDeleteRun: (id: string) => void;
  onClearHistory: () => void;
  onRerunConfig: (config: ExperimentConfig) => void;
  onLoadIntoView: (record: ExperimentRecord) => void;
}

export const History: React.FC<HistoryProps> = ({
  history,
  onDeleteRun,
  onClearHistory,
  onRerunConfig,
  onLoadIntoView,
}) => {
  const [selectedDetail, setSelectedDetail] = useState<ExperimentRecord | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compareRecords = compareIds
    .map((id) => history.find((h) => h.id === id))
    .filter((r): r is ExperimentRecord => Boolean(r));

  return (
    <div className="space-y-6">
      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Lịch sử thử nghiệm ({history.length} lần chạy)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dữ liệu được lưu tự động trong trình duyệt (LocalStorage). Chọn tối đa 2 lần chạy để so sánh trực tiếp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {history.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => exportHistoryListToCSV(history)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Xuất CSV lịch sử</span>
                </button>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa tất cả lịch sử</span>
                </button>
              </>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Chưa có lần chạy nào được ghi lại. Hãy chạy một thí nghiệm để lưu kết quả vào lịch sử.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="px-3 py-3 text-center">So sánh</th>
                  <th className="px-3 py-3">Ngày giờ</th>
                  <th className="px-3 py-3">Bài toán</th>
                  <th className="px-3 py-3">Thuật toán</th>
                  <th className="px-3 py-3 text-right">Biến / QT / TH</th>
                  <th className="px-3 py-3 text-right">Seed</th>
                  <th className="px-3 py-3 text-right">Runtime (s)</th>
                  <th className="px-3 py-3 text-right">HV</th>
                  <th className="px-3 py-3 text-right">IGD</th>
                  <th className="px-3 py-3 text-right">Pareto</th>
                  <th className="px-3 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => {
                  const algoText =
                    item.iwoStats && item.nsgaStats
                      ? 'IWO & NSGA-II'
                      : item.iwoStats
                      ? 'IWO'
                      : 'NSGA-II';
                  const isChecked = compareIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50 ${isChecked ? 'bg-blue-50/40' : ''}`}
                    >
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCompare(item.id)}
                          aria-label={`Chọn lần chạy ${item.problemName} để so sánh`}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                        {new Date(item.timestamp).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-900 max-w-[180px] truncate">
                        {item.problemName}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-700 whitespace-nowrap">
                        {algoText}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                        {item.config.numVariables}/{item.config.populationSize}/{item.config.generations}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                        {item.config.seed}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {item.iwoStats && <div>I: {item.iwoStats.meanRuntimeSec.toFixed(3)}</div>}
                        {item.nsgaStats && <div>N: {item.nsgaStats.meanRuntimeSec.toFixed(3)}</div>}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {item.iwoStats && <div>I: {item.iwoStats.meanHV.toFixed(4)}</div>}
                        {item.nsgaStats && <div>N: {item.nsgaStats.meanHV.toFixed(4)}</div>}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {item.iwoStats && (
                          <div>
                            I: {item.iwoStats.meanIGD != null ? item.iwoStats.meanIGD.toFixed(4) : 'N/A'}
                          </div>
                        )}
                        {item.nsgaStats && (
                          <div>
                            N: {item.nsgaStats.meanIGD != null ? item.nsgaStats.meanIGD.toFixed(4) : 'N/A'}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {item.iwoStats && <div>I: {Math.round(item.iwoStats.meanParetoCount)}</div>}
                        {item.nsgaStats && <div>N: {Math.round(item.nsgaStats.meanParetoCount)}</div>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedDetail(item)}
                            title="Xem chi tiết lần chạy"
                            aria-label={`Xem chi tiết ${item.problemName}`}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRerunConfig(item.config)}
                            title="Chạy lại cấu hình này"
                            aria-label={`Chạy lại cấu hình ${item.problemName}`}
                            className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportExperimentToCSV(item)}
                            title="Xuất CSV"
                            aria-label={`Xuất CSV ${item.problemName}`}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRun(item.id)}
                            title="Xóa bản ghi"
                            aria-label={`Xóa lần chạy ${item.problemName}`}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* So sánh hai lần chạy được chọn */}
      {compareRecords.length === 2 && (
        <section className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">So sánh hai lần chạy đã chọn</h3>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Bỏ chọn so sánh
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {compareRecords.map((rec, idx) => (
              <div key={rec.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
                <div className="font-bold text-slate-900">
                  Lần chạy #{idx + 1}: {rec.problemName}
                </div>
                <div className="text-slate-500">
                  {new Date(rec.timestamp).toLocaleString('vi-VN')} · Biến: {rec.config.numVariables} · QT:{' '}
                  {rec.config.populationSize} · TH: {rec.config.generations} · Seed: {rec.config.seed}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 font-mono tabular-nums">
                  {rec.iwoStats && (
                    <div className="rounded border border-blue-200 bg-white p-2.5">
                      <div className="font-sans font-bold text-blue-700">IWO</div>
                      <div>Runtime: {rec.iwoStats.meanRuntimeSec.toFixed(3)}s</div>
                      <div>HV: {rec.iwoStats.meanHV.toFixed(4)}</div>
                      <div>
                        IGD: {rec.iwoStats.meanIGD != null ? rec.iwoStats.meanIGD.toFixed(4) : 'N/A'}
                      </div>
                      <div>Pareto: {rec.iwoStats.meanParetoCount.toFixed(1)}</div>
                    </div>
                  )}
                  {rec.nsgaStats && (
                    <div className="rounded border border-orange-200 bg-white p-2.5">
                      <div className="font-sans font-bold text-orange-700">NSGA-II</div>
                      <div>Runtime: {rec.nsgaStats.meanRuntimeSec.toFixed(3)}s</div>
                      <div>HV: {rec.nsgaStats.meanHV.toFixed(4)}</div>
                      <div>
                        IGD: {rec.nsgaStats.meanIGD != null ? rec.nsgaStats.meanIGD.toFixed(4) : 'N/A'}
                      </div>
                      <div>Pareto: {rec.nsgaStats.meanParetoCount.toFixed(1)}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal / Panel xem chi tiết một lần chạy */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết lần chạy thực nghiệm"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Chi tiết lần chạy: {selectedDetail.problemName}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(selectedDetail.timestamp).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                aria-label="Đóng hộp thoại chi tiết"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs rounded-lg bg-slate-50 p-3.5 border border-slate-200">
              <div>Số biến: <strong className="font-mono">{selectedDetail.config.numVariables}</strong></div>
              <div>Số mục tiêu: <strong className="font-mono">{selectedDetail.config.numObjectives}</strong></div>
              <div>Quần thể: <strong className="font-mono">{selectedDetail.config.populationSize}</strong></div>
              <div>Số thế hệ: <strong className="font-mono">{selectedDetail.config.generations}</strong></div>
              <div>Số lần chạy: <strong className="font-mono">{selectedDetail.config.numRuns}</strong></div>
              <div>Seed gốc: <strong className="font-mono">{selectedDetail.config.seed}</strong></div>
            </div>

            {selectedDetail.analysis && (
              <div className="space-y-2 text-xs text-slate-700">
                <div className="font-bold text-slate-900">Phân tích kết quả:</div>
                {selectedDetail.analysis.summaryPoints.map((pt, i) => (
                  <p key={i}>• {pt}</p>
                ))}
                <p className="font-semibold text-blue-900 pt-1">
                  {selectedDetail.analysis.tradeoffConclusion}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  onLoadIntoView(selectedDetail);
                  setSelectedDetail(null);
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Nạp vào biểu đồ So sánh
              </button>
              <button
                type="button"
                onClick={() => {
                  onRerunConfig(selectedDetail.config);
                  setSelectedDetail(null);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Chạy lại cấu hình này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
