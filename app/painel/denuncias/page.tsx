import type { Metadata } from 'next';
import Link from 'next/link';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { sql } from '@/lib/db';
import { fmtDate } from '@/lib/util';
import { resolveReport } from '../actions';

export const metadata: Metadata = { title: 'Denúncias', robots: { index: false } };

export default async function Denuncias() {
  const user = await requireModerator();
  const rows = await sql`select r.id, r.reason, r.contact, r.created_at, r.resolved_at, p.id as pid, p.pub_name, p.slug, p.hidden
                         from reports r join profiles p on p.id = r.profile_id
                         order by r.resolved_at is not null, r.created_at desc limit 200`;
  return (
    <PanelShell user={user} current="denuncias" title="Denúncias" subtitle="Avisos de dado incorreto ou abuso enviados pelos visitantes">
      {rows.length === 0 ? <div className="card muted">Nenhuma denúncia.</div> : (
        <div className="tablebox">
          <table className="t">
            <thead><tr><th scope="col">Perfil</th><th scope="col">Relato</th><th scope="col">Contato</th><th scope="col">Recebida</th><th scope="col">Situação</th><th scope="col"><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id as number}>
                  <td><Link href={`/painel/analise/${r.pid}`}>{r.pub_name as string}</Link>{r.hidden ? <span className="chip chip-gray" style={{ marginLeft: 6 }}>oculto</span> : null}</td>
                  <td style={{ maxWidth: 380, whiteSpace: 'pre-line' }}>{r.reason as string}</td>
                  <td>{(r.contact as string) || '—'}</td>
                  <td>{fmtDate(r.created_at as Date, true)}</td>
                  <td>{r.resolved_at ? <span className="chip chip-green">Resolvida</span> : <span className="chip chip-red">Aberta</span>}</td>
                  <td>{!r.resolved_at && (
                    <form action={resolveReport}><input type="hidden" name="id" value={r.id as number} /><button className="btn btn-plain btn-sm">Marcar resolvida</button></form>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PanelShell>
  );
}
