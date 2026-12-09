import { ProblemDefinition, VariableBound } from '../types/optimization';

function filterPareto2D(points: number[][]): number[][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const res: number[][] = [];
  let minF2 = Infinity;
  for (const p of sorted) {
    if (p[1] < minF2) {
      res.push(p);
      minF2 = p[1];
    }
  }
  return res;
}

// Tạo tập tham chiếu thực nghiệm từ khảo sát lưới vật lý của mô hình ứng dụng
function sampleGridPareto(
  bounds: VariableBound[],
  evaluate: (x: number[], m: number) => number[],
  stepsPerVar: number,
  targetCount = 140
): number[][] {
  const pts: number[][] = [];
  const d = bounds.length;
  const idx = new Array<number>(d).fill(0);

  function walk(dim: number) {
    if (dim === d) {
      const x = idx.map((k, j) => bounds[j].min + ((bounds[j].max - bounds[j].min) * k) / stepsPerVar);
      pts.push(evaluate(x, 2));
      return;
    }
    for (let k = 0; k <= stepsPerVar; k++) {
      idx[dim] = k;
      walk(dim + 1);
    }
  }
  walk(0);
  const pf = filterPareto2D(pts);
  if (pf.length <= targetCount) return pf;
  const stride = (pf.length - 1) / (targetCount - 1);
  return Array.from({ length: targetCount }, (_, i) => pf[Math.round(i * stride)]);
}

// 1. Tối ưu thiết kế hệ truyền động xe điện
const EV_BOUNDS: VariableBound[] = [
  { min: 25, max: 100, label: 'x₁: Dung lượng pin (kWh)' },
  { min: 60, max: 240, label: 'x₂: Công suất động cơ (kW)' },
  { min: 6, max: 12, label: 'x₃: Tỉ số truyền hộp số' },
  { min: 0.2, max: 0.36, label: 'x₄: Hệ số cản khí động Cd' },
];

const evalEV = (x: number[]): number[] => {
  const [battery, power, ratio, cd] = x;
  // f1: Tổng chi phí chế tạo pin, động cơ và tối ưu khí động học (nghìn USD)
  const cost =
    11.5 +
    0.155 * battery +
    0.032 * power +
    28 * (0.36 - cd) ** 2 +
    0.12 * (ratio - 8.5) ** 2;

  // f2: Mức tiêu thụ năng lượng chuẩn hóa + phạt hiệu năng động lực học (kWh/100km quy đổi)
  const massPenalty = 0.045 * battery + 0.015 * power;
  const aeroLoss = 26 * cd;
  const drivetrainPenalty = 0.22 * (ratio - 9.2) ** 2;
  const rangeDeficit = 280 / battery; // pin lớn giúp giảm áp lực chu kỳ sạc sâu
  const accelPenalty = 320 / power; // công suất lớn cải thiện độ linh hoạt gia tốc
  const energyIndex = 10.5 + massPenalty + aeroLoss + drivetrainPenalty + rangeDeficit + accelPenalty;

  return [cost, energyIndex];
};

export const EV_PROBLEM: ProblemDefinition = {
  id: 'APP_EV',
  shortName: 'Xe điện',
  name: 'Tối ưu hệ truyền động xe điện (EV)',
  category: 'APPLICATION',
  description:
    'Cân bằng giữa chi phí chế tạo hệ thống pin - động cơ - khí động học và hiệu suất tiêu thụ năng lượng kết hợp độ linh hoạt vận hành của xe điện đô thị.',
  difficulty: 'Trung bình',
  defaultVariables: 4,
  minVariables: 4,
  maxVariables: 4,
  allowVariableChange: false,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 80,
  defaultGenerations: 150,
  boundsDescription: 'x₁∈[25,100] kWh; x₂∈[60,240] kW; x₃∈[6,12]; x₄∈[0.20,0.36]',
  optimizationGoal: 'Giảm chi phí sản xuất (nghìn USD) và giảm chỉ số tiêu hao năng lượng quy đổi',
  applicationContext:
    'Bài toán thiết kế kỹ thuật ô tô điện: tăng dung lượng pin và công suất cải thiện tầm hoạt động và khả năng tăng tốc nhưng làm tăng chi phí và khối lượng.',
  hasTrueParetoFront: true,
  getBounds: () => EV_BOUNDS,
  getObjectivesInfo: () => [
    {
      name: 'Chi phí chế tạo (nghìn USD)',
      formula: 'f₁ = 11.5 + 0.155x₁ + 0.032x₂ + 28(0.36-x₄)² + 0.12(x₃-8.5)²',
      direction: 'min',
      unit: 'nghìn USD',
    },
    {
      name: 'Chỉ số tiêu hao & hiệu năng',
      formula: 'f₂ = 10.5 + 0.045x₁ + 0.015x₂ + 26x₄ + 0.22(x₃-9.2)² + 280/x₁ + 320/x₂',
      direction: 'min',
      unit: 'kWh/100km*',
    },
  ],
  evaluate: evalEV,
  getReferenceParetoFront: () => sampleGridPareto(EV_BOUNDS, evalEV, 14, 140),
};

