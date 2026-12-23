/** Normaliza filtros de período da auditoria (YYYY-MM-DD). */

export type AuditDateFilter = { de?: string | null; ate?: string | null };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseAuditDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (!DATE_RE.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return v;
}

export function auditFilterBounds(filter: AuditDateFilter): { de: string | null; ate: string | null } {
  return {
    de: parseAuditDate(filter.de ?? null),
    ate: parseAuditDate(filter.ate ?? null),
  };
}

/** Início do dia (America/Sao_Paulo ≈ UTC−3; usamos meia-noite local via timestamp sem tz no SQL). */
export function auditDeParam(de: string | null): string | null {
  return de ? `${de}T00:00:00` : null;
}

/** Fim do dia inclusivo. */
export function auditAteParam(ate: string | null): string | null {
  return ate ? `${ate}T23:59:59.999` : null;
}
