import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BrandEntity, BrandMetric } from '../../types/cms';
import { aggregateVentureTelemetry } from '../../utils/ecosystem';

export interface VentureGrowthChartThemeOverride {
  surface: string;
  text: string;
  mutedText: string;
  border: string;
  accent: string;
  isLight: boolean;
  radius?: number;
}

interface VentureGrowthChartProps {
  brands: BrandEntity[];
  metrics: BrandMetric[];
  selectedBrandSlug?: string;
  height?: number;
  themeOverride?: VentureGrowthChartThemeOverride;
}

export const VentureGrowthChart: React.FC<VentureGrowthChartProps> = ({
  brands,
  metrics,
  selectedBrandSlug,
  height = 300,
  themeOverride,
}) => {
  const activeBrands = useMemo(() => {
    if (selectedBrandSlug) {
      return brands.filter((b) => b.slug === selectedBrandSlug);
    }
    return brands.filter((b) => b.status === 'published');
  }, [brands, selectedBrandSlug]);

  const { chartData, summaries } = useMemo(
    () => aggregateVentureTelemetry(activeBrands, metrics),
    [activeBrands, metrics]
  );

  const hasValuesAbove100 = useMemo(
    () => metrics.some((m) => Number(m.value) > 100),
    [metrics]
  );

  const surfaceColor = themeOverride?.surface ?? '#0D0F14';
  const textColor = themeOverride?.text ?? '#F4F5F7';
  const mutedColor = themeOverride?.mutedText ?? '#98A0AE';
  const borderColor = themeOverride?.border ?? 'rgba(255,255,255,0.08)';
  const gridStroke = themeOverride
    ? themeOverride.isLight
      ? 'rgba(15,18,24,0.08)'
      : 'rgba(255,255,255,0.07)'
    : 'rgba(255,255,255,0.06)';
  const tooltipBg = themeOverride
    ? themeOverride.isLight
      ? '#FFFFFF'
      : '#090B0E'
    : '#0A0C10';
  const cardRadius =
    typeof themeOverride?.radius === 'number' ? `${themeOverride.radius}px` : undefined;

  if (chartData.length === 0) {
    return (
      <div
        className="rounded-xl border p-8 text-center"
        style={{
          backgroundColor: surfaceColor,
          borderColor,
          borderRadius: cardRadius,
        }}
      >
        <p className="text-sm" style={{ color: mutedColor }}>
          No live milestone entries have been recorded yet. Add progress metrics in Admin CMS &gt; Brand Management.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div
        className={`grid grid-cols-1 gap-4 ${
          summaries.length === 1 ? 'md:grid-cols-1' : 'md:grid-cols-3'
        }`}
      >
        {summaries.map((item) => {
          const itemAccent =
            themeOverride && summaries.length === 1 ? themeOverride.accent : item.accent;
          return (
            <div
              key={item.brandId}
              className="rounded-xl border p-5 flex flex-col justify-between gap-3"
              style={{
                backgroundColor: surfaceColor,
                borderColor,
                borderRadius: cardRadius,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate" style={{ color: textColor }}>
                  {item.brandName}
                </span>
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: itemAccent }}
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className="text-2xl font-display font-medium tabular-nums"
                  style={{ color: textColor }}
                >
                  {item.latestValue}
                  <span className="text-sm ml-0.5" style={{ color: mutedColor }}>
                    {item.latestUnit}
                  </span>
                </span>
                <span className="text-xs font-mono-tabular" style={{ color: mutedColor }}>
                  {item.delta > 0 ? `+${item.delta}` : item.delta}
                  {item.latestUnit} · {item.latestPeriod}
                </span>
              </div>
              <p className="text-xs" style={{ color: mutedColor }}>
                {item.milestoneCount} documented {item.milestoneCount === 1 ? 'stage' : 'stages'}
              </p>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-xl border p-5"
        style={{
          height,
          backgroundColor: surfaceColor,
          borderColor,
          borderRadius: cardRadius,
        }}
        aria-label="Live venture milestone progress chart"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <defs>
              {activeBrands.map((brand) => {
                const strokeColor =
                  themeOverride && activeBrands.length === 1
                    ? themeOverride.accent
                    : brand.theme.accent;
                return (
                  <linearGradient
                    key={brand.id}
                    id={`grad-${brand.slug}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={strokeColor} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                  </linearGradient>
                );
              })}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="period"
              stroke={mutedColor}
              tick={{ fill: mutedColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke={mutedColor}
              tick={{ fill: mutedColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              domain={hasValuesAbove100 ? [0, 'auto'] : [0, 100]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                border: `1px solid ${borderColor}`,
                borderRadius: '8px',
                fontSize: '12px',
                color: textColor,
              }}
            />
            {activeBrands.map((brand) => {
              const strokeColor =
                themeOverride && activeBrands.length === 1
                  ? themeOverride.accent
                  : brand.theme.accent;
              return (
                <Area
                  key={brand.id}
                  type="monotone"
                  dataKey={brand.slug}
                  name={brand.name}
                  stroke={strokeColor}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill={`url(#grad-${brand.slug})`}
                  isAnimationActive={false}
                />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
