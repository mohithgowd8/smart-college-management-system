function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  headers: Array<{ key: keyof T | string; label: string; format?: (row: T) => unknown }>,
  rows: T[],
): void {
  const headerLine = headers.map((h) => escapeCell(h.label)).join(',');
  const bodyLines = rows.map((row) =>
    headers
      .map((h) => escapeCell(h.format ? h.format(row) : row[h.key as keyof T]))
      .join(','),
  );
  const csv = [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
