import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { ExperimentRecord } from '../types/optimization';
import { exportChartContainerToPNG } from '../utils/ExportChartImage';

interface ParetoChartProps {
  record: ExperimentRecord | null;
}

interface ScatterPoint {
  x: number;
  y: number;
  algo: string;
  allObjectives: number[];
}

export const ParetoChart: React.FC<ParetoChartProps> = ({ record }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [showIWO, setShowIWO] = useState(true);
  const [showNSGA, setShowNSGA] = useState(true);
  const [showRef, setShowRef] = useState(true);
  const [xAxisIdx, setXAxisIdx] = useState(0);
  const [yAxisIdx, setYAxisIdx] = useState(1);
  const [zoomFactor, setZoomFactor] = useState(1); // 1 = mặc định, >1 = phóng to vào tâm

  const objNames = record?.objectiveNames ?? ['f₁(x)', 'f₂(x)'];
  const safeX = xAxisIdx < objNames.length ? xAxisIdx : 0;
  const safeY = yAxisIdx < objNames.length && yAxisIdx !== safeX ? yAxisIdx : objNames.length > 1 ? (safeX === 0 ? 1 : 0) : 0;

  const { iwoData, nsgaData, refData, xDomain, yDomain } = useMemo(() => {
    if (!record) {
      return {
        iwoData: [] as ScatterPoint[],
        nsgaData: [] as ScatterPoint[],
        refData: [] as ScatterPoint[],
        xDomain: [0, 1] as [number, number],
        yDomain: [0, 1] as [number, number],
      };
    }

    const iwoPts: ScatterPoint[] =
      record.iwoStats?.representativeFront.map((ind) => ({
        x: ind.f[safeX] ?? 0,
        y: ind.f[safeY] ?? 0,
        algo: 'IWO',
        allObjectives: ind.f,
      })) ?? [];

    const nsgPts: ScatterPoint[] =
      record.nsgaStats?.representativeFront.map((ind) => ({
        x: ind.f[safeX] ?? 0,
        y: ind.f[safeY] ?? 0,
        algo: 'NSGA-II',
        allObjectives: ind.f,
      })) ?? [];

    const refPts: ScatterPoint[] = record.referenceParetoSample.map((pt) => ({
      x: pt[safeX] ?? 0,
      y: pt[safeY] ?? 0,
      algo: 'Pareto lý thuyết',
      allObjectives: pt,
    }));

    const visiblePts = [
      ...(showIWO ? iwoPts : []),
      ...(showNSGA ? nsgPts : []),
      ...(showRef ? refPts : []),
    ];

    if (visiblePts.length === 0) {
      return {
        iwoData: iwoPts,
        nsgaData: nsgPts,
        refData: refPts,
        xDomain: [0, 1] as [number, number],
        yDomain: [0, 1] as [number, number],
      };
    }

    const xs = visiblePts.map((p) => p.x);
    const ys = visiblePts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const halfW = (Math.max(1e-4, maxX - minX) * 1.12) / (2 * zoomFactor);
    const halfH = (Math.max(1e-4, maxY - minY) * 1.12) / (2 * zoomFactor);

    return {
      iwoData: iwoPts,
      nsgaData: nsgPts,
      refData: refPts,
      xDomain: [Number((cx - halfW).toFixed(4)), Number((cx + halfW).toFixed(4))] as [number, number],
      yDomain: [Number((cy - halfH).toFixed(4)), Number((cy + halfH).toFixed(4))] as [number, number],
    };
  }, [record, safeX, safeY, showIWO, showNSGA, showRef, zoomFactor]);

  return (
    <section className="surface-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Biểu đồ Pareto Front</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            IWO (hình tròn xanh dương) · NSGA-II (tam giác cam) · Rê chuột lên từng điểm để xem tọa độ mục tiêu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chọn trục khi có > 2 hàm mục tiêu */}
          {objNames.length > 2 && (
            <div className="flex items-center gap-2 text-xs">
              <label className="text-slate-600" htmlFor="pareto-x-axis">
                Trục X:
              </label>
              <select
                id="pareto-x-axis"
                value={safeX}
                onChange={(e) => setXAxisIdx(Number(e.target.value))}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
              >
                {objNames.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n}
                  </option>
                ))}
              </select>
              <label className="text-slate-600" htmlFor="pareto-y-axis">
                Trục Y:
              </label>
              <select
                id="pareto-y-axis"
                value={safeY}
                onChange={(e) => setYAxisIdx(Number(e.target.value))}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
              >
                {objNames.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Phóng to / Thu nhỏ */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setZoomFactor((z) => Math.min(8, Number((z * 1.35).toFixed(2))))}
              className="rounded-md p-1.5 text-slate-700 hover:bg-white"
              title="Phóng to biểu đồ"
              aria-label="Phóng to biểu đồ Pareto"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomFactor((z) => Math.max(0.4, Number((z / 1.35).toFixed(2))))}
              className="rounded-md p-1.5 text-slate-700 hover:bg-white"
              title="Thu nhỏ biểu đồ"
              aria-label="Thu nhỏ biểu đồ Pareto"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomFactor(1)}
              className="rounded-md p-1.5 text-slate-700 hover:bg-white"
              title="Đặt lại tỉ lệ"
              aria-label="Đặt lại tỉ lệ phóng biểu đồ"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {record && (
            <button
              type="button"
              onClick={() =>
                exportChartContainerToPNG(
                  chartContainerRef.current,
                  `pareto-front-${record.problemId.toLowerCase()}`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Xuất PNG</span>
            </button>
          )}
        </div>
      </div>

      {/* Bật / Tắt từng thuật toán */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium">
        <label className="inline-flex cursor-pointer items-center gap-2 text-blue-700">
          <input
            type="checkbox"
            checked={showIWO}
            onChange={(e) => setShowIWO(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          <span>IWO (● Xanh dương)</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 text-orange-700">
          <input
            type="checkbox"
            checked={showNSGA}
            onChange={(e) => setShowNSGA(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-orange-600"
          />
          <span>NSGA-II (▲ Cam)</span>
        </label>
        {record?.hasReferenceFront && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
            <input
              type="checkbox"
              checked={showRef}
              onChange={(e) => setShowRef(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-600"
            />
            <span>Pareto tham chiếu</span>
          </label>
        )}
      </div>

      {!record ? (
        <div className="flex h-80 items-center justify-center text-sm text-slate-500">
          Biểu đồ sẽ hiển thị toàn bộ nghiệm Pareto ngay sau khi chạy thuật toán.
        </div>
      ) : (
        <div ref={chartContainerRef} className="mt-3 h-[370px] w-full" data-testid="pareto-chart">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 30, left: 26 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="x"
                name={objNames[safeX]}
                domain={xDomain}
                allowDataOverflow
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: objNames[safeX],
                  position: 'insideBottom',
                  offset: -16,
                  fontSize: 12,
                  fill: '#0F172A',
                  fontWeight: 600,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={objNames[safeY]}
                domain={yDomain}
                allowDataOverflow
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: objNames[safeY],
                  angle: -90,
                  position: 'insideLeft',
                  offset: -12,
                  fontSize: 12,
                  fill: '#0F172A',
                  fontWeight: 600,
                }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const pt = payload[0].payload as ScatterPoint;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                      <div className="font-bold text-slate-900">{pt.algo}</div>
                      <div className="mt-1 space-y-0.5 font-mono tabular-nums text-slate-700">
                        {pt.allObjectives.map((val, idx) => (
                          <div key={idx}>
                            {objNames[idx] ?? `f${idx + 1}`}: {val.toFixed(5)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }}
              />
              <Legend verticalAlign="top" height={32} />
              {showRef && refData.length > 0 && (
                <Scatter
                  name="Pareto lý thuyết"
                  data={refData}
                  fill="#94A3B8"
                  fillOpacity={0.55}
                  shape="cross"
                  isAnimationActive={false}
                />
              )}
              {showIWO && iwoData.length > 0 && (
                <Scatter
                  name="IWO"
                  data={iwoData}
                  fill="#2563EB"
                  shape="circle"
                  isAnimationActive={false}
                />
              )}
              {showNSGA && nsgaData.length > 0 && (
                <Scatter
                  name="NSGA-II"
                  data={nsgaData}
                  fill="#EA580C"
                  shape="triangle"
                  isAnimationActive={false}
                />
              )}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};
