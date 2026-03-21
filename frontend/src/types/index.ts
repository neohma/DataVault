// src/types/index.ts — Shared TypeScript types for DataVault

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface Folder {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
}

export type ChartType =
  | 'bar' | 'line' | 'pie' | 'doughnut'
  | 'radar' | 'polarArea' | 'scatter' | 'bubble';

export type ColorKey =
  | 'red' | 'rose' | 'orange' | 'amber'
  | 'teal' | 'blue' | 'purple' | 'green';

export interface Dataset {
  id: string;
  name: string;
  filename: string;
  fileTitle: string;
  chartType: ChartType;
  color: ColorKey;
  col1: string;
  col2: string;
  rowCount: number;
  labels: string[];
  values1: number[];
  values2: number[];
  top10: boolean;
  folderId: string | null;
  folder?: { id: string; name: string } | null;
  userId: string;
  uploadedAt: string;
  updatedAt: string;
}

export interface TrashItem {
  id: string;
  datasetId: string;
  name: string;
  filename: string;
  rowCount: number;
  userId: string;
  deletedAt: string;
  expiresAt: string;
}

export interface ApiError {
  error: string;
}

// Column type detection result
export type ColumnType = 'num' | 'pct' | 'txt' | 'date' | 'cat';

export interface DetectedColumn {
  header: string;
  type: ColumnType;
  samples: string[];
  index: number;
}

export interface ParsedSheet {
  filename: string;
  fileTitle: string;
  hasTitleRow: boolean;
  headers: string[];
  dataRows: (string | number | null)[][];
  types: ColumnType[];
  detectedColumns: DetectedColumn[];
}

// Chart config constants
export const CHART_TYPES: { type: ChartType; label: string; icon: string }[] = [
  { type: 'bar',       label: 'Bar',       icon: '📊' },
  { type: 'line',      label: 'Line',      icon: '📈' },
  { type: 'pie',       label: 'Pie',       icon: '🥧' },
  { type: 'doughnut',  label: 'Donut',     icon: '⭕' },
  { type: 'radar',     label: 'Radar',     icon: '🕸️' },
  { type: 'polarArea', label: 'Polar',     icon: '🎯' },
  { type: 'scatter',   label: 'Scatter',   icon: '✦' },
  { type: 'bubble',    label: 'Bubble',    icon: '🫧' },
];

export const COLOR_MAP: Record<ColorKey, { fill: string; border: string; light: string; hex: string }> = {
  red:    { fill: 'rgba(220,38,38,.72)',   border: '#DC2626', light: 'rgba(220,38,38,.12)',  hex: '#DC2626' },
  rose:   { fill: 'rgba(248,113,113,.72)', border: '#F87171', light: 'rgba(248,113,113,.12)', hex: '#F87171' },
  orange: { fill: 'rgba(249,115,22,.72)',  border: '#F97316', light: 'rgba(249,115,22,.12)', hex: '#F97316' },
  amber:  { fill: 'rgba(217,119,6,.72)',   border: '#D97706', light: 'rgba(217,119,6,.12)',  hex: '#D97706' },
  teal:   { fill: 'rgba(20,184,166,.72)',  border: '#14B8A6', light: 'rgba(20,184,166,.12)', hex: '#14B8A6' },
  blue:   { fill: 'rgba(59,130,246,.72)',  border: '#3B82F6', light: 'rgba(59,130,246,.12)', hex: '#3B82F6' },
  purple: { fill: 'rgba(139,92,246,.72)',  border: '#8B5CF6', light: 'rgba(139,92,246,.12)', hex: '#8B5CF6' },
  green:  { fill: 'rgba(34,197,94,.72)',   border: '#22C55E', light: 'rgba(34,197,94,.12)',  hex: '#22C55E' },
};
