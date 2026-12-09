import React, { useRef } from 'react';
import { Download, FileSpreadsheet, Image as ImageIcon, Printer } from 'lucide-react';
import { ParetoChart } from '../components/ParetoChart';
import { ResultTable } from '../components/ResultTable';
import { BUILTIN_PROBLEMS } from '../problems/ProblemRegistry';
import { ExperimentRecord } from '../types/optimization';
import { exportChartContainerToPNG } from '../utils/ExportChartImage';
import { exportExperimentToCSV } from '../utils/ExportCSV';
import { exportExperimentToPDF } from '../utils/ExportPDF';

interface ReportProps {
  record: ExperimentRecord | null;
  onGoToRunner: () => void;
}

export const Report: React.FC<ReportProps> = ({ record, onGoToRunner }) => {
  const paretoBoxRef = useRef<HTMLDivElement>(null);

  if (!record) {
    return (
      <section className="surface-card p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">Báo cáo thực nghiệm chưa có dữ liệu</h2>
        <p className="mt-2 text-sm text-slate-600">
          Báo cáo đồ án được tạo tự động từ số liệu thực nghiệm thực tế. Hãy chạy thuật toán IWO và NSGA-II trước khi xuất báo cáo.
        </p>
        <button
          type="button"
          onClick={onGoToRunner}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Chạy thực nghiệm ngay
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Thanh công cụ xuất báo cáo */}
      <section className="surface-card no-print flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Báo cáo tổng hợp đồ án môn học</h2>
          <p className="text-xs text-slate-500">
            Dữ liệu thực tế từ bài toán {record.problemName} · {new Date(record.timestamp).toLocaleString('vi-VN')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportExperimentToPDF(record)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportExperimentToCSV(record)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportChartContainerToPNG(
                paretoBoxRef.current,
                `bieu-do-pareto-${record.problemId.toLowerCase()}`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Xuất hình ảnh biểu đồ</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In báo cáo</span>
          </button>
        </div>
      </section>

      {/* Nội dung báo cáo 12 mục */}
      <article className="surface-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-slate-800">
        <div className="border-b border-slate-200 pb-5">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Báo cáo Đồ án / Project Môn học
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            1. Tên đề tài: Tìm hiểu và So sánh hai thuật toán tối ưu hóa đa mục tiêu IWO và NSGA-II
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Thực nghiệm thực tế trên bài toán: {record.problemName} · Thời gian ghi nhận:{' '}
            {new Date(record.timestamp).toLocaleString('vi-VN')}
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">2. Mục tiêu nghiên cứu</h2>
          <p>
            Xây dựng mô hình cài đặt thực tế cho thuật toán Invasive Weed Optimization (IWO) mở rộng đa mục tiêu và Non-Dominated Sorting Genetic Algorithm II (NSGA-II), tiến hành thực nghiệm công bằng trên cùng cấu hình bài toán kiểm thử, thu thập các chỉ số định lượng (Runtime, Hypervolume, IGD, Số nghiệm Pareto, Tốc độ hội tụ) và đánh giá sự đánh đổi giữa tốc độ và chất lượng nghiệm.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <h2 className="text-base font-bold text-blue-900">3. Giới thiệu IWO</h2>
            <p className="text-xs leading-relaxed text-slate-700">
              Invasive Weed Optimization (Mehrabian &amp; Lucas, 2006) mô phỏng quá trình sinh trưởng, sinh sản hạt theo mức độ thích nghi, phát tán không gian theo phân phối chuẩn với độ lệch chuẩn σ(t) giảm phi tuyến và cạnh tranh sinh tồn. Phiên bản đa mục tiêu xếp hạng quần thể bằng Fast Non-Dominated Sorting và Crowding Distance.
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <h2 className="text-base font-bold text-orange-900">4. Giới thiệu NSGA-II</h2>
            <p className="text-xs leading-relaxed text-slate-700">
              NSGA-II (Deb et al., 2002) kết hợp sắp xếp không trội nhanh O(MN²), Crowding Distance để bảo toàn đa dạng, lựa chọn Binary Tournament, lai ghép SBX, đột biến đa thức và chọn lọc tinh hoa R_t = P_t ∪ Q_t.
            </p>
          </section>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">5. Cơ sở lý thuyết đánh giá đa mục tiêu</h2>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
            <li>
              <strong>Quan hệ Pareto Dominance:</strong> Nghiệm x trội y nếu tốt hơn hoặc bằng trên mọi mục tiêu và tốt hơn hẳn ở ít nhất một mục tiêu.
            </li>
            <li>
              <strong>Hypervolume (HV):</strong> Đo thể tích không gian mục tiêu bị bao phủ giữa tập nghiệm tìm được và điểm tham chiếu chung ({record.referencePoint.map((v) => v.toFixed(3)).join(', ')}). Giá trị càng lớn càng tốt.
            </li>
            <li>
              <strong>IGD (Inverted Generational Distance):</strong> Đo khoảng cách trung bình từ tập Pareto tham chiếu tới nghiệm gần nhất trong tập tìm được. Giá trị càng nhỏ càng sát biên lý thuyết.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">6. Các bài toán kiểm thử</h2>
          <p className="text-xs text-slate-700">
            Hệ thống hỗ trợ {BUILTIN_PROBLEMS.length} bài toán chuẩn &amp; ứng dụng thực tế (ZDT1–ZDT6, SCH, KUR, VNT, DTLZ1, DTLZ2, Tối ưu xe điện, Sản xuất CNC, Mạng máy tính, Năng lượng mặt trời) cùng bài toán tùy chỉnh. Phiên báo cáo này đánh giá trên bài toán: <strong>{record.problemName}</strong>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">7. Thiết lập tham số thực nghiệm</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-lg border border-slate-200 p-3 font-mono">
              <div className="font-sans font-bold text-slate-900 mb-1">Tham số chung</div>
              <div>Số biến: {record.config.numVariables}</div>
              <div>Số mục tiêu: {record.config.numObjectives}</div>
              <div>Quần thể: {record.config.populationSize}</div>
              <div>Thế hệ: {record.config.generations}</div>
              <div>Số lần chạy: {record.config.numRuns} · Seed: {record.config.seed}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 font-mono">
              <div className="font-sans font-bold text-blue-800 mb-1">Tham số IWO</div>
              <div>S_min / S_max: {record.config.iwoParams.minSeeds} / {record.config.iwoParams.maxSeeds}</div>
              <div>σ_init / σ_final: {record.config.iwoParams.initialSigma} / {record.config.iwoParams.finalSigma}</div>
              <div>Hệ số điều chỉnh n: {record.config.iwoParams.modulationIndex}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 font-mono">
              <div className="font-sans font-bold text-orange-800 mb-1">Tham số NSGA-II</div>
              <div>Lai ghép p_c: {record.config.nsgaParams.crossoverProb}</div>
              <div>Đột biến p_m: {record.config.nsgaParams.mutationProb.toFixed(4)}</div>
              <div>Chọn lọc: {record.config.nsgaParams.selectionMethod}</div>
            </div>
          </div>
        </section>

        <section className="space-y-3 print-break-inside-avoid">
          <h2 className="text-base font-bold text-slate-900">
            8 &amp; 9. Kết quả thực nghiệm và Bảng so sánh
          </h2>
          <ResultTable record={record} />
        </section>

        <section ref={paretoBoxRef} className="space-y-3 print-break-inside-avoid">
          <h2 className="text-base font-bold text-slate-900">10. Biểu đồ Pareto Front</h2>
          <ParetoChart record={record} />
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">11. Nhận xét kết quả</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
            {record.analysis?.summaryPoints.map((pt, idx) => (
              <li key={idx}>{pt}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 space-y-1.5">
          <h2 className="text-base font-bold text-blue-950">12. Kết luận</h2>
          <p className="text-sm font-medium text-slate-800">
            {record.analysis?.tradeoffConclusion}
          </p>
        </section>
      </article>
    </div>
  );
};
