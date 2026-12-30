import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { sql } from '@/lib/db';
import { allBairros, allLanguages, profileById, type Draft } from '@/lib/profiles';
import { CONTACTS, KINDS, MESSAGE_TEMPLATES, STATUS_LABEL, offerLabel } from '@/lib/options';
import { daysSince, fmtDate, maskDoc, videoEmbed } from '@/lib/util';
import { toggleHidden } from '../../actions';
import DecisionForm from './DecisionForm';

export const metadata: Metadata = { title: 'Análise', robots: { index: false } };

const DLABEL: Record<string, string> = { approved: 'Aprovado', changes_requested: 'Ajuste solicitado', rejected: 'Recusado', hidden: 'Ocultado', unhidden: 'Reexibido' };

const ERR: Record<string, string> = {
  mensagem: 'Para pedir ajuste ou recusar, escreva uma mensagem de pelo menos 10 caracteres.',
  estado: 'Este cadastro não está mais aguardando análise (alguém pode ter decidido antes).',
  decisao: 'Escolha uma decisão.',
};

export default async function Analise({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireModerator();
  const p = await profileById(id);
  if (!p) notFound();
  const [langs, bairros] = await Promise.all([allLanguages(), allBairros()]);
  const owner = p.user_id ? (await sql`select email, created_at from users where id = ${p.user_id}`)[0] : null;
  const dups = p.private.doc
    ? await sql`select id, coalesce(draft->>'name', '(sem nome)') as name from profiles where id <> ${p.id} and private->>'doc' = ${p.private.doc}`
    : [];
  const decisions = await sql`select d.decision, d.message, d.created_at, u.email from decisions d left join users u on u.id = d.moderator_id
                              where d.profile_id = ${p.id} order by d.created_at desc`;
  const log = await sql`select action, actor_label, created_at from audit_log where profile_id = ${p.id} order by created_at desc limit 30`;
  const reports = await sql`select id, reason, created_at, resolved_at from reports where profile_id = ${p.id} order by created_at desc limit 10`;

  const d = p.draft;
  const pub = p.published;
  const isUpdate = !!pub;
  const diff = (k: keyof Draft) => isUpdate && JSON.stringify(d[k] ?? null) !== JSON.stringify(pub![k] ?? null);
  const Field = ({ k, label, children }: { k: keyof Draft; label: string; children: React.ReactNode }) => (
    <>
      <span>{label}</span>
      <span>{diff(k) ? <span className="changed" title="Alterado em relação à versão publicada">{children} <span className="xs">· alterado</span></span> : children}</span>
    </>
  );
  const embed = videoEmbed(d.video);
  const status = STATUS_LABEL[p.status];

  return (
    <PanelShell
      user={user}
      current="fila"
      title={<>Análise: {d.name || '(sem nome)'}</>}
      subtitle={
        <>
          <Link href="/painel">‹ Voltar para a fila</Link> · {isUpdate ? 'Alteração de perfil publicado' : 'Novo cadastro'} · {status}
          {p.submitted_at && p.status === 'pending' ? ` · enviado em ${fmtDate(p.submitted_at, true)} (${daysSince(p.submitted_at)} dia(s) na fila)` : ''}
        </>
      }
    >
      {sp.feito && <div className="ok" role="status">Decisão anterior registrada. Este é o próximo da fila.</div>}
      {sp.erro && ERR[sp.erro] && <div className="err" role="alert">{ERR[sp.erro]}</div>}

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="grow stack">
          <section className="card stack" style={{ gap: 10 }}>
            <div className="row between" style={{ alignItems: 'baseline' }}><h2 style={{ fontSize: 18 }}>Identidade</h2><span className="xs muted">Só a Secretaria vê esta parte</span></div>
            <div className="kv">
              <span>Nome completo</span><span>{p.private.legal_name || '—'}</span>
              <span>CPF/CNPJ</span><span>{p.private.doc ? maskDoc(p.private.doc) : '—'}</span>
              <span>E-mail de acesso</span><span>{(owner?.email as string) || '—'} <span className="chip chip-green">confirmado pelo link</span></span>
              <span>Conta criada</span><span>{fmtDate(owner?.created_at as Date, true)}</span>
              <span>Aceite dos termos</span><span>{p.private.terms_at ? fmtDate(p.private.terms_at, true) : '—'}</span>
              <span>Duplicidade</span>
              <span>
                {dups.length ? (
                  <span style={{ color: 'var(--red)', fontWeight: 600 }}>
                    ⚠ Mesmo CPF/CNPJ em: {dups.map((x, i) => <span key={x.id as string}>{i ? ', ' : ''}<Link href={`/painel/analise/${x.id}`}>{x.name as string}</Link></span>)}
                  </span>
                ) : (
                  <span style={{ color: 'var(--ok-ink)', fontWeight: 600 }}>Nenhum outro cadastro com este documento</span>
                )}
              </span>
            </div>
          </section>

          <section className="card stack" style={{ gap: 12 }}>
            <div className="row between" style={{ alignItems: 'baseline' }}>
              <h2 style={{ fontSize: 18 }}>{p.status === 'pending' ? 'O que vai aparecer no site' : 'Versão em edição'}</h2>
              {pub && p.slug && <Link href={`/p/${p.slug}`} target="_blank" className="small">Ver versão no ar</Link>}
            </div>
            {isUpdate && <span className="xs muted">Campos com fundo amarelo mudaram em relação à versão que está no ar.</span>}
            <div className="kv">
              <Field k="kind" label="Tipo">{KINDS[d.kind || 'pessoa']}</Field>
              <Field k="name" label="Nome artístico"><strong>{d.name}</strong></Field>
              <Field k="tagline" label="Frase">{d.tagline || '—'}</Field>
              <Field k="languages" label="Linguagens">{langs.filter((l) => d.languages?.includes(l.id)).map((l) => l.name).join(', ') || '—'}</Field>
              <Field k="neighborhood_id" label="Bairro">{bairros.find((b) => b.id === d.neighborhood_id)?.name || '—'}</Field>
              <Field k="since" label="Atua desde">{d.since || '—'}</Field>
              <Field k="offers" label="Oferece">{d.offers?.map(offerLabel).join(', ') || '—'}</Field>
              <Field k="bio" label="Sobre"><span style={{ whiteSpace: 'pre-line' }}>{d.bio || '—'}</span></Field>
              <Field k="contacts" label="Contatos">
                <span className="stack" style={{ gap: 2 }}>
                  {CONTACTS.filter((c) => d.contacts?.[c.key]?.v).map((c) => (
                    <span key={c.key}>{c.label}: {d.contacts![c.key]!.v} <span className={`chip ${d.contacts![c.key]!.pub ? 'chip-green' : 'chip-gray'}`}>{d.contacts![c.key]!.pub ? 'público' : 'só Secretaria'}</span></span>
                  ))}
                </span>
              </Field>
              <Field k="image_rights" label="Direito de imagem">{d.image_rights ? 'Declarado' : 'Não declarado'}</Field>
            </div>
            <span className="small" style={{ fontWeight: 600 }}>Fotos {diff('photos') || diff('avatar') || diff('cover') ? <span className="changed xs">alteradas</span> : null}</span>
            {d.photos?.length ? (
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                {d.photos.map((ph) => (
                  <a key={ph} href={`/media/${ph}.webp`} target="_blank" className="stack" style={{ gap: 4, textDecoration: 'none' }}>
                    <img src={`/media/${ph}_t.webp`} alt="Foto enviada" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 8, border: '1px solid var(--line)' }} />
                    <span className="xs muted">{ph === d.avatar ? 'Foto de perfil' : ph === d.cover ? 'Capa' : 'Portfólio'}</span>
                  </a>
                ))}
              </div>
            ) : <span className="small muted">Nenhuma foto.</span>}
            {d.video && (
              <span className="small">Vídeo: <a href={d.video} target="_blank" rel="noopener noreferrer">{d.video}</a>{!embed && <span style={{ color: 'var(--red)' }}> (link não reconhecido: não aparecerá no perfil)</span>}</span>
            )}
          </section>

          {(decisions.length > 0 || reports.length > 0) && (
            <section className="card stack" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 18 }}>Decisões e denúncias anteriores</h2>
              {decisions.map((x, i) => (
                <div key={i} className="small" style={{ borderBottom: '1px solid var(--soft)', paddingBottom: 6 }}>
                  <strong>{fmtDate(x.created_at as Date, true)}</strong> · {DLABEL[x.decision as string] || (x.decision as string)} por {(x.email as string) || '—'}
                  {x.message ? <div className="muted" style={{ whiteSpace: 'pre-line' }}>{x.message as string}</div> : null}
                </div>
              ))}
              {reports.map((r) => (
                <div key={r.id as number} className="small" style={{ borderBottom: '1px solid var(--soft)', paddingBottom: 6 }}>
                  <strong>Denúncia {fmtDate(r.created_at as Date)}</strong> {r.resolved_at ? '(resolvida)' : <span className="chip chip-red">aberta</span>}
                  <div className="muted">{r.reason as string}</div>
                </div>
              ))}
            </section>
          )}

          <section className="card stack" style={{ gap: 6 }}>
            <h2 style={{ fontSize: 18 }}>Registro (auditoria)</h2>
            {log.map((l, i) => (
              <div key={i} className="row between small" style={{ borderBottom: '1px solid var(--soft)', paddingBottom: 6 }}>
                <span>{l.action as string} · {l.actor_label as string}</span>
                <span className="muted">{fmtDate(l.created_at as Date, true)}</span>
              </div>
            ))}
          </section>
        </div>

        <aside className="side stack" style={{ flexBasis: 340 }}>
          {p.status === 'pending' ? (
            <section className="card stack" style={{ gap: 14 }}>
              <h2 style={{ fontSize: 18 }}>Conferência</h2>
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                <li>Identidade e documento conferem, sem duplicidade</li>
                <li>Atua em Franca</li>
                <li>Textos sem ofensas, propaganda político-partidária ou comercial alheia</li>
                <li>Fotos do próprio trabalho, sem marcas de terceiros</li>
                <li>Contatos parecem válidos</li>
              </ul>
              <DecisionForm id={p.id} templates={MESSAGE_TEMPLATES} isUpdate={isUpdate} />
            </section>
          ) : (
            <section className="card stack" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 18 }}>Situação: {status}</h2>
              <p className="small muted">Só é possível decidir quando o cadastro está aguardando análise.</p>
              {p.last_message && <div className="info" style={{ whiteSpace: 'pre-line' }}>Última mensagem enviada: {p.last_message}</div>}
            </section>
          )}
          {pub && (
            <section className="card stack" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 18 }}>{p.hidden ? 'Perfil oculto' : 'Perfil no ar'}</h2>
              <p className="small muted">{p.hidden ? 'Não aparece no site. Reexiba quando o problema estiver resolvido.' : 'Use em caso de denúncia procedente ou informação falsa. Nada é apagado.'}</p>
              <form action={toggleHidden} className="stack" style={{ gap: 8 }}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="hide" value={p.hidden ? '0' : '1'} />
                {!p.hidden && <label className="f">Motivo (registro interno)<input className="input" name="reason" maxLength={500} /></label>}
                <button className={`btn btn-sm ${p.hidden ? 'btn-outline' : 'btn-red'}`}>{p.hidden ? 'Reexibir perfil' : 'Ocultar perfil'}</button>
              </form>
            </section>
          )}
        </aside>
      </div>
    </PanelShell>
  );
}
