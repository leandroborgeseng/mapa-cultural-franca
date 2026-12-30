import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import Avatar from '@/components/Avatar';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { allBairros, profileByUser } from '@/lib/profiles';
import { STATUS_LABEL, kindShort } from '@/lib/options';
import { PRAZO, fmtDate, fmtInt } from '@/lib/util';
import { cadastroCtaHref, cadastroCtaLabel } from '@/lib/cadastro-ui';
import { logout } from '../entrar/actions';

export const metadata: Metadata = { title: 'Minha área', robots: { index: false } };

const TONE: Record<string, { box: string; chip: string; title: string; text: string }> = {
  draft: { box: 'var(--canvas)', chip: 'chip-gray', title: 'Seu cadastro ainda não foi enviado', text: 'Complete as etapas e envie para análise da Secretaria de Cultura.' },
  pending: { box: 'var(--brand-soft)', chip: '', title: 'Recebemos seu cadastro', text: `A Secretaria de Cultura vai conferir suas informações em até ${PRAZO} dias úteis. Você recebe a resposta por e-mail e também aqui.` },
  changes_requested: { box: 'var(--warn-bg)', chip: 'chip-amber', title: 'Falta pouco: a Secretaria pediu um ajuste', text: 'Corrija os pontos abaixo e reenvie. Seu cadastro volta para a fila de análise.' },
  rejected: { box: 'var(--danger-bg)', chip: 'chip-red', title: 'Seu cadastro não foi aprovado', text: 'Veja abaixo o motivo informado pela Secretaria. Se houver engano, você pode corrigir e reenviar.' },
  approved: { box: 'var(--ok-bg)', chip: 'chip-green', title: 'Seu perfil está no ar', text: 'Qualquer pessoa já encontra você na busca e no mapa. Se você editar o perfil, a versão atual continua no ar até a nova ser aprovada.' },
};

