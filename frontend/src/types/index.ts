export interface User {
  id: number;
  name: string;
  role: string;
  email: string;
}

export interface Folder {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
}

export interface Dataset {
  id: number;
  user_id: number;
  folder_id: number | null;
  folder_name?: string;
  name: string;
  filename: string;
  file_title: string;
  row_count: number;
  col1: string;
  col2: string;
  // All column headers from the original file (stored as JSON)
  all_headers?: string[];
  all_types?: string[];
  all_samples?: string[][];
  chart_type: ChartType;
  color: ColorKey;
  top10: boolean;
  labels: string[];
  values1: number[];
  values2: number[];
  is_deleted: boolean;
  deleted_at: string | null;
  uploaded_at: string;
  created_at: string;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'polarArea' | 'scatter' | 'bubble';

export type ColorKey = 'red' | 'rose' | 'orange' | 'amber' | 'teal' | 'blue' | 'purple' | 'green';

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ParsedSheet {
  filename: string;
  title: string;
  hasTitle: boolean;
  headers: string[];
  dRows: (string | number)[][];
  types: ColumnType[];
}

export type ColumnType = 'num' | 'pct' | 'txt' | 'date' | 'cat';

export interface ApiError {
  error: string;
}