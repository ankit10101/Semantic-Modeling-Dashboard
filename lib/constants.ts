export const DUMMY_USERNAME = 'demo';
export const DUMMY_PASSWORD = 'demo123';

export const FAMILY_COLORS: Record<string, string> = {
  'Ownership & Awareness': '#2563eb',
  'Intent & Propensity': '#0f9f8f',
  'Journey & Information': '#7c3aed',
  'Product & Experience Affinity': '#e58b27',
  'Price & Promotion': '#d9467a',
  'Loyalty & Retention': '#64748b',
  'Barriers & Support': '#8b5cf6',
  'Content Affinity': '#0891b2',
};

export const STAGE_COLORS = ['#2563eb', '#0f9f8f', '#e58b27', '#7c3aed'];

export function scoreLabel(value: number | null | undefined): string {
  if (value == null) return '—';
  const num = Number(value);
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}`;
}

export function downloadCSV(
  rows: Record<string, unknown>[],
  filename: string
): void {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]).filter((key) => key !== 'model_version');
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    keys.map(esc).join(','),
    ...rows.map((row) => keys.map((key) => esc(row[key])).join(',')),
  ].join('\n');
  const url = URL.createObjectURL(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