export default async function MinhaArea({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const p = await profileByUser(user.id);
  const bairros = await allBairros();

  const history = p
    ? ((await sql`
        select created_at, action as text, 'audit' as kind from audit_log where profile_id = ${p.id}
          and action not like 'perfil %pelo titular'
        union all
        select created_at, decision as text, 'decision' as kind from decisions where profile_id = ${p.id}
        order by created_at desc limit 20`) as unknown as { created_at: Date; text: string; kind: string }[])
    : [];
  const decisionLabel: Record<string, string> = {
    approved: 'Aprovado e publicado no Mapa Cultural',
    changes_requested: 'Ajuste solicitado pela Secretaria',
    rejected: 'Cadastro não aprovado',
    hidden: 'Perfil ocultado pela Secretaria',
    unhidden: 'Perfil reexibido pela Secretaria',
  };

  const status = p ? (p.published && p.status === 'draft' ? 'approved' : p.status) : 'draft';
  const tone = TONE[status];
  const hasUnsent = !!p?.published && p.status === 'draft';
  const shown = p?.published || p?.draft;
  const ctaLabel = p ? cadastroCtaLabel(p.status, !!p.published) : 'Continuar cadastro';
  const ctaHref = p ? cadastroCtaHref(p.status) : '/minha-area/cadastro?etapa=1';

  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="container page stack">
        <div className="row between center">
          <div className="stack" style={{ gap: 0 }}>
            <h1>Minha área</h1>
            <span className="muted small">Você entrou como {user.email}</span>
          </div>
          <div className="row-sm" style={{ alignItems: 'flex-end' }}>
            <div className="stack" style={{ gap: 2, alignItems: 'flex-end' }}>
              <Link href="/minha-area/dados" className="btn btn-plain btn-sm">Meus dados e privacidade</Link>
              <span className="xs muted" style={{ maxWidth: 220, textAlign: 'right' }}>
                Baixar, corrigir ou excluir seus dados
              </span>
            </div>
            <form action={logout}><button className="btn btn-plain btn-sm">Sair</button></form>
          </div>
        </div>

        {sp.enviado && <div className="ok" role="status">Enviado! A Secretaria de Cultura vai analisar e você recebe a resposta por e-mail.</div>}

        {!p || (!p.published && p.status === 'draft' && !p.draft.name) ? (
          <section className="card stack" style={{ maxWidth: 720 }}>
            <h2>Comece seu cadastro</h2>
            <p className="muted">
              Em 5 etapas rápidas você conta quem é, o que faz, mostra fotos do seu trabalho e escolhe como quer ser encontrado.
              Depois a Secretaria de Cultura confere e publica seu perfil.
            </p>
            <Link href="/minha-area/cadastro?etapa=1" className="btn" style={{ alignSelf: 'flex-start' }}>Começar cadastro</Link>
          </section>
        ) : (
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="grow stack">
              <section className="card stack" style={{ background: tone.box, gap: 10 }}>
                <span className={`chip ${tone.chip}`} style={{ alignSelf: 'flex-start', fontSize: 13 }}>{STATUS_LABEL[status]}</span>
                <h2 style={{ fontSize: 22 }}>{tone.title}</h2>
                <p style={{ color: 'var(--text)' }}>{tone.text}</p>
                {p.status === 'pending' && (
                  <p className="small" style={{ margin: 0, color: 'var(--ink-2)' }}>
                    Se faltar algo, você recebe um e-mail e o botão Editar cadastro aparece aqui.
                  </p>
                )}
                {hasUnsent && <div className="info">Você tem alterações salvas que ainda não foram enviadas para análise.</div>}
                {p.status === 'pending' && p.published && <div className="info">Suas alterações estão em análise. A versão aprovada continua no ar.</div>}
                {(p.status === 'changes_requested' || p.status === 'rejected') && p.last_message && (
                  <div className="card card-tight stack" style={{ gap: 6, borderColor: 'var(--warn-line)' }}>
                    <span className="xs" style={{ fontWeight: 700, color: 'var(--warn-ink)' }}>Mensagem da Secretaria de Cultura</span>
                    <p style={{ whiteSpace: 'pre-line' }}>{p.last_message}</p>
                  </div>
                )}
                <div className="row-sm">
                  {p.published && p.slug && !p.hidden && <Link href={`/p/${p.slug}`} className="btn">Ver meu perfil público</Link>}
                  {p.status === 'changes_requested' || p.status === 'rejected' ? (
                    <Link href="/minha-area/cadastro?etapa=1" className="btn">Corrigir e reenviar</Link>
                  ) : hasUnsent || p.status === 'draft' ? (
                    <Link href="/minha-area/cadastro?etapa=5" className="btn">Revisar e enviar</Link>
                  ) : null}
                  <Link href={ctaHref} className="btn btn-outline">{ctaLabel}</Link>
                </div>
                {p.hidden && <div className="notice">Seu perfil está escondido e não aparece no site. Você pode reexibir em “Meus dados e privacidade”.</div>}
              </section>

              {p.published && (
                <section className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }} aria-label="Resultados do perfil">
                  <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Visitas ao perfil</span><span className="val">{fmtInt(p.views)}</span></div>
                  <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>Cliques no WhatsApp</span><span className="val">{fmtInt(p.wa_clicks)}</span></div>
                  <div className="tile"><span className="small muted" style={{ fontWeight: 600 }}>No ar desde</span><span className="val" style={{ fontSize: 22 }}>{fmtDate(p.first_published_at)}</span></div>
                </section>
              )}

              {history.length > 0 && (
                <section className="card stack" style={{ gap: 10 }}>
                  <h2 style={{ fontSize: 18 }}>Histórico</h2>
                  {history.map((h, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '150px 14px minmax(0,1fr)', gap: 10 }}>
                      <span className="xs muted" style={{ textAlign: 'right' }}>{fmtDate(h.created_at, true)}</span>
                      <span style={{ width: 12, height: 12, marginTop: 6, borderRadius: '50%', background: h.kind === 'decision' ? (h.text === 'approved' ? 'var(--ok)' : 'var(--warn)') : 'var(--brand)' }} />
                      <span>{h.kind === 'decision' ? decisionLabel[h.text] || h.text : h.text.charAt(0).toUpperCase() + h.text.slice(1)}</span>
                    </div>
                  ))}
                </section>
              )}
            </div>

            {shown && (
              <aside className="side stack" style={{ gap: 10 }}>
                <span className="small muted" style={{ fontWeight: 600 }}>{p.published ? 'Como seu perfil aparece na busca' : 'Prévia do seu cartão na busca'}</span>
                <div className="pcard" style={{ padding: 0, overflow: 'hidden' }}>
                  {shown.cover ? (
                    <img src={`/media/${shown.cover}_t.webp`} alt="" style={{ width: '100%', height: 72, objectFit: 'cover', display: 'block' }} />
                  ) : (
                    <div
                      aria-hidden="true"
                      style={{
                        height: 72,
                        background: 'linear-gradient(90deg, var(--surface-2), var(--brand-soft))',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--muted)',
                      }}
                    >
                      Capa do perfil
                    </div>
                  )}
                  <div className="stack" style={{ gap: 10, padding: 16 }}>
                    <div className="who">
                      <Avatar name={shown.name || '?'} photo={shown.avatar} seed={p.id} />
                      <span className="stack" style={{ gap: 0 }}>
                        <span className="nm">{shown.name || 'Seu nome'}</span>
                        <span className="xs muted">{kindShort(shown.kind)} · {bairros.find((b) => b.id === shown.neighborhood_id)?.name || 'Bairro'}</span>
                      </span>
                    </div>
                    <span className="bio">{shown.tagline || 'Sua frase de apresentação aparece aqui.'}</span>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </main>
    </>
  );
}
