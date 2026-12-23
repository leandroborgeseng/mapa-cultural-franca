import { buildCsv, csvAttachmentHeaders } from '@/lib/csv';
import { openData } from '@/lib/opendata';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = await openData();
  const cols = ['nome', 'tipo', 'linguagens', 'bairro', 'oferece', 'no_mapa_desde', 'atualizado_em', 'url'];
  const csv = buildCsv(cols, rows);
  return new Response(csv, {
    headers: csvAttachmentHeaders('mapa-cultural-franca-profissionais.csv'),
  });
}
