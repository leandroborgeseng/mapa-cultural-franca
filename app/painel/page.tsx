import type { Metadata } from 'next';
import Link from 'next/link';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { sql } from '@/lib/db';
import { STATUS_LABEL } from '@/lib/options';
import { daysSince, fmtDate } from '@/lib/util';

export const metadata: Metadata = { title: 'Painel', robots: { index: false } };

const TABS = [
  { key: 'pendentes', label: 'Aguardando análise', where: `p.status = 'pending'` },
  { key: 'ajuste', label: 'Ajuste solicitado', where: `p.status = 'changes_requested'` },
  { key: 'publicados', label: 'Publicados', where: `p.published is not null and not p.hidden` },
  { key: 'ocultos', label: 'Ocultos', where: `p.published is not null and p.hidden` },
  { key: 'recusados', label: 'Recusados', where: `p.status = 'rejected'` },
  { key: 'rascunhos', label: 'Rascunhos', where: `p.status = 'draft' and p.published is null` },
] as const;

export default async function Painel({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireModerator();
  const tab = TABS.find((t) => t.key === sp.aba) || TABS[0];
  const counts = (await sql.unsafe(`select ${TABS.map((t) => `(select count(*)::int from profiles p where ${t.where}) as "${t.key}"`).join(', ')}`))[0] as Record<string, number>;
  const [k] = await sql`
    select (select count(*)::int from profiles where status = 'pending' and submitted_at < now() - interval '3 days') as atrasados,
           (select count(*)::int from decisions where decision = 'approved' and created_at >= date_trunc('month', now())) as aprovados_mes,
           (select count(*)::int from decisions where decision = 'rejected' and created_at >= date_trunc('month', now())) as recusados_mes,
           (select round(avg(extract(epoch from (created_at - submitted_at)) / 86400)::numeric, 1)
              from decisions where submitted_at is not null and created_at > now() - interval '90 days') as media_dias`;
  const rows = await sql.unsafe(`
    select p.id, p.status, p.draft, p.published is not null as has_pub, p.submitted_at, p.updated_at, p.is_example,
      n.name as bairro,
      coalesce((select string_agg(l.name, ', ' order by l.sort) from languages l
                where l.id in (select jsonb_array_elements_text(coalesce(p.draft->'languages', '[]'::jsonb))::int)), '') as langs,
      (select decision from decisions d where d.profile_id = p.id and d.decision in ('approved','changes_requested','rejected') order by created_at desc limit 1) as last_decision,
      (select count(*)::int from profiles o where o.id <> p.id and o.private->>'doc' = p.private->>'doc' and p.private->>'doc' is not null) as dup
    from profiles p left join neighborhoods n on n.id = (p.draft->>'neighborhood_id')::int
    where ${tab.where}
    order by ${tab.key === 'pendentes' ? 'p.submitted_at asc' : 'p.updated_at desc'}
    limit 200`);

  return (
    <PanelShell user={user} current="fila" title="Fila de análise" subtitle="Cadastros novos e alterações de perfis já publicados">
      {sp.feito && <div className="ok" role="status">Decisão registrada. A pessoa foi avisada por e-mail.</div>}
      <section aria-label="Indicadores" className="grid g-tiles" style={{ gap: 12 }}>
        <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Aguardando análise</span><span className="val">{counts.pendentes}</span><span className="xs muted">{k.atrasados} há mais de 3 dias</span></div>
        <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Esperando ajuste do artista</span><span className="val" style={{ color: 'var(--warn-ink)' }}>{counts.ajuste}</span><span className="xs muted">avisados por e-mail</span></div>
        <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Aprovados neste mês</span><span className="val" style={{ color: 'var(--ok-ink)' }}>{k.aprovados_mes}</span><span className="xs muted">{k.recusados_mes} recusados</span></div>
        <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Tempo médio de análise</span><span className="val">{k.media_dias ?? '—'}{k.media_dias ? ' dia(s)' : ''}</span><span className="xs muted">últimos 90 dias</span></div>
      </section>

      <section className="card card-tight stack">
        <nav className="tabs" aria-label="Situação">
          {TABS.map((t) => (
            <Link key={t.key} href={`/painel?aba=${t.key}`} aria-current={t.key === tab.key ? 'page' : undefined}>{t.label} ({counts[t.key]})</Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="muted" style={{ padding: 12 }}>Nada por aqui.</p>
        ) : (
          <div className="tablebox">
            <table className="t">
              <thead>
                <tr><th scope="col">Nome artístico</th><th scope="col">Tipo</th><th scope="col">Linguagens</th><th scope="col">Bairro</th><th scope="col">Pedido</th><th scope="col">{tab.key === 'pendentes' ? 'Na fila há' : 'Atualizado'}</th><th scope="col">Alertas</th><th scope="col"><span className="sr-only">Ação</span></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const d = r.draft as { name?: string; kind?: string };
                  const kind = r.status !== 'pending' ? STATUS_LABEL[r.status as string] : r.has_pub ? 'Alteração' : r.last_decision === 'changes_requested' ? 'Reenvio após ajuste' : 'Novo cadastro';
                  const chip = kind === 'Alteração' ? 'chip-purple' : kind === 'Reenvio após ajuste' ? 'chip-amber' : '';
                  const dias = daysSince(r.submitted_at as Date);
                  return (
                    <tr key={r.id as string}>
                      <td style={{ fontWeight: 600 }}>{d.name || '(sem nome)'}{r.is_example ? <span className="chip chip-amber" style={{ marginLeft: 6 }}>Exemplo</span> : null}</td>
                      <td>{d.kind === 'grupo' ? 'Grupo' : 'Pessoa'}</td>
                      <td>{r.langs as string}</td>
                      <td>{(r.bairro as string) || '—'}</td>
                      <td><span className={`chip ${chip}`}>{kind}</span></td>
                      <td style={tab.key === 'pendentes' && dias > 3 ? { color: 'var(--red)', fontWeight: 700 } : undefined}>
                        {tab.key === 'pendentes' ? (dias === 0 ? 'hoje' : `${dias} dia(s)`) : fmtDate(r.updated_at as Date)}
                      </td>
                      <td className="xs">{(r.dup as number) > 0 ? <span style={{ color: 'var(--red)' }}>⚠ CPF/CNPJ já cadastrado</span> : '—'}</td>
                      <td><Link href={`/painel/analise/${r.id}`} className="btn btn-outline btn-sm">{tab.key === 'pendentes' ? 'Analisar' : 'Abrir'}</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {tab.key === 'pendentes' && <span className="xs muted">Ordem: mais antigos primeiro. Alterações de perfis já publicados não tiram o perfil do ar.</span>}
      </section>
    </PanelShell>
  );
}
