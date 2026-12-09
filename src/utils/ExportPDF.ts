import { jsPDF } from 'jspdf';
import { ExperimentRecord } from '../types/optimization';

/**
 * Vẽ nội dung báo cáo tiếng Việt sắc nét lên Canvas2D rồi nhúng vào file PDF A4
 * để đảm bảo mọi ký tự có dấu tiếng Việt hiển thị chính xác tuyệt đối.
 */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function exportExperimentToPDF(record: ExperimentRecord): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 1240;
  const pageH = 1754;
  const margin = 84;
  const contentW = pageW - margin * 2;

  const createPageCanvas = (): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
    const canvas = document.createElement('canvas');
    canvas.width = pageW;
    canvas.height = pageH;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageW, pageH);
    return { canvas, ctx };
  };

  let { canvas, ctx } = createPageCanvas();
  let y = 76;

  const flushPageAndStartNew = () => {
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297);
    pdf.addPage();
    const next = createPageCanvas();
    canvas = next.canvas;
    ctx = next.ctx;
    y = 76;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 80) {
      flushPageAndStartNew();
    }
  };

  // Header Banner trên trang 1
  ctx.fillStyle = '#0F2544';
  ctx.fillRect(0, 0, pageW, 185);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('BÁO CÁO ĐỒ ÁN TỐI ƯU HÓA ĐA MỤC TIÊU', margin, 74);
  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('Tìm hiểu và So sánh Thuật toán IWO và NSGA-II', margin, 114);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '18px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    `Bài toán: ${record.problemName}  ·  Ngày xuất: ${new Date(record.timestamp).toLocaleString('vi-VN')}`,
    margin,
    152
  );

  y = 230;

  const drawSectionTitle = (title: string) => {
    ensureSpace(64);
    ctx.fillStyle = '#0F2544';
    ctx.font = 'bold 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(title, margin, y);
    y += 10;
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(pageW - margin, y);
    ctx.stroke();
    y += 28;
  };

  const drawParagraph = (text: string, fontSize = 19, color = '#1E293B') => {
    ctx.font = `${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.fillStyle = color;
    const lines = wrapTextLines(ctx, text, contentW);
    for (const line of lines) {
      ensureSpace(32);
      ctx.fillText(line, margin, y);
      y += Math.round(fontSize * 1.48);
    }
    y += 8;
  };

  drawSectionTitle('1. Mục tiêu nghiên cứu & Cơ sở lý thuyết');
  drawParagraph(
    'Nghiên cứu triển khai thực nghiệm và đối chiếu hiệu năng hai thuật toán tối ưu hóa đa mục tiêu: Invasive Weed Optimization (IWO — mô phỏng sự xâm lấn, sinh sản và cạnh tranh sinh tồn của cỏ dại) và NSGA-II (Non-Dominated Sorting Genetic Algorithm II — sắp xếp không trội nhanh, Crowding Distance và chọn lọc tinh hoa).'
  );

  drawSectionTitle('2. Thiết lập bài toán & Tham số thực nghiệm');
  drawParagraph(
    `Bài toán kiểm thử: ${record.problemName}. Số biến quyết định: ${record.config.numVariables}. Số hàm mục tiêu: ${record.config.numObjectives}. Kích thước quần thể: ${record.config.populationSize}. Số thế hệ: ${record.config.generations}. Số lần chạy lặp: ${record.config.numRuns}. Seed khởi tạo: ${record.config.seed}.`
  );
  drawParagraph(
    `Tham số IWO: S_min = ${record.config.iwoParams.minSeeds}, S_max = ${record.config.iwoParams.maxSeeds}, σ_init = ${record.config.iwoParams.initialSigma}, σ_final = ${record.config.iwoParams.finalSigma}, hệ số điều chỉnh n = ${record.config.iwoParams.modulationIndex}.`
  );
  drawParagraph(
    `Tham số NSGA-II: Xác suất lai ghép p_c = ${record.config.nsgaParams.crossoverProb}, xác suất đột biến p_m = ${record.config.nsgaParams.mutationProb.toFixed(3)}, phương pháp chọn lọc: ${record.config.nsgaParams.selectionMethod === 'binary_tournament' ? 'Binary Tournament' : 'Random Tournament'}.`
  );

  drawSectionTitle('3. Bảng kết quả so sánh thực nghiệm');
  const iwo = record.iwoStats;
  const nsg = record.nsgaStats;
  const rows = [
    ['Tiêu chí đánh giá', 'IWO', 'NSGA-II'],
    [
      'Thời gian chạy (giây)',
      iwo ? `${iwo.meanRuntimeSec.toFixed(4)} (±${iwo.stdRuntimeSec.toFixed(4)})` : 'N/A',
      nsg ? `${nsg.meanRuntimeSec.toFixed(4)} (±${nsg.stdRuntimeSec.toFixed(4)})` : 'N/A',
    ],
    [
      'Hypervolume (HV)',
      iwo ? `${iwo.meanHV.toFixed(5)} (±${iwo.stdHV.toFixed(5)})` : 'N/A',
      nsg ? `${nsg.meanHV.toFixed(5)} (±${nsg.stdHV.toFixed(5)})` : 'N/A',
    ],
    [
      'IGD (càng nhỏ càng tốt)',
      iwo?.meanIGD != null ? `${iwo.meanIGD.toFixed(5)}` : 'Không có tập tham chiếu',
      nsg?.meanIGD != null ? `${nsg.meanIGD.toFixed(5)}` : 'Không có tập tham chiếu',
    ],
    [
      'Số nghiệm Pareto',
      iwo ? `${iwo.meanParetoCount.toFixed(1)}` : 'N/A',
      nsg ? `${nsg.meanParetoCount.toFixed(1)}` : 'N/A',
    ],
    [
      'Số thế hệ hội tụ (95% HV)',
      iwo ? `${Math.round(iwo.meanConvergenceGen)}` : 'N/A',
      nsg ? `${Math.round(nsg.meanConvergenceGen)}` : 'N/A',
    ],
  ];

  const colWidths = [410, 330, 330];
  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    ensureSpace(52);
    const isHeader = rIdx === 0;
    ctx.fillStyle = isHeader ? '#0F2544' : rIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
    ctx.fillRect(margin, y - 28, contentW, 44);
    ctx.strokeStyle = '#E2E8F0';
    ctx.strokeRect(margin, y - 28, contentW, 44);

    let xPos = margin + 16;
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = isHeader ? '#FFFFFF' : '#0F172A';
      ctx.font = isHeader
        ? 'bold 18px "Plus Jakarta Sans", Arial, sans-serif'
        : '18px "JetBrains Mono", Arial, sans-serif';
      ctx.fillText(rows[rIdx][c], xPos, y);
      xPos += colWidths[c];
    }
    y += 44;
  }
  y += 24;

  // Vẽ đồ thị Pareto Front thu nhỏ trực tiếp trên PDF nếu là >= 2 mục tiêu
  if ((iwo || nsg) && record.objectiveNames.length >= 2) {
    ensureSpace(400);
    drawSectionTitle('4. Biểu đồ Pareto Front (f₁ vs f₂)');
    const chartX = margin + 60;
    const chartY = y + 10;
    const chartW = contentW - 100;
    const chartH = 290;

    const iwoPts = iwo?.representativeFront.map((p) => [p.f[0], p.f[1]]) ?? [];
    const nsgPts = nsg?.representativeFront.map((p) => [p.f[0], p.f[1]]) ?? [];
    const refPts = record.referenceParetoSample.map((p) => [p[0], p[1]]);
    const allPts = [...iwoPts, ...nsgPts, ...refPts];

    if (allPts.length > 0) {
      const minX = Math.min(...allPts.map((p) => p[0]));
      const maxX = Math.max(...allPts.map((p) => p[0]));
      const minY = Math.min(...allPts.map((p) => p[1]));
      const maxY = Math.max(...allPts.map((p) => p[1]));
      const spanX = Math.max(1e-6, maxX - minX);
      const spanY = Math.max(1e-6, maxY - minY);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(chartX, chartY, chartW, chartH);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(chartX, chartY, chartW, chartH);

      const mapX = (v: number) => chartX + 20 + ((v - minX) / spanX) * (chartW - 40);
      const mapY = (v: number) => chartY + chartH - 20 - ((v - minY) / spanY) * (chartH - 40);

      // Tập lý thuyết
      ctx.fillStyle = '#94A3B8';
      for (const p of refPts) {
        ctx.beginPath();
        ctx.arc(mapX(p[0]), mapY(p[1]), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // IWO (hình tròn xanh dương)
      ctx.fillStyle = '#2563EB';
      for (const p of iwoPts) {
        ctx.beginPath();
        ctx.arc(mapX(p[0]), mapY(p[1]), 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // NSGA-II (tam giác cam)
      ctx.fillStyle = '#EA580C';
      for (const p of nsgPts) {
        const px = mapX(p[0]);
        const py = mapY(p[1]);
        ctx.beginPath();
        ctx.moveTo(px, py - 6);
        ctx.lineTo(px - 5.5, py + 5);
        ctx.lineTo(px + 5.5, py + 5);
        ctx.closePath();
        ctx.fill();
      }

      // Chú thích trục & màu
      ctx.fillStyle = '#334155';
      ctx.font = '16px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(`Trục X: ${record.objectiveNames[0]} [${minX.toFixed(2)} .. ${maxX.toFixed(2)}]`, chartX, chartY + chartH + 26);
      ctx.fillText(`Trục Y: ${record.objectiveNames[1]} [${minY.toFixed(2)} .. ${maxY.toFixed(2)}]`, chartX + 420, chartY + chartH + 26);
      ctx.fillStyle = '#2563EB';
      ctx.fillText('● IWO', chartX + 20, chartY - 8);
      ctx.fillStyle = '#EA580C';
      ctx.fillText('▲ NSGA-II', chartX + 120, chartY - 8);
      if (refPts.length > 0) {
        ctx.fillStyle = '#64748B';
        ctx.fillText('• Pareto Lý thuyết', chartX + 250, chartY - 8);
      }

      y = chartY + chartH + 60;
    }
  }

  drawSectionTitle('5. Nhận xét & Kết luận thực nghiệm');
  if (record.analysis) {
    for (const pt of record.analysis.summaryPoints) {
      drawParagraph(`• ${pt}`, 18, '#1E293B');
    }
    drawParagraph(`Kết luận: ${record.analysis.tradeoffConclusion}`, 19, '#0F2544');
  }

  // Ghi trang cuối vào PDF
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297);
  pdf.save(`bao-cao-iwo-nsga2-${record.problemId.toLowerCase()}.pdf`);
}
