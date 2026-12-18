import type { Metadata } from 'next';
import Link from 'next/link';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { sql } from '@/lib/db';
import { fmtDate } from '@/lib/util';

export const metadata: Metadata = { title: 'Auditoria', robots: { index: false } };

export default async function Auditoria() {
  const user = await requireModerator();
  const rows = await sql`select a.action, a.actor_label, a.created_at, a.profile_id, a.detail, p.pub_name, p.draft->>'name' as dname
                         from audit_log a left join profiles p on p.id = a.profile_id
                         order by a.created_at desc limit 300`;
  return (
    <PanelShell user={user} current="auditoria" title="Registro de auditoria" subtitle="Últimas 300 ações no sistema">
      <div className="tablebox">
        <table className="t">
          <thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">Ação</th><th scope="col">Perfil</th><th scope="col">Detalhe</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.created_at as Date, true)}</td>
                <td>{r.actor_label as string}</td>
                <td>{r.action as string}</td>
                <td>{r.profile_id ? (r.pub_name || r.dname ? <Link href={`/painel/analise/${r.profile_id}`}>{(r.pub_name || r.dname) as string}</Link> : <span className="muted">(excluído)</span>) : '—'}</td>
                <td className="xs muted">{r.detail ? Object.entries(r.detail as Record<string, unknown>).map(([k, v]) => `${k}: ${v}`).join(' · ') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