// 2. Tối ưu quy trình gia công cơ khí (CNC)
const MFG_BOUNDS: VariableBound[] = [
  { min: 80, max: 260, label: 'x₁: Tốc độ cắt v (m/phút)' },
  { min: 0.08, max: 0.4, label: 'x₂: Lượng chạy dao f (mm/vòng)' },
  { min: 0.5, max: 3.0, label: 'x₃: Chiều sâu cắt d (mm)' },
];

const evalMFG = (x: number[]): number[] => {
  const [v, feed, depth] = x;
  // f1: Tổng thời gian gia công + thời gian thay dao phân bổ (phút/chi tiết)
  const machiningTime = 1400 / (v * feed * depth) + 0.35 + 0.000018 * v * v * feed;
  // f2: Độ nhám bề mặt và hao mòn dao quy đổi (μm)
  const surfaceRoughness = 0.85 + 16 * feed * feed + 0.38 * Math.pow(depth, 1.35) + 0.000045 * v * v;
  return [machiningTime, surfaceRoughness];
};

export const MANUFACTURING_PROBLEM: ProblemDefinition = {
  id: 'APP_MFG',
  shortName: 'Sản xuất CNC',
  name: 'Tối ưu quy trình gia công sản xuất CNC',
  category: 'APPLICATION',
  description:
    'Tìm bộ thông số cắt gọt tối ưu (tốc độ cắt, bước tiến dao, chiều sâu cắt) để vừa rút ngắn thời gian chu kỳ sản xuất vừa đảm bảo chất lượng bề mặt chi tiết.',
  difficulty: 'Trung bình',
  defaultVariables: 3,
  minVariables: 3,
  maxVariables: 3,
  allowVariableChange: false,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 80,
  defaultGenerations: 150,
  boundsDescription: 'x₁∈[80,260] m/phút; x₂∈[0.08,0.40] mm/vòng; x₃∈[0.5,3.0] mm',
  optimizationGoal: 'Giảm thời gian gia công (phút/sp) và giảm độ nhám - mòn dao (μm)',
  applicationContext:
    'Tăng tốc độ và lượng chạy dao giúp tăng năng suất dây chuyền nhưng làm tăng rung động, độ nhám Ra và chi phí thay dao.',
  hasTrueParetoFront: true,
  getBounds: () => MFG_BOUNDS,
  getObjectivesInfo: () => [
    {
      name: 'Thời gian gia công (phút)',
      formula: 'f₁ = 1400/(x₁·x₂·x₃) + 0.35 + 0.000018·x₁²·x₂',
      direction: 'min',
      unit: 'phút',
    },
    {
      name: 'Độ nhám & mòn dao (μm)',
      formula: 'f₂ = 0.85 + 16x₂² + 0.38x₃^1.35 + 0.000045x₁²',
      direction: 'min',
      unit: 'μm',
    },
  ],
  evaluate: evalMFG,
  getReferenceParetoFront: () => sampleGridPareto(MFG_BOUNDS, evalMFG, 24, 140),
};

// 3. Tối ưu mạng máy tính
const NET_BOUNDS: VariableBound[] = [
  { min: 10, max: 100, label: 'x₁: Băng thông kênh chính (Mbps)' },
  { min: 5, max: 80, label: 'x₂: Băng thông kênh dự phòng (Mbps)' },
  { min: 10, max: 200, label: 'x₃: Ngưỡng bộ đệm hàng đợi (gói)' },
  { min: 1, max: 20, label: 'x₄: Tần suất cân bằng tải (Hz)' },
];

const evalNET = (x: number[]): number[] => {
  const [bwMain, bwBackup, queueSize, lbFreq] = x;
  // f1: Độ trễ trung bình gói tin toàn mạng (ms)
  const latency = 520 / (bwMain + 0.55 * bwBackup) + 0.065 * queueSize + 24 / lbFreq + 1.8;
  // f2: Chi phí thuê băng thông & năng lượng xử lý định tuyến (triệu VNĐ/tháng)
  const cost = 0.42 * bwMain + 0.35 * bwBackup + 1.15 * lbFreq + 220 / (queueSize + 15);
  return [latency, cost];
};

