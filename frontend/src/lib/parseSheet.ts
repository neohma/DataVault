// src/lib/parseSheet.ts — Parse Excel/CSV files in the browser
import * as XLSX from 'xlsx';
import { ColumnType, DetectedColumn, ParsedSheet } from '@/types';

const NAME_KEYWORDS = ['name','agent','investor','branch','employee','client','person','member','owner'];

export function detectColumnType(values: (string | number | null)[]): ColumnType {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && v !== '');
  if (!nonEmpty.length) return 'txt';

  const numCount = nonEmpty.filter((v) => {
    const n = parseFloat(String(v).replace(/[₱,$, ,]/g, ''));
    return !isNaN(n);
  }).length;

  if (numCount / nonEmpty.length >= 0.8) {
    const nums = nonEmpty.map((v) => parseFloat(String(v).replace(/[₱,$, ,]/g, '')));
    const allPct = nums.every((n) => n >= 0 && n <= 100) && nums.some((n) => n % 1 !== 0) && Math.max(...nums) <= 100;
    return allPct ? 'pct' : 'num';
  }

  const dateCount = nonEmpty.filter((v) => /^\d{4}-\d{2}-\d{2}/.test(String(v))).length;
  if (dateCount / nonEmpty.length >= 0.7) return 'date';

  const unique = new Set(nonEmpty.map((v) => String(v).toLowerCase())).size;
  if (unique <= 8 && nonEmpty.length >= 3) return 'cat';

  return 'txt';
}

function isTitleRow(row: (string | number | null)[], numCols: number): boolean {
  const nonEmpty = row.filter((v) => v !== null && v !== undefined && v !== '');
  if (nonEmpty.length === 1) return true;
  if (nonEmpty.length <= 2 && numCols > 3) return true;
  const first = String(row[0] ?? '');
  if (/\d{4}/.test(first) && first.length > 8) return true;
  return false;
}

export function parseExcelBuffer(buffer: ArrayBuffer, filename: string): ParsedSheet {
  const ext = filename.split('.').pop()?.toLowerCase();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as (string | number | null)[][];

  if (!raw || raw.length < 2) throw new Error('File seems empty or has only one row');

  let headerIdx = 0;
  let fileTitle = '';
  let hasTitleRow = false;

  if (isTitleRow(raw[0], raw[1]?.length ?? 7)) {
    hasTitleRow = true;
    fileTitle = String(raw[0].find((v) => v !== '' && v !== null) ?? '');
    headerIdx = 1;
  }

  const headers = raw[headerIdx].map((h, i) => String(h || `Col${i + 1}`));
  const dataRows = raw.slice(headerIdx + 1).filter((r) =>
    r.some((v) => v !== '' && v !== null && v !== undefined)
  );

  const types: ColumnType[] = headers.map((_, ci) =>
    detectColumnType(dataRows.map((r) => r[ci] ?? null))
  );

  const detectedColumns: DetectedColumn[] = headers.map((header, i) => ({
    header,
    type: types[i],
    samples: dataRows.slice(0, 3).map((r) => String(r[i] ?? '')).filter(Boolean),
    index: i,
  }));

  // Auto-select best label column (prefer name columns)
  return { filename, fileTitle, hasTitleRow, headers, dataRows, types, detectedColumns };
}

export function getBestLabelIndex(headers: string[], types: ColumnType[]): number {
  // 1. Prefer name-like columns
  const nameIdx = headers.findIndex((h) =>
    NAME_KEYWORDS.some((k) => h.toLowerCase().includes(k))
  );
  if (nameIdx >= 0) return nameIdx;
  // 2. First text/date/category column
  const idx = types.findIndex((t) => t === 'txt' || t === 'date' || t === 'cat');
  return idx >= 0 ? idx : 0;
}

export function getBestValueIndex(types: ColumnType[], exclude = -1): number {
  const idx = types.findIndex((t, i) => (t === 'num' || t === 'pct') && i !== exclude);
  return idx >= 0 ? idx : -1;
}

export function parseNumeric(val: string | number | null): number {
  if (val === null || val === undefined || val === '') return NaN;
  return parseFloat(String(val).replace(/[₱,$, ,]/g, ''));
}

export function extractData(
  dataRows: (string | number | null)[][],
  labelIdx: number,
  val1Idx: number,
  val2Idx: number
): { labels: string[]; values1: number[]; values2: number[] } {
  const labels: string[] = [];
  const values1: number[] = [];
  const values2: number[] = [];

  for (const row of dataRows) {
    const lv = row[labelIdx];
    if (lv === '' || lv === null || lv === undefined) continue;
    const n1 = parseNumeric(row[val1Idx] ?? null);
    if (isNaN(n1)) continue;
    labels.push(String(lv));
    values1.push(n1);
    if (val2Idx >= 0) {
      const n2 = parseNumeric(row[val2Idx] ?? null);
      values2.push(isNaN(n2) ? 0 : n2);
    }
  }

  return { labels, values1, values2 };
}
