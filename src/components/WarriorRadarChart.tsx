import React from 'react';
import { StatLabelsConfig, WarriorRadarStats } from '../types/models';

interface WarriorRadarChartProps {
  stats: WarriorRadarStats;
  labels: StatLabelsConfig;
  lang: 'ar' | 'en';
}

export const WarriorRadarChart: React.FC<WarriorRadarChartProps> = ({ stats, labels, lang }) => {
  const cx = 180;
  const cy = 150;
  const maxR = 74;

  // Top: Knowledge, Right: Speed, Bottom: Wisdom, Left: Consistency
  const axes: Array<{
    key: string;
    val: number;
    label: string;
    dx: number;
    dy: number;
    tx: number;
    ty: number;
    anchor: 'middle' | 'start' | 'end';
  }> = [
    {
      key: 'knowledge',
      val: stats.knowledge,
      label: lang === 'ar' ? labels.knowledgeAr : labels.knowledgeEn,
      dx: 0,
      dy: -1,
      tx: cx,
      ty: 28,
      anchor: 'middle',
    },
    {
      key: 'speed',
      val: stats.speed,
      label: lang === 'ar' ? labels.speedAr : labels.speedEn,
      dx: 1,
      dy: 0,
      tx: 266,
      ty: cy + 4,
      anchor: 'start',
    },
    {
      key: 'wisdom',
      val: stats.wisdom,
      label: lang === 'ar' ? labels.wisdomAr : labels.wisdomEn,
      dx: 0,
      dy: 1,
      tx: cx,
      ty: 274,
      anchor: 'middle',
    },
    {
      key: 'consistency',
      val: stats.consistency,
      label: lang === 'ar' ? labels.consistencyAr : labels.consistencyEn,
      dx: -1,
      dy: 0,
      tx: 94,
      ty: cy + 4,
      anchor: 'end',
    },
  ];

  const rings = [0.25, 0.5, 0.75, 1];

  const polygonPoints = axes
    .map((a) => {
      const r = (Math.max(12, Math.min(100, a.val)) / 100) * maxR;
      return `${cx + a.dx * r},${cy + a.dy * r}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center w-full">
      <svg viewBox="0 0 360 300" className="w-full max-w-[330px] h-auto">
        <defs>
          <radialGradient id="radarGoldGrad" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#FAE084" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#5C162E" stopOpacity="0.52" />
          </radialGradient>
        </defs>

        {/* Concentric Diamond Rings */}
        {rings.map((ratio) => {
          const r = maxR * ratio;
          const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
          return (
            <polygon
              key={ratio}
              points={pts}
              fill="none"
              stroke="rgba(212, 175, 55, 0.35)"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Cross Axes */}
        <line
          x1={cx}
          y1={cy - maxR}
          x2={cx}
          y2={cy + maxR}
          stroke="rgba(212, 175, 55, 0.35)"
          strokeWidth="1.2"
        />
        <line
          x1={cx - maxR}
          y1={cy}
          x2={cx + maxR}
          y2={cy}
          stroke="rgba(212, 175, 55, 0.35)"
          strokeWidth="1.2"
        />

        {/* Filled Stat Diamond */}
        <polygon
          points={polygonPoints}
          fill="url(#radarGoldGrad)"
          stroke="#D4AF37"
          strokeWidth="2.5"
        />

        {/* Vertex Brass Knobs */}
        {axes.map((a) => {
          const r = (Math.max(12, Math.min(100, a.val)) / 100) * maxR;
          const px = cx + a.dx * r;
          const py = cy + a.dy * r;
          return (
            <g key={a.key}>
              <circle
                cx={px}
                cy={py}
                r="5.5"
                fill="#FAE084"
                stroke="#5C162E"
                strokeWidth="2"
              />
              <text
                x={a.tx}
                y={a.ty}
                textAnchor={a.anchor}
                className="fill-[#5C162E] dark:fill-[#FAE084] text-[12px] font-black"
              >
                {a.label} ({a.val})
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
