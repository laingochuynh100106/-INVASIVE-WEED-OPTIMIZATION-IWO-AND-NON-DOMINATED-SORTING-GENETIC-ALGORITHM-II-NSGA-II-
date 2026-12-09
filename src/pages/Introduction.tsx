import React from 'react';
import { ArrowDown, ArrowRight, GitBranch, Sprout } from 'lucide-react';

const IWO_STEPS = [
  '1. Khởi tạo quần thể cỏ dại ban đầu ngẫu nhiên trong miền biến',
  '2. Đánh giá độ thích nghi đa mục tiêu (Non-dominated Sorting & Crowding Distance)',
  '3. Sinh sản: Xác định số hạt theo chất lượng cá thể (S_min đến S_max)',
  '4. Phân bố hạt theo phân phối chuẩn N(0, σ_t²) giảm dần qua từng thế hệ',
  '5. Cập nhật vị trí các hạt mới và giới hạn trong biên hợp lệ',
  '6. Cạnh tranh sinh tồn: Hợp nhất cha + con và chọn top N cá thể tốt & đa dạng nhất',
  '7. Kiểm tra điều kiện dừng (đạt số thế hệ tối đa T)',
];

const NSGA_STEPS = [
  '1. Khởi tạo quần thể ban đầu P₀ kích thước N',
  '2. Đánh giá giá trị các hàm mục tiêu f₁(x),...,fₘ(x)',
  '3. Phân loại nghiệm không trội (Fast Non-dominated Sorting) thành các tầng F₁, F₂,...',
  '4. Tính Crowding Distance trên từng tầng để đo mật độ phân bố',
  '5. Lựa chọn cá thể bằng Tournament Selection dựa trên thứ hạng và Crowding Distance',
  '6. Lai ghép nhị phân mô phỏng (SBX) tạo cặp cá thể con',
  '7. Đột biến đa thức (Polynomial Mutation) tăng khả năng khám phá',
  '8. Kết hợp quần thể cha và con: R_t = P_t ∪ Q_t (kích thước 2N)',
  '9. Chọn lọc tinh hoa (Elitist Replacement) lấy N cá thể cho thế hệ tiếp theo P_{t+1}',
];

const THEORY_COMPARISON = [
  {
    criterion: 'Nguyên lý hoạt động',
    iwo: 'Mô phỏng quá trình xâm lấn, sinh trưởng, phát tán hạt và cạnh tranh sinh tồn của cỏ dại trong tự nhiên (Mehrabian & Lucas, 2006).',
    nsga: 'Thuật toán di truyền tiến hóa đa mục tiêu kết hợp sắp xếp không trội nhanh, khoảng cách đông đúc và cơ chế bảo toàn tinh hoa (Deb et al., 2002).',
  },
  {
    criterion: 'Cách khởi tạo quần thể',
    iwo: 'Phân bố đều ngẫu nhiên P₀ cá thể trong không gian quyết định [l_j, u_j].',
    nsga: 'Khởi tạo ngẫu nhiên P₀ kích thước N trong miền xác định và phân tầng ngay ở thế hệ đầu.',
  },
  {
    criterion: 'Cách sinh nghiệm mới',
    iwo: 'Mỗi cá thể sinh số lượng hạt tỷ lệ tuyến tính theo thứ hạng; các hạt phát tán xung quanh cây mẹ theo phân phối Gaussian có độ lệch chuẩn σ(t) co dần.',
    nsga: 'Chọn cặp cha mẹ qua đấu giải nhị phân rồi áp dụng toán tử lai ghép SBX và đột biến đa thức.',
  },
  {
    criterion: 'Cơ chế lựa chọn',
    iwo: 'Cạnh tranh sinh tồn (Competitive Exclusion) trên hợp quần thể cha và toàn bộ hạt, giữ lại N cá thể có tầng Pareto nhỏ nhất và Crowding Distance lớn nhất.',
    nsga: 'Elitist Replacement trên R_t = P_t ∪ Q_t: ưu tiên lấy trọn các tầng Pareto thấp nhất, tầng biên cuối chọn theo Crowding Distance giảm dần.',
  },
  {
    criterion: 'Khả năng hội tụ',
    iwo: 'Hội tụ nhanh ở giai đoạn đầu nhờ các nghiệm tốt sinh nhiều hạt và σ(t) giảm phi tuyến, nhưng dễ chậm lại ở bài toán nhiều chiều nếu thiếu hướng dẫn.',
    nsga: 'Hội tụ ổn định và mạnh trên không gian liên tục nhiều chiều nhờ lai ghép SBX khai thác trực tiếp cấu trúc biến giữa hai cá thể tốt.',
  },
  {
    criterion: 'Khả năng duy trì đa dạng',
    iwo: 'Duy trì đa dạng tốt ở giai đoạn đầu khi σ_init lớn; ở biến thể đa mục tiêu dùng Crowding Distance để giữ các nghiệm rìa và vùng thưa.',
    nsga: 'Crowding Distance là cơ chế cốt lõi giúp trải đều tập nghiệm dọc theo toàn bộ biên Pareto mà không cần tham số chia lưới.',
  },
  {
    criterion: 'Ưu điểm',
    iwo: 'Cài đặt gọn nhẹ, không cần lai ghép phức tạp, tìm kiếm cục bộ rất mịn khi σ tiến về σ_final, nhạy bén trên không gian liên tục ít biến.',
    nsga: 'Chuẩn mực trong tối ưu đa mục tiêu, cân bằng tốt giữa hội tụ và đa dạng, hiệu quả cao trên các bài toán khó (ZDT4, ZDT6, DTLZ).',
  },
  {
    criterion: 'Nhược điểm',
    iwo: 'Nhạy cảm với tham số σ_init, σ_final và hệ số n; số lượng đánh giá hàm mục tiêu mỗi thế hệ có thể lớn khi S_max cao.',
    nsga: 'Chi phí tính toán sắp xếp không trội O(M·N²) mỗi thế hệ khá cao; hiệu năng phụ thuộc vào tham số phân bố SBX và tỷ lệ đột biến.',
  },
  {
    criterion: 'Ứng dụng tiêu biểu',
    iwo: 'Tối ưu anten, điều khiển PID, thiết kế hệ thống năng lượng, cân chỉnh thông số kỹ thuật.',
    nsga: 'Quy hoạch lưới điện, tối ưu thiết kế ô tô/hàng không, lập lịch sản xuất, định tuyến mạng máy tính.',
  },
];

