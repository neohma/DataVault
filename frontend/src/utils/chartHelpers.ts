import type { ChartOptions } from 'chart.js';
import type { ColorKey, ChartType } from '../types';

export const CMAP: Record<ColorKey, { f: string; b: string; l: string }> = {
  red:    { f: 'rgba(220,38,38,.72)',   b: '#DC2626', l: 'rgba(220,38,38,.12)'   },
  rose:   { f: 'rgba(248,113,113,.72)', b: '#F87171', l: 'rgba(248,113,113,.12)' },
  orange: { f: 'rgba(249,115,22,.72)',  b: '#F97316', l: 'rgba(249,115,22,.12)'  },
  amber:  { f: 'rgba(217,119,6,.72)',   b: '#D97706', l: 'rgba(217,119,6,.12)'   },
  teal:   { f: 'rgba(20,184,166,.72)',  b: '#14B8A6', l: 'rgba(20,184,166,.12)'  },
  blue:   { f: 'rgba(59,130,246,.72)',  b: '#3B82F6', l: 'rgba(59,130,246,.12)'  },
  purple: { f: 'rgba(139,92,246,.72)',  b: '#8B5CF6', l: 'rgba(139,92,246,.12)'  },
  green:  { f: 'rgba(34,197,94,.72)',   b: '#22C55E', l: 'rgba(34,197,94,.12)'   },
};

export const CDOT: Record<ColorKey, string> = {
  red: '#DC2626', rose: '#F87171', orange: '#F97316', amber: '#D97706',
  teal: '#14B8A6', blue: '#3B82F6', purple: '#8B5CF6', green: '#22C55E',
};

export const SEG_COLORS = [
  '#3B82F6','#22C55E','#F59E0B','#8B5CF6','#EC4899',
  '#14B8A6','#F97316','#06B6D4','#84CC16','#EF4444','#A855F7','#10B981',
];

export const CHART_TYPES: { t: ChartType; n: string; i: string }[] = [
  { t: 'bar',       n: 'Bar',    i: '📊' },
  { t: 'line',      n: 'Line',   i: '📈' },
  { t: 'pie',       n: 'Pie',    i: '🥧' },
  { t: 'doughnut',  n: 'Donut',  i: '⭕' },
  { t: 'radar',     n: 'Radar',  i: '🕸️' },
  { t: 'polarArea', n: 'Polar',  i: '🎯' },
  { t: 'scatter',   n: 'Scatter',i: '✦'  },
  { t: 'bubble',    n: 'Bubble', i: '🫧' },
];

export const COLOR_OPTIONS: ColorKey[] = [
  'red','rose','orange','amber','teal','blue','purple','green'
];

export const COLOR_HEX: Record<ColorKey, string> = {
  red: '#DC2626', rose: '#F87171', orange: '#F97316', amber: '#D97706',
  teal: '#14B8A6', blue: '#3B82F6', purple: '#8B5CF6', green: '#22C55E',
};

export function getTop10(
  labels: string[], v1: number[], v2: number[]
): { labels: string[]; v1: number[]; v2: number[] } {
  const arr = labels.map((l, i) => ({ l, v: v1[i], v2: v2[i] ?? 0 }));
  arr.sort((a, b) => b.v - a.v);
  const top = arr.slice(0, 10);
  return { labels: top.map(x => x.l), v1: top.map(x => x.v), v2: top.map(x => x.v2) };
}

export function buildBaseOptions(dark: boolean, showLegend = false): ChartOptions<'bar'> {
  const tc = dark ? '#9CA3AF' : '#4B5563';
  const gc = dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)';
  const lc = dark ? '#D1D5DB' : '#374151';
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 350 },
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        labels: { color: lc, font: { size: 10, family: 'Inter' }, boxWidth: 10, padding: 8 },
      },
      tooltip: {
        backgroundColor: '#1F2937', borderColor: '#374151',
        titleColor: '#F9FAFB', bodyColor: '#E5E7EB',
        padding: 10, cornerRadius: 6, borderWidth: 1,
      },
    },
    scales: {
      x: { grid: { color: gc }, ticks: { color: tc, font: { size: 10, family: 'Inter' }, maxRotation: 40, autoSkip: true, maxTicksLimit: 12 } },
      y: { grid: { color: gc }, ticks: { color: tc, font: { size: 10, family: 'Inter' } } },
    },
  } as ChartOptions<'bar'>;
}
