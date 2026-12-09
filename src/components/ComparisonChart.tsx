import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExperimentRecord } from '../types/optimization';

interface ComparisonChartProps {
  record: ExperimentRecord | null;
}

const IWO_COLOR = '#2563EB';
const NSGA_COLOR = '#EA580C';

interface MetricBarDatum {
  name: string;
  value: number;
  std: number;
  fill: string;
}

const SingleMetricBarCard: React.FC<{
  title: string;
  subtitle: string;
  unit: string;
  decimals: number;
  iwoVal: number | null;
  iwoStd: number;
  nsgVal: number | null;
  nsgStd: number;
  multiRun: boolean;
  emptyNotice?: string;
}> = ({
  title,
  subtitle,
  unit,
  decimals,
  iwoVal,
  iwoStd,
  nsgVal,
  nsgStd,
  multiRun,
  emptyNotice,
}) => {
  const data: MetricBarDatum[] = [];
  if (iwoVal !== null) {
    data.push({ name: 'IWO', value: Number(iwoVal.toFixed(decimals)), std: iwoStd, fill: IWO_COLOR });
  }
  if (nsgVal !== null) {
    data.push({ name: 'NSGA-II', value: Number(nsgVal.toFixed(decimals)), std: nsgStd, fill: NSGA_COLOR });
  }

  return (
    <div className="surface-card p-4">
      <div className="mb-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="flex h-52 items-center justify-center rounded-lg bg-slate-50 px-4 text-center text-xs text-slate-500">
          {emptyNotice ?? 'Không có dữ liệu'}
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 26, right: 16, left: 10, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 600, fill: '#0F172A' }} />
              <YAxis
                domain={[0, (dataMax: number) => (dataMax > 0 ? Number((dataMax * 1.18).toPrecision(3)) : 1)]}
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: unit,
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 11,
                  fill: '#64748B',
                }}
              />
              <Tooltip
                formatter={(value: unknown, _name, props) => {
                  const num = Number(value);
                  const std = (props?.payload as MetricBarDatum | undefined)?.std ?? 0;
                  return [
                    multiRun
                      ? `${num.toFixed(decimals)} ± ${std.toFixed(decimals)} ${unit}`
                      : `${num.toFixed(decimals)} ${unit}`,
                    title,
                  ];
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={68} isAnimationActive={false}>
                {multiRun && <ErrorBar dataKey="std" width={6} strokeWidth={1.5} stroke="#334155" />}
                <LabelList
                  dataKey="value"
                  position="top"
                  formatter={(v: unknown) => Number(v).toFixed(decimals)}
                  style={{ fontSize: 11, fontWeight: 600, fill: '#0F172A' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const ComparisonChart: React.FC<ComparisonChartProps> = ({ record }) => {
  const [convergenceMetric, setConvergenceMetric] = useState<'hv' | 'igd'>('hv');

  const convergenceData = useMemo(() => {
    if (!record) return [];
    const iwoHist = record.iwoStats?.representativeHistory ?? [];
    const nsgHist = record.nsgaStats?.representativeHistory ?? [];
    const maxLen = Math.max(iwoHist.length, nsgHist.length);

    // Lấy mẫu tối đa ~80 điểm nếu số thế hệ lớn để biểu đồ rõ nét
    const stride = Math.max(1, Math.floor(maxLen / 80));
    const points: { generation: number; iwo?: number | null; nsg?: number | null }[] = [];

    for (let i = 0; i < maxLen; i += stride) {
      const iwoPt = iwoHist[i];
      const nsgPt = nsgHist[i];
      points.push({
        generation: iwoPt?.generation ?? nsgPt?.generation ?? i + 1,
        iwo: iwoPt ? (convergenceMetric === 'hv' ? iwoPt.hv : iwoPt.igd) : undefined,
        nsg: nsgPt ? (convergenceMetric === 'hv' ? nsgPt.hv : nsgPt.igd) : undefined,
      });
    }
    // Đảm bảo luôn có điểm thế hệ cuối cùng
    if (maxLen > 0) {
      const lastIdx = maxLen - 1;
      const lastGen = iwoHist[lastIdx]?.generation ?? nsgHist[lastIdx]?.generation;
      if (points.length === 0 || points[points.length - 1].generation !== lastGen) {
        points.push({
          generation: lastGen ?? maxLen,
          iwo: iwoHist[lastIdx]
            ? convergenceMetric === 'hv'
              ? iwoHist[lastIdx].hv
              : iwoHist[lastIdx].igd
            : undefined,
          nsg: nsgHist[lastIdx]
            ? convergenceMetric === 'hv'
              ? nsgHist[lastIdx].hv
              : nsgHist[lastIdx].igd
            : undefined,
        });
      }
    }
    return points;
  }, [record, convergenceMetric]);

  if (!record) {
    return (
      <section className="surface-card p-5">
        <h2 className="text-base font-bold text-slate-900">Biểu đồ so sánh các chỉ số</h2>
        <p className="mt-2 text-sm text-slate-500">
          Năm biểu đồ so sánh (Thời gian, HV, IGD, Số nghiệm Pareto và Hội tụ theo thế hệ) sẽ hiển thị sau khi chạy thuật toán.
        </p>
      </section>
    );
  }

  const iwo = record.iwoStats;
  const nsg = record.nsgaStats;
  const multiRun = record.config.numRuns > 1;

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Thời gian chạy */}
        <SingleMetricBarCard
          title="1. Biểu đồ thời gian chạy"
          subtitle="Thời gian thực thi trung bình (càng nhỏ càng nhanh)"
          unit="giây"
          decimals={3}
          iwoVal={iwo ? iwo.meanRuntimeSec : null}
          iwoStd={iwo?.stdRuntimeSec ?? 0}
          nsgVal={nsg ? nsg.meanRuntimeSec : null}
          nsgStd={nsg?.stdRuntimeSec ?? 0}
          multiRun={multiRun}
        />

        {/* 2. Hypervolume */}
        <SingleMetricBarCard
          title="2. Biểu đồ Hypervolume (HV)"
          subtitle="Độ bao phủ tập Pareto (càng lớn càng tốt)"
          unit="HV"
          decimals={4}
          iwoVal={iwo ? iwo.meanHV : null}
          iwoStd={iwo?.stdHV ?? 0}
          nsgVal={nsg ? nsg.meanHV : null}
          nsgStd={nsg?.stdHV ?? 0}
          multiRun={multiRun}
        />

        {/* 3. IGD */}
        <SingleMetricBarCard
          title="3. Biểu đồ IGD"
          subtitle="Khoảng cách tới Pareto tham chiếu (càng nhỏ càng tốt)"
          unit="IGD"
          decimals={5}
          iwoVal={iwo?.meanIGD ?? null}
          iwoStd={iwo?.stdIGD ?? 0}
          nsgVal={nsg?.meanIGD ?? null}
          nsgStd={nsg?.stdIGD ?? 0}
          multiRun={multiRun}
          emptyNotice="Bài toán tùy chỉnh chưa có tập Pareto tham chiếu nên không tính IGD."
        />

        {/* 4. Số nghiệm Pareto */}
        <SingleMetricBarCard
          title="4. Biểu đồ số nghiệm Pareto"
          subtitle="Số lượng nghiệm không bị trội trong tập kết quả"
          unit="nghiệm"
          decimals={1}
          iwoVal={iwo ? iwo.meanParetoCount : null}
          iwoStd={iwo?.stdParetoCount ?? 0}
          nsgVal={nsg ? nsg.meanParetoCount : null}
          nsgStd={nsg?.stdParetoCount ?? 0}
          multiRun={multiRun}
        />
      </div>

      {/* 5. Biểu đồ hội tụ theo thế hệ */}
      <div className="surface-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">5. Biểu đồ hội tụ theo thế hệ</h3>
            <p className="text-xs text-slate-500">
              Theo dõi biến thiên chất lượng tập nghiệm Pareto qua từng thế hệ
            </p>
          </div>
          {record.hasReferenceFront && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setConvergenceMetric('hv')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  convergenceMetric === 'hv'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo Hypervolume (HV)
              </button>
              <button
                type="button"
                onClick={() => setConvergenceMetric('igd')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  convergenceMetric === 'igd'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo IGD
              </button>
            </div>
          )}
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={convergenceData} margin={{ top: 10, right: 24, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="generation"
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: 'Thế hệ',
                  position: 'insideBottom',
                  offset: -10,
                  fontSize: 12,
                  fill: '#0F172A',
                  fontWeight: 600,
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: convergenceMetric === 'hv' ? 'Hypervolume' : 'IGD',
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 12,
                  fill: '#0F172A',
                  fontWeight: 600,
                }}
              />
              <Tooltip
                formatter={(val: unknown) =>
                  val === null || val === undefined ? 'N/A' : Number(val).toFixed(5)
                }
                labelFormatter={(label) => `Thế hệ ${label}`}
              />
              <Legend verticalAlign="top" height={32} />
              {iwo && (
                <Line
                  type="monotone"
                  dataKey="iwo"
                  name="IWO"
                  stroke={IWO_COLOR}
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {nsg && (
                <Line
                  type="monotone"
                  dataKey="nsg"
                  name="NSGA-II"
                  stroke={NSGA_COLOR}
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
