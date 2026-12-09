import { ExperimentRecord } from '../types/optimization';

function csvEscape(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Xuất kết quả so sánh thực nghiệm và tập nghiệm Pareto ra file CSV (hỗ trợ UTF-8 tiếng Việt trên Excel)
 */
export function exportExperimentToCSV(record: ExperimentRecord): void {
  const lines: string[] = [];

  lines.push('BÁO CÁO KẾT QUẢ THỰC NGHIỆM IWO VÀ NSGA-II');
  lines.push(`Bài toán,${csvEscape(record.problemName)}`);
  lines.push(`Thời gian thực nghiệm,${csvEscape(new Date(record.timestamp).toLocaleString('vi-VN'))}`);
  lines.push(`Số biến,${record.config.numVariables}`);
  lines.push(`Số mục tiêu,${record.config.numObjectives}`);
  lines.push(`Kích thước quần thể,${record.config.populationSize}`);
  lines.push(`Số thế hệ,${record.config.generations}`);
  lines.push(`Số lần chạy,${record.config.numRuns}`);
  lines.push(`Seed gốc,${record.config.seed}`);
  lines.push('');

  lines.push('BẢNG SO SÁNH TỔNG HỢP');
  lines.push('Tiêu chí,IWO (TB),IWO (Độ lệch chuẩn),NSGA-II (TB),NSGA-II (Độ lệch chuẩn)');
  const iwo = record.iwoStats;
  const nsg = record.nsgaStats;

  lines.push(
    [
      'Thời gian chạy (s)',
      iwo ? iwo.meanRuntimeSec.toFixed(4) : 'N/A',
      iwo ? iwo.stdRuntimeSec.toFixed(4) : 'N/A',
      nsg ? nsg.meanRuntimeSec.toFixed(4) : 'N/A',
      nsg ? nsg.stdRuntimeSec.toFixed(4) : 'N/A',
    ].join(',')
  );
  lines.push(
    [
      'Hypervolume (HV)',
      iwo ? iwo.meanHV.toFixed(6) : 'N/A',
      iwo ? iwo.stdHV.toFixed(6) : 'N/A',
      nsg ? nsg.meanHV.toFixed(6) : 'N/A',
      nsg ? nsg.stdHV.toFixed(6) : 'N/A',
    ].join(',')
  );
  lines.push(
    [
      'IGD',
      iwo?.meanIGD !== null && iwo?.meanIGD !== undefined ? iwo.meanIGD.toFixed(6) : 'Không có tập tham chiếu',
      iwo?.stdIGD !== null && iwo?.stdIGD !== undefined ? iwo.stdIGD.toFixed(6) : 'N/A',
      nsg?.meanIGD !== null && nsg?.meanIGD !== undefined ? nsg.meanIGD.toFixed(6) : 'Không có tập tham chiếu',
      nsg?.stdIGD !== null && nsg?.stdIGD !== undefined ? nsg.stdIGD.toFixed(6) : 'N/A',
    ].join(',')
  );
  lines.push(
    [
      'Số nghiệm Pareto',
      iwo ? iwo.meanParetoCount.toFixed(2) : 'N/A',
      iwo ? iwo.stdParetoCount.toFixed(2) : 'N/A',
      nsg ? nsg.meanParetoCount.toFixed(2) : 'N/A',
      nsg ? nsg.stdParetoCount.toFixed(2) : 'N/A',
    ].join(',')
  );
  lines.push(
    [
      'Số thế hệ hội tụ',
      iwo ? iwo.meanConvergenceGen.toFixed(1) : 'N/A',
      iwo ? iwo.stdConvergenceGen.toFixed(1) : 'N/A',
      nsg ? nsg.meanConvergenceGen.toFixed(1) : 'N/A',
      nsg ? nsg.stdConvergenceGen.toFixed(1) : 'N/A',
    ].join(',')
  );
  lines.push('');

  lines.push('TẬP NGHIỆM PARETO ĐẠI DIỆN');
  const objHeaders = record.objectiveNames.map((n) => csvEscape(n)).join(',');
  lines.push(`Thuật toán,${objHeaders}`);
  if (iwo) {
    for (const ind of iwo.representativeFront) {
      lines.push(`IWO,${ind.f.map((v) => v.toFixed(6)).join(',')}`);
    }
  }
  if (nsg) {
    for (const ind of nsg.representativeFront) {
      lines.push(`NSGA-II,${ind.f.map((v) => v.toFixed(6)).join(',')}`);
    }
  }

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bao-cao-${record.problemId.toLowerCase()}-${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Xuất toàn bộ bảng lịch sử các lần chạy ra file CSV
 */
export function exportHistoryListToCSV(records: ExperimentRecord[]): void {
  const lines: string[] = [];
  lines.push(
    'Thời gian,Bài toán,Thuật toán,Số biến,Quần thể,Thế hệ,Seed,IWO Runtime(s),IWO HV,IWO IGD,IWO Pareto,NSGA-II Runtime(s),NSGA-II HV,NSGA-II IGD,NSGA-II Pareto'
  );
  for (const r of records) {
    const algoLabel = r.iwoStats && r.nsgaStats ? 'IWO & NSGA-II' : r.iwoStats ? 'IWO' : 'NSGA-II';
    lines.push(
      [
        csvEscape(new Date(r.timestamp).toLocaleString('vi-VN')),
        csvEscape(r.problemName),
        csvEscape(algoLabel),
        r.config.numVariables,
        r.config.populationSize,
        r.config.generations,
        r.config.seed,
        r.iwoStats ? r.iwoStats.meanRuntimeSec.toFixed(4) : '',
        r.iwoStats ? r.iwoStats.meanHV.toFixed(5) : '',
        r.iwoStats?.meanIGD != null ? r.iwoStats.meanIGD.toFixed(5) : '',
        r.iwoStats ? r.iwoStats.meanParetoCount.toFixed(1) : '',
        r.nsgaStats ? r.nsgaStats.meanRuntimeSec.toFixed(4) : '',
        r.nsgaStats ? r.nsgaStats.meanHV.toFixed(5) : '',
        r.nsgaStats?.meanIGD != null ? r.nsgaStats.meanIGD.toFixed(5) : '',
        r.nsgaStats ? r.nsgaStats.meanParetoCount.toFixed(1) : '',
      ].join(',')
    );
  }
  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lich-su-thuc-nghiem-${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