export const Introduction: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Phần 1: Giới thiệu IWO */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              1. Thuật toán IWO — Invasive Weed Optimization
            </h2>
            <p className="text-xs text-slate-500">
              Đề xuất bởi A. R. Mehrabian và C. Lucas (2006) · Mở rộng cho tối ưu hóa đa mục tiêu
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4 text-sm leading-relaxed text-slate-700">
            <div>
              <h3 className="font-bold text-slate-900">Khái niệm & Nguồn gốc</h3>
              <p className="mt-1">
                Invasive Weed Optimization (IWO) là thuật toán tối ưu hóa metaheuristic lấy cảm hứng từ hành vi sinh thái tự nhiên của cỏ dại xâm lấn. Cỏ dại có khả năng thích nghi mạnh, sinh sản nhiều hạt tại các vị trí thích hợp và cạnh tranh sinh tồn với các cá thể khác trong quần thể.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-slate-900">Nguyên lý hoạt động & Mở rộng đa mục tiêu</h3>
              <p className="mt-1">
                Trong bài toán đơn mục tiêu, cá thể có giá trị hàm mục tiêu tốt nhất sẽ sinh nhiều hạt nhất. Đối với <strong>tối ưu hóa đa mục tiêu</strong>, không tồn tại một nghiệm duy nhất tốt nhất cho mọi mục tiêu, nên ứng dụng sử dụng <strong>Fast Non-Dominated Sorting</strong> kết hợp <strong>Crowding Distance</strong> để xếp hạng quần thể cỏ dại: các nghiệm không bị trội (Rank 0) ở vùng thưa sẽ có chất lượng cao nhất và được cấp số lượng hạt lớn hơn.
              </p>
              <p className="mt-2 font-mono text-xs rounded-lg bg-slate-50 border border-slate-200 p-3 text-slate-800">
                σ(t) = ((T - t) / T)^n · (σ_init - σ_final) + σ_final
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wide text-blue-800">Ưu điểm</h4>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  <li>Cơ chế phân tán hạt đơn giản, dễ điều chỉnh bán kính tìm kiếm theo thời gian.</li>
                  <li>Khả năng khai thác vùng lân cận cực kỳ chi tiết ở cuối quá trình khi σ tiến về σ_final.</li>
                  <li>Không phụ thuộc vào phép lai ghép nhị phân phức tạp.</li>
                </ul>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">Nhược điểm</h4>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  <li>Số lần đánh giá hàm mục tiêu mỗi thế hệ biến thiên và có thể lớn hơn NSGA-II.</li>
                  <li>Hiệu quả bị ảnh hưởng nếu chọn σ_init quá nhỏ hoặc quá lớn so với miền biến.</li>
                </ul>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-900">Ứng dụng thực tế</h3>
              <p className="mt-1 text-xs text-slate-600">
                Thiết kế mảng anten tối ưu, tinh chỉnh bộ điều khiển PID công nghiệp, phân bổ công suất lưới điện nhỏ (Microgrid), lập lịch sản xuất và bài toán định tuyến.
              </p>
            </div>
          </div>

          {/* Sơ đồ quy trình 7 bước của IWO */}
          <div className="lg:col-span-5 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <h3 className="mb-3 text-sm font-bold text-blue-950">Sơ đồ quy trình hoạt động IWO</h3>
            <div className="space-y-2">
              {IWO_STEPS.map((step, idx) => (
                <React.Fragment key={step}>
                  <div className="rounded-lg border border-blue-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 shadow-2xs">
                    {step}
                  </div>
                  {idx < IWO_STEPS.length - 1 && (
                    <div className="flex justify-center text-blue-500" aria-hidden="true">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Phần 2: Giới thiệu NSGA-II */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
            <GitBranch className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              2. Thuật toán NSGA-II — Non-Dominated Sorting Genetic Algorithm II
            </h2>
            <p className="text-xs text-slate-500">
              Đề xuất bởi Kalyanmoy Deb et al. (2002) · Tiêu chuẩn vàng trong tối ưu hóa đa mục tiêu
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4 text-sm leading-relaxed text-slate-700">
            <div>
              <h3 className="font-bold text-slate-900">Khái niệm & Cơ chế cốt lõi</h3>
              <p className="mt-1">
                NSGA-II là thuật toán di truyền tiến hóa đa mục tiêu cải tiến nhằm khắc phục ba hạn chế của NSGA thế hệ đầu: giảm độ phức tạp sắp xếp không trội từ O(MN³) xuống O(MN²), bổ sung cơ chế tinh hoa (Elitism) và loại bỏ tham số chia sẻ niche bằng <strong>Crowding Distance</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-900">Non-dominated Sorting</div>
                <p className="mt-1 text-slate-600">
                  Phân chia quần thể thành các tầng F₁, F₂,... sao cho không có nghiệm nào trong F₁ bị trội bởi bất kỳ nghiệm nào khác.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-900">Crowding Distance</div>
                <p className="mt-1 text-slate-600">
                  Ước lượng chu vi hình hộp bao quanh mỗi nghiệm trên cùng một tầng để ưu tiên giữ các nghiệm phân bố thưa.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-900">Selection & SBX Crossover</div>
                <p className="mt-1 text-slate-600">
                  Đấu giải nhị phân (Binary Tournament) chọn cha mẹ tốt rồi lai ghép SBX tạo thế hệ con trong không gian liên tục.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-900">Polynomial Mutation</div>
                <p className="mt-1 text-slate-600">
                  Biến đổi ngẫu nhiên có kiểm soát theo phân phối đa thức giúp thoát khỏi cực trị cục bộ (như ZDT4).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wide text-orange-800">Ưu điểm</h4>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  <li>Hội tụ rất mạnh và trải đều biên Pareto trên đa số bài toán 2–3 mục tiêu.</li>
                  <li>Bảo toàn nghiệm tốt qua Elitist Replacement (R_t = P_t ∪ Q_t).</li>
                </ul>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">Nhược điểm</h4>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  <li>Hiệu quả giảm khi số hàm mục tiêu lớn (&ge; 4) do hầu hết nghiệm đều không trội nhau.</li>
                  <li>Chi phí sắp xếp O(MN²) tăng nhanh với quần thể rất lớn.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Sơ đồ quy trình 9 bước của NSGA-II */}
          <div className="lg:col-span-5 rounded-xl border border-orange-100 bg-orange-50/40 p-4">
            <h3 className="mb-3 text-sm font-bold text-orange-950">Sơ đồ quy trình hoạt động NSGA-II</h3>
            <div className="space-y-1.5">
              {NSGA_STEPS.map((step, idx) => (
                <React.Fragment key={step}>
                  <div className="rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs">
                    {step}
                  </div>
                  {idx < NSGA_STEPS.length - 1 && (
                    <div className="flex justify-center text-orange-500" aria-hidden="true">
                      <ArrowDown className="h-3 w-3" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Phần 3: Bảng so sánh lý thuyết */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            3. Bảng so sánh lý thuyết giữa IWO và NSGA-II
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                <th className="w-48 px-5 py-3">Tiêu chí</th>
                <th className="px-5 py-3 text-blue-800">IWO (Invasive Weed Optimization)</th>
                <th className="px-5 py-3 text-orange-800">NSGA-II</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs leading-relaxed">
              {THEORY_COMPARISON.map((row) => (
                <tr key={row.criterion} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-bold text-slate-900 align-top">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>{row.criterion}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 align-top">{row.iwo}</td>
                  <td className="px-5 py-3.5 text-slate-700 align-top">{row.nsga}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
