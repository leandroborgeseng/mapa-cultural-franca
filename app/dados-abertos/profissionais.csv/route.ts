import { openData } from '@/lib/opendata';

export const dynamic = 'force-dynamic';

const esc = (v: string) => (/[;"\n,]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export async function GET() {
  const rows = await openData();
  const cols = ['nome', 'tipo', 'linguagens', 'bairro', 'oferece', 'no_mapa_desde', 'atualizado_em', 'url'] as const;
  const csv = '\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(String(r[c] ?? ''))).join(','))].join('\r\n');
  return new Response(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="mapa-cultural-franca-profissionais.csv"' },
  });
}
