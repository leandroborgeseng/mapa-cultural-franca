import { requireModerator } from '@/lib/auth';
import { auditAteParam, auditDeParam, auditFilterBounds } from '@/lib/audit-query';
import { buildCsv, csvAttachmentHeaders } from '@/lib/csv';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  await requireModerator();
  const url = new URL(req.url);
  const { de, ate } = auditFilterBounds({
    de: url.searchParams.get('de'),
    ate: url.searchParams.get('ate'),
  });
  const deTs = auditDeParam(de);
  const ateTs = auditAteParam(ate);

  const rows = await sql`
    select a.created_at, a.actor_label, a.action, a.profile_id,
           coalesce(p.pub_name, p.draft->>'name', '') as perfil,
           a.detail
    from audit_log a
    left join profiles p on p.id = a.profile_id
    where (${deTs}::timestamptz is null or a.created_at >= ${deTs}::timestamptz)
      and (${ateTs}::timestamptz is null or a.created_at <= ${ateTs}::timestamptz)
    order by a.created_at desc
    limit 5000`;

  const mapped = rows.map((r) => ({
    quando: r.created_at ? new Date(r.created_at as string | Date).toISOString() : '',
    quem: String(r.actor_label || ''),
    acao: String(r.action || ''),
    perfil: String(r.perfil || ''),
    profile_id: r.profile_id ? String(r.profile_id) : '',
    detalhe: r.detail
      ? Object.entries(r.detail as Record<string, unknown>)
          .map(([k, v]) => `${k}: ${v}`)
          .join(' · ')
      : '',
  }));

  const cols = ['quando', 'quem', 'acao', 'perfil', 'profile_id', 'detalhe'];
  const csv = buildCsv(cols, mapped);
  return new Response(csv, { headers: csvAttachmentHeaders('auditoria.csv') });
}
