import { AlgorithmAggregateStats, AlgorithmName, AutoAnalysisResult } from '../types/optimization';

function compareMetric(
  aVal: number,
  bVal: number,
  preferSmaller: boolean,
  relThreshold = 0.015
): AlgorithmName | 'Hòa' {
  const denom = Math.max(Math.abs(aVal), Math.abs(bVal), 1e-9);
  if (Math.abs(aVal - bVal) / denom <= relThreshold) {
    return 'Hòa';
  }
  if (preferSmaller) {
    return aVal < bVal ? 'IWO' : 'NSGA-II';
  }
  return aVal > bVal ? 'IWO' : 'NSGA-II';
}

/**
 * Phân tích tự động dựa hoàn toàn trên số liệu thực nghiệm của lần chạy,
 * không áp đặt mặc định thuật toán nào luôn tốt hơn.
 */
export function generateAutoAnalysis(
  iwoStats?: AlgorithmAggregateStats,
  nsgaStats?: AlgorithmAggregateStats,
  hasReferenceFront = true
): AutoAnalysisResult {
  if (!iwoStats && !nsgaStats) {
    return {
      fasterAlgorithm: null,
      higherHVAlgorithm: null,
      lowerIGDAlgorithm: null,
      moreParetoAlgorithm: null,
      betterDiversityAlgorithm: null,
      moreStableAlgorithm: null,
      summaryPoints: ['Chưa có dữ liệu thực nghiệm để phân tích.'],
      tradeoffConclusion: 'Hãy chạy ít nhất một thuật toán để thu thập số liệu đánh giá.',
    };
  }

  if (iwoStats && !nsgaStats) {
    return {
      fasterAlgorithm: 'IWO',
      higherHVAlgorithm: 'IWO',
      lowerIGDAlgorithm: hasReferenceFront ? 'IWO' : null,
      moreParetoAlgorithm: 'IWO',
      betterDiversityAlgorithm: 'IWO',
      moreStableAlgorithm: iwoStats.runs.length > 1 ? 'IWO' : null,
      summaryPoints: [
        `Chỉ chạy riêng IWO: thời gian thực thi trung bình ${iwoStats.meanRuntimeSec.toFixed(3)} giây.`,
        `Hypervolume đạt ${iwoStats.meanHV.toFixed(4)} với trung bình ${iwoStats.meanParetoCount.toFixed(1)} nghiệm Pareto.`,
        iwoStats.meanIGD !== null
          ? `Chỉ số IGD đạt ${iwoStats.meanIGD.toFixed(5)} (hội tụ ở thế hệ ~${Math.round(iwoStats.meanConvergenceGen)}).`
          : 'Không có tập Pareto tham chiếu nên chỉ số IGD không được tính.',
      ],
      tradeoffConclusion:
        'Đã hoàn thành thực nghiệm cho IWO. Để có đối chiếu trực tiếp tốc độ và chất lượng nghiệm, hãy chạy chế độ so sánh cả hai thuật toán.',
    };
  }

  if (!iwoStats && nsgaStats) {
    return {
      fasterAlgorithm: 'NSGA-II',
      higherHVAlgorithm: 'NSGA-II',
      lowerIGDAlgorithm: hasReferenceFront ? 'NSGA-II' : null,
      moreParetoAlgorithm: 'NSGA-II',
      betterDiversityAlgorithm: 'NSGA-II',
      moreStableAlgorithm: nsgaStats.runs.length > 1 ? 'NSGA-II' : null,
      summaryPoints: [
        `Chỉ chạy riêng NSGA-II: thời gian thực thi trung bình ${nsgaStats.meanRuntimeSec.toFixed(3)} giây.`,
        `Hypervolume đạt ${nsgaStats.meanHV.toFixed(4)} với trung bình ${nsgaStats.meanParetoCount.toFixed(1)} nghiệm Pareto.`,
        nsgaStats.meanIGD !== null
          ? `Chỉ số IGD đạt ${nsgaStats.meanIGD.toFixed(5)} (hội tụ ở thế hệ ~${Math.round(nsgaStats.meanConvergenceGen)}).`
          : 'Không có tập Pareto tham chiếu nên chỉ số IGD không được tính.',
      ],
      tradeoffConclusion:
        'Đã hoàn thành thực nghiệm cho NSGA-II. Hãy chạy chế độ so sánh cả hai thuật toán để đối chiếu trực tiếp với IWO.',
    };
  }

  // So sánh cả hai thuật toán trên số liệu thực tế
  const iwo = iwoStats!;
  const nsg = nsgaStats!;

  const fasterAlgorithm = compareMetric(iwo.meanRuntimeSec, nsg.meanRuntimeSec, true, 0.03);
  const higherHVAlgorithm = compareMetric(iwo.meanHV, nsg.meanHV, false, 0.01);
  const lowerIGDAlgorithm =
    hasReferenceFront && iwo.meanIGD !== null && nsg.meanIGD !== null
      ? compareMetric(iwo.meanIGD, nsg.meanIGD, true, 0.02)
      : null;
  const moreParetoAlgorithm = compareMetric(iwo.meanParetoCount, nsg.meanParetoCount, false, 0.03);
  const betterDiversityAlgorithm = compareMetric(iwo.meanSpacing, nsg.meanSpacing, true, 0.03);

  // Độ ổn định qua nhiều lần chạy dựa trên hệ số biến thiên của HV (CV = stdHV / meanHV)
  let moreStableAlgorithm: AlgorithmName | 'Hòa' | null = null;
  if (iwo.runs.length > 1 && nsg.runs.length > 1) {
    const cvIwo = iwo.stdHV / Math.max(1e-9, iwo.meanHV);
    const cvNsg = nsg.stdHV / Math.max(1e-9, nsg.meanHV);
    moreStableAlgorithm = compareMetric(cvIwo, cvNsg, true, 0.05);
  }

  const points: string[] = [];

  if (fasterAlgorithm === 'Hòa') {
    points.push(
      `Thời gian chạy: Hai thuật toán có tốc độ tương đương (IWO: ${iwo.meanRuntimeSec.toFixed(3)}s so với NSGA-II: ${nsg.meanRuntimeSec.toFixed(3)}s).`
    );
  } else {
    const fastVal = fasterAlgorithm === 'IWO' ? iwo.meanRuntimeSec : nsg.meanRuntimeSec;
    const slowVal = fasterAlgorithm === 'IWO' ? nsg.meanRuntimeSec : iwo.meanRuntimeSec;
    const ratio = slowVal / Math.max(1e-6, fastVal);
    points.push(
      `Tốc độ thực thi: ${fasterAlgorithm} nhanh hơn (${fastVal.toFixed(3)}s so với ${slowVal.toFixed(3)}s, nhanh hơn khoảng ${ratio.toFixed(2)} lần).`
    );
  }

  if (higherHVAlgorithm === 'Hòa') {
    points.push(
      `Độ bao phủ Hypervolume (HV): Hai thuật toán đạt mức HV tương đương (IWO: ${iwo.meanHV.toFixed(4)} vs NSGA-II: ${nsg.meanHV.toFixed(4)}).`
    );
  } else {
    points.push(
      `Độ bao phủ Hypervolume (HV): ${higherHVAlgorithm} đạt giá trị cao hơn (IWO: ${iwo.meanHV.toFixed(4)} vs NSGA-II: ${nsg.meanHV.toFixed(4)}), cho thấy chất lượng bao phủ mặt biên tốt hơn.`
    );
  }

  if (lowerIGDAlgorithm === null) {
    points.push(
      'Chỉ số IGD: Bài toán hiện tại chưa có tập Pareto Front tham chiếu nên không tính IGD.'
    );
  } else if (lowerIGDAlgorithm === 'Hòa') {
    points.push(
      `Độ sát biên Pareto (IGD): Hai thuật toán cho khoảng cách IGD tương đương (IWO: ${iwo.meanIGD!.toFixed(5)} vs NSGA-II: ${nsg.meanIGD!.toFixed(5)}).`
    );
  } else {
    points.push(
      `Độ sát biên Pareto (IGD): ${lowerIGDAlgorithm} có IGD thấp hơn (IWO: ${iwo.meanIGD!.toFixed(5)} vs NSGA-II: ${nsg.meanIGD!.toFixed(5)}), tiệm cận tập Pareto lý thuyết gần hơn.`
    );
  }

  if (moreParetoAlgorithm === 'Hòa') {
    points.push(
      `Số lượng nghiệm Pareto: Hai thuật toán thu được số lượng nghiệm không trội tương đương (${iwo.meanParetoCount.toFixed(1)} vs ${nsg.meanParetoCount.toFixed(1)}).`
    );
  } else {
    points.push(
      `Số lượng nghiệm Pareto: ${moreParetoAlgorithm} tìm được nhiều nghiệm không trội hơn (${iwo.meanParetoCount.toFixed(1)} của IWO so với ${nsg.meanParetoCount.toFixed(1)} của NSGA-II).`
    );
  }

  if (betterDiversityAlgorithm === 'Hòa') {
    points.push(
      `Độ đa dạng phân bố (Spacing): Mức độ trải đều dọc theo mặt biên của hai thuật toán tương đương (${iwo.meanSpacing.toFixed(4)} vs ${nsg.meanSpacing.toFixed(4)}).`
    );
  } else {
    points.push(
      `Độ đa dạng phân bố (Spacing): ${betterDiversityAlgorithm} phân bố nghiệm đồng đều hơn trên biên Pareto (Spacing: ${iwo.meanSpacing.toFixed(4)} của IWO so với ${nsg.meanSpacing.toFixed(4)} của NSGA-II, giá trị càng nhỏ càng đều).`
    );
  }

  if (moreStableAlgorithm !== null) {
    if (moreStableAlgorithm === 'Hòa') {
      points.push(
        `Độ ổn định qua ${iwo.runs.length} lần chạy: Độ lệch chuẩn HV của cả hai thuật toán tương đương (IWO ±${iwo.stdHV.toFixed(4)} vs NSGA-II ±${nsg.stdHV.toFixed(4)}).`
      );
    } else {
      points.push(
        `Độ ổn định qua ${iwo.runs.length} lần chạy: ${moreStableAlgorithm} có biến thiên HV thấp hơn và ổn định hơn (IWO ±${iwo.stdHV.toFixed(4)} vs NSGA-II ±${nsg.stdHV.toFixed(4)}).`
      );
    }
  } else {
    points.push(
      'Độ ổn định qua nhiều lần chạy: Thực nghiệm hiện tại chạy 1 lần; hãy tăng "Số lần chạy thử nghiệm" (>= 3) để đánh giá độ lệch chuẩn và độ ổn định.'
    );
  }

  // Kết luận tổng quan phản ánh sự đánh đổi thực tế
  const iwoQualityWins =
    (higherHVAlgorithm === 'IWO' ? 1 : 0) + (lowerIGDAlgorithm === 'IWO' ? 1 : 0);
  const nsgaQualityWins =
    (higherHVAlgorithm === 'NSGA-II' ? 1 : 0) + (lowerIGDAlgorithm === 'NSGA-II' ? 1 : 0);

  let tradeoffConclusion = '';
  if (iwoQualityWins > nsgaQualityWins && fasterAlgorithm === 'IWO') {
    tradeoffConclusion =
      'Trên cấu hình và bài toán này, IWO đồng thời đạt chất lượng nghiệm Pareto (HV/IGD) tốt hơn và thời gian thực thi nhanh hơn so với NSGA-II.';
  } else if (nsgaQualityWins > iwoQualityWins && fasterAlgorithm === 'NSGA-II') {
    tradeoffConclusion =
      'Trên cấu hình và bài toán này, NSGA-II vừa cho chất lượng nghiệm Pareto (HV/IGD) vượt trội hơn vừa có thời gian thực thi nhanh hơn IWO.';
  } else if (fasterAlgorithm !== 'Hòa' && iwoQualityWins !== nsgaQualityWins) {
    const qualityWinner = iwoQualityWins > nsgaQualityWins ? 'IWO' : 'NSGA-II';
    if (fasterAlgorithm !== qualityWinner) {
      tradeoffConclusion = `Kết quả thể hiện rõ sự đánh đổi giữa tốc độ và chất lượng nghiệm: ${fasterAlgorithm} hoàn thành nhanh hơn, trong khi ${qualityWinner} đạt độ bao phủ và độ chính xác Pareto tốt hơn. Việc lựa chọn thuật toán phụ thuộc vào ưu tiên thời gian tính toán hay chất lượng tập nghiệm.`;
    } else {
      tradeoffConclusion = `${qualityWinner} cho thấy sự cân bằng tốt hơn ở cả tốc độ hội tụ lẫn chất lượng tập nghiệm Pareto trong lần thử nghiệm này.`;
    }
  } else {
    tradeoffConclusion =
      'Hai thuật toán cho hiệu năng sát nhau trên bài toán này. Có thể điều chỉnh số thế hệ hoặc tham số đặc trưng (độ lệch chuẩn IWO hoặc xác suất lai ghép/đột biến NSGA-II) để khảo sát sâu hơn.';
  }

  return {
    fasterAlgorithm,
    higherHVAlgorithm,
    lowerIGDAlgorithm,
    moreParetoAlgorithm,
    betterDiversityAlgorithm,
    moreStableAlgorithm,
    summaryPoints: points,
    tradeoffConclusion,
  };
}
