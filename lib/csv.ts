/** Utilitários de CSV (UTF-8 com BOM, proteção contra CSV injection). */

const FORMULA_PREFIX = /^[=+\-@]/;

/** Escapa célula: aspas quando necessário e prefixo `'` contra CSV injection. */
export function escapeCsvCell(value: unknown): string {
  let v = value == null ? '' : String(value);
  if (FORMULA_PREFIX.test(v) || v.startsWith('\t') || v.startsWith('\r')) {
    v = `'${v}`;
  }
  if (/[;"\n,\r]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

/** Monta CSV com BOM UTF-8 e finais de linha CRLF (Excel). */
export function buildCsv(columns: string[], rows: Array<Record<string, unknown> | unknown[]>): string {
  const header = columns.map(escapeCsvCell).join(',');
  const body = rows.map((row) => {
    if (Array.isArray(row)) {
      return row.map(escapeCsvCell).join(',');
    }
    return columns.map((c) => escapeCsvCell(row[c])).join(',');
  });
  return `\uFEFF${[header, ...body].join('\r\n')}`;
}

export function csvAttachmentHeaders(filename: string): HeadersInit {
  return {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  };
}
