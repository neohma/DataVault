import * as XLSX from 'xlsx';
import type { ParsedSheet, ColumnType } from '../types';

function detectType(vals: (string | number)[]): ColumnType {
  const ne = vals.filter(v => v !== null && v !== undefined && v !== '');
  if (!ne.length) return 'txt';
  const nums = ne.filter(v => !isNaN(parseFloat(String(v).replace(/[₱,$, ]/g, '')))).length;
  if (nums / ne.length >= 0.8) {
    const ns = ne.map(v => parseFloat(String(v).replace(/[₱,$, ]/g, '')));
    if (ns.every(n => n >= 0 && n <= 100) && ns.some(n => n % 1 !== 0) && Math.max(...ns) <= 100) return 'pct';
    return 'num';
  }
  if (ne.filter(v => /^\d{4}-\d{2}-\d{2}/.test(String(v))).length / ne.length >= 0.7) return 'date';
  if (new Set(ne.map(v => String(v).toLowerCase())).size <= 8 && ne.length >= 3) return 'cat';
  return 'txt';
}

function isTitleRow(row: (string | number)[], colCount: number): boolean {
  const ne = row.filter(v => v !== null && v !== undefined && v !== '');
  if (ne.length === 1) return true;
  if (ne.length <= 2 && colCount > 3) return true;
  const f = String(row[0] || '');
  if (/\d{4}/.test(f) && f.length > 8) return true;
  return false;
}

export function parseFile(file: File): Promise<ParsedSheet> {
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
      reject(new Error('Use .xlsx, .xls, or .csv'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const wb = XLSX.read(data, { type: ext === 'csv' ? 'binary' : 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as (string | number)[][];
        if (!json || json.length < 2) { reject(new Error('File seems empty.')); return; }

        let hIdx = 0, title = '', hasTitle = false;
        if (json.length >= 2 && isTitleRow(json[0], json[1]?.length || 7)) {
          hasTitle = true;
          title = String(json[0].find(v => v !== '' && v !== null) || '');
          hIdx = 1;
        }

        const headers = json[hIdx].map((h, i) => String(h) || `Col${i + 1}`);
        const dRows = json.slice(hIdx + 1).filter(r => r.some(v => v !== '' && v !== null && v !== undefined));
        const types = headers.map((_, ci) => detectType(dRows.map(r => r[ci])));

        resolve({ filename: file.name, title, hasTitle, headers, dRows, types });
      } catch {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    if (ext === 'csv') reader.readAsBinaryString(file);
    else reader.readAsArrayBuffer(file);
  });
}

export function getTypeBadge(t: ColumnType): { label: string; cls: string } {
  const map: Record<ColumnType, { label: string; cls: string }> = {
    num:  { label: 'Numeric',  cls: 'bg-blue-100 text-blue-700'   },
    pct:  { label: 'Percent',  cls: 'bg-purple-100 text-purple-700'},
    txt:  { label: 'Text',     cls: 'bg-gray-100 text-gray-600'   },
    date: { label: 'Date',     cls: 'bg-green-100 text-green-700' },
    cat:  { label: 'Category', cls: 'bg-amber-100 text-amber-700' },
  };
  return map[t] || map.txt;
}
