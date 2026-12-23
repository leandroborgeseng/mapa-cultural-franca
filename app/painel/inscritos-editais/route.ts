import { requireModerator } from '@/lib/auth';
import { buildCsv, csvAttachmentHeaders } from '@/lib/csv';
import { newsletterSubscribers } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';

export async function GET() {
  await requireModerator();
  const rows = await newsletterSubscribers();
  const cols = ['email', 'nome_artistico', 'nome_completo', 'status', 'enviado_em', 'atualizado_em'];
  const csv = buildCsv(cols, rows);
  return new Response(csv, { headers: csvAttachmentHeaders('inscritos-editais.csv') });
}
