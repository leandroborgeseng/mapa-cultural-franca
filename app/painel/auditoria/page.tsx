import type { Metadata } from 'next';
import Link from 'next/link';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { auditAteParam, auditDeParam, auditFilterBounds } from '@/lib/audit-query';
import { sql } from '@/lib/db';
import { fmtDate } from '@/lib/util';

export const metadata: Metadata = { title: 'Auditoria', robots: { index: false } };

export default async function Auditoria({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireModerator();
  const sp = await searchParams;
  const { de, ate } = auditFilterBounds({ de: sp.de, ate: sp.ate });
  const deTs = auditDeParam(de);
  const ateTs = auditAteParam(ate);

  const rows = await sql`
    select a.action, a.actor_label, a.created_at, a.profile_id, a.detail, p.pub_name, p.draft->>'name' as dname
    from audit_log a
    left join profiles p on p.id = a.profile_id
    where (${deTs}::timestamptz is null or a.created_at >= ${deTs}::timestamptz)
      and (${ateTs}::timestamptz is null or a.created_at <= ${ateTs}::timestamptz)
    order by a.created_at desc
    limit 300`;

  const exportQs = new URLSearchParams();
  if (de) exportQs.set('de', de);
  if (ate) exportQs.set('ate', ate);
  const exportHref = `/painel/auditoria/exportar${exportQs.toString() ? `?${exportQs}` : ''}`;

  return (
    <PanelShell
      user={user}
      current="auditoria"
      title="Registro de auditoria"
      subtitle="Últimas 300 ações no sistema (com filtro de período)"
    >
      <form method="get" className="card card-tight row-sm center" style={{ gap: 12, flexWrap: 'wrap', marginBottom: 16 }} aria-label="Filtrar por período">
        <label className="f" style={{ margin: 0 }}>
          De
          <input className="input" type="date" name="de" defaultValue={de || ''} />
        </label>
        <label className="f" style={{ margin: 0 }}>
          Até
          <input className="input" type="date" name="ate" defaultValue={ate || ''} />
        </label>
        <button type="submit" className="btn btn-sm">Aplicar filtro</button>
        {(de || ate) && (
          <Link href="/painel/auditoria" className="btn btn-plain btn-sm">Limpar</Link>
        )}
        <a href={exportHref} className="btn btn-outline btn-sm" download>
          Exportar CSV
        </a>
      </form>

      <div className="tablebox">
        <table className="t">
          <thead>
            <tr>
              <th scope="col">Quando</th>
              <th scope="col">Quem</th>
              <th scope="col">Ação</th>
              <th scope="col">Perfil</th>
              <th scope="col">Detalhe</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">Nenhum registro no período.</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.created_at as Date, true)}</td>
                  <td>{r.actor_label as string}</td>
                  <td>{r.action as string}</td>
                  <td>
                    {r.profile_id ? (
                      r.pub_name || r.dname ? (
                        <Link href={`/painel/analise/${r.profile_id}`}>{(r.pub_name || r.dname) as string}</Link>
                      ) : (
                        <span className="muted">(excluído)</span>
                      )
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="xs muted">
                    {r.detail
                      ? Object.entries(r.detail as Record<string, unknown>)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' · ')
                      : ''}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