export const NETWORK_PROBLEM: ProblemDefinition = {
  id: 'APP_NET',
  shortName: 'Mạng máy tính',
  name: 'Tối ưu phân bổ tài nguyên mạng máy tính',
  category: 'APPLICATION',
  description:
    'Tối ưu hóa băng thông kênh truyền, bộ đệm hàng đợi và tần suất cân bằng tải nhằm giảm độ trễ truyền dữ liệu đồng thời tiết kiệm chi phí hạ tầng mạng.',
  difficulty: 'Trung bình',
  defaultVariables: 4,
  minVariables: 4,
  maxVariables: 4,
  allowVariableChange: false,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 80,
  defaultGenerations: 150,
  boundsDescription: 'x₁∈[10,100] Mbps; x₂∈[5,80] Mbps; x₃∈[10,200] gói; x₄∈[1,20] Hz',
  optimizationGoal: 'Giảm độ trễ mạng (ms) và giảm chi phí vận hành (triệu VNĐ/tháng)',
  applicationContext:
    'Mô hình QoS mạng doanh nghiệp: tăng băng thông và tần suất điều phối làm giảm độ trễ nhưng tăng mạnh chi phí thuê đường truyền và tiêu thụ điện router.',
  hasTrueParetoFront: true,
  getBounds: () => NET_BOUNDS,
  getObjectivesInfo: () => [
    {
      name: 'Độ trễ trung bình (ms)',
      formula: 'f₁ = 520/(x₁ + 0.55x₂) + 0.065x₃ + 24/x₄ + 1.8',
      direction: 'min',
      unit: 'ms',
    },
    {
      name: 'Chi phí hạ tầng (triệu VNĐ)',
      formula: 'f₂ = 0.42x₁ + 0.35x₂ + 1.15x₄ + 220/(x₃ + 15)',
      direction: 'min',
      unit: 'tr.đ/tháng',
    },
  ],
  evaluate: evalNET,
  getReferenceParetoFront: () => sampleGridPareto(NET_BOUNDS, evalNET, 14, 140),
};

// 4. Tối ưu hệ thống năng lượng mặt trời
const SOLAR_BOUNDS: VariableBound[] = [
  { min: 5, max: 60, label: 'x₁: Công suất dàn pin PV (kWp)' },
  { min: 10, max: 120, label: 'x₂: Dung lượng lưu trữ pin (kWh)' },
  { min: 5, max: 45, label: 'x₃: Góc nghiêng lắp đặt (độ)' },
  { min: 0.1, max: 0.5, label: 'x₄: Hệ số dự phòng tải' },
];

const evalSOLAR = (x: number[]): number[] => {
  const [pvKw, batKwh, tilt, reserve] = x;
  // f1: Tổng chi phí đầu tư quy đổi hàng năm (triệu VNĐ/năm)
  const annualizedCost = 2.45 * pvKw + 1.35 * batKwh + 0.05 * (tilt - 15) ** 2 + 22 * reserve;
  // f2: Xác suất thiếu hụt điện năng LPSP (%)
  const tiltFactor = 1 + 0.0014 * (tilt - 20) ** 2;
  const lpsp = 45 * Math.exp(-0.048 * pvKw - 0.022 * batKwh) * tiltFactor * (1 - 0.42 * reserve);
  return [annualizedCost, Math.max(0, lpsp)];
};

export const SOLAR_PROBLEM: ProblemDefinition = {
  id: 'APP_SOLAR',
  shortName: 'Năng lượng mặt trời',
  name: 'Tối ưu hệ thống điện mặt trời kết hợp lưu trữ',
  category: 'APPLICATION',
  description:
    'Xác định công suất pin PV, dung lượng ắc quy, góc nghiêng và hệ số dự phòng nhằm tối thiểu hóa chi phí đầu tư hằng năm và tỷ lệ thiếu hụt điện LPSP.',
  difficulty: 'Trung bình',
  defaultVariables: 4,
  minVariables: 4,
  maxVariables: 4,
  allowVariableChange: false,
  defaultObjectives: 2,
  minObjectives: 2,
  maxObjectives: 2,
  allowObjectiveChange: false,
  defaultPopulation: 80,
  defaultGenerations: 150,
  boundsDescription: 'x₁∈[5,60] kWp; x₂∈[10,120] kWh; x₃∈[5,45] độ; x₄∈[0.1,0.5]',
  optimizationGoal: 'Giảm chi phí quy đổi (triệu VNĐ/năm) và giảm tỷ lệ thiếu điện LPSP (%)',
  applicationContext:
    'Bài toán quy hoạch lưới điện vi mô năng lượng tái tạo: đầu tư công suất PV và pin lưu trữ lớn giúp giảm LPSP về gần 0% nhưng chi phí vốn tăng cao.',
  hasTrueParetoFront: true,
  getBounds: () => SOLAR_BOUNDS,
  getObjectivesInfo: () => [
    {
      name: 'Chi phí quy đổi (tr.đ/năm)',
      formula: 'f₁ = 2.45x₁ + 1.35x₂ + 0.05(x₃ - 15)² + 22x₄',
      direction: 'min',
      unit: 'tr.đ/năm',
    },
    {
      name: 'Tỷ lệ thiếu điện LPSP (%)',
      formula: 'f₂ = 45·exp(-0.048x₁ - 0.022x₂)·[1 + 0.0014(x₃-20)²]·(1 - 0.42x₄)',
      direction: 'min',
      unit: '%',
    },
  ],
  evaluate: evalSOLAR,
  getReferenceParetoFront: () => sampleGridPareto(SOLAR_BOUNDS, evalSOLAR, 14, 140),
};

export const APPLICATION_PROBLEMS: ProblemDefinition[] = [
  EV_PROBLEM,
  MANUFACTURING_PROBLEM,
  NETWORK_PROBLEM,
  SOLAR_PROBLEM,
];
