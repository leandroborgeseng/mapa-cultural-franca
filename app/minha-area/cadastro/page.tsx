import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { requireUser } from '@/lib/auth';
import { allBairros, allLanguages, ensureProfile, missingForSubmit } from '@/lib/profiles';
import { CONTACTS, KINDS, OFFERS, offerLabel } from '@/lib/options';
import { MAX_PHOTOS } from '@/lib/uploads';
import { PRAZO, maskDoc } from '@/lib/util';
import { formatDraftSavedAt, isPendingReadOnly, pendingReadonlyRedirect } from '@/lib/cadastro-ui';
import { saveStep, submitForReview } from '../actions';
import PhotoManager from './PhotoManager';
import DocField from './DocField';
import LanguagePicker from './LanguagePicker';
import BioField from './BioField';
import UnsavedGuard from './UnsavedGuard';

export const metadata: Metadata = { title: 'Meu cadastro', robots: { index: false } };

const STEPS = ['Quem é você', 'O que você faz', 'Seu trabalho', 'Contatos', 'Revisar e enviar'];
const ERRORS: Record<string, string> = {
  doc: 'O CPF ou CNPJ não é válido. Confira os números.',
  neighborhood: 'O bairro selecionado não é válido. Escolha um bairro da lista.',
  langs: 'Escolha no máximo 3 linguagens.',
  terms: 'Para enviar, é preciso aceitar os termos de uso e a política de privacidade.',
  faltando: 'Ainda falta preencher alguns itens. Veja a lista abaixo.',
  c_whatsapp: 'O WhatsApp precisa ter DDD e número (10 ou 11 dígitos).',
  c_phone: 'O telefone precisa ter DDD e número.',
  c_instagram: 'O Instagram não parece válido. Use só o nome do perfil, como @seuperfil.',
  c_email: 'O e-mail de contato não parece válido.',
  c_site: 'O endereço do site não parece válido.',
};

export default async function Cadastro({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const p = await ensureProfile(user.id);
  const d = p.draft;
  const priv = p.private;
  const step = Math.min(5, Math.max(1, Number(sp.etapa) || 1));
  const viewOnly = sp.leitura === '1';
  // Em análise: qualquer etapa sem leitura=1 vai para a revisão somente leitura.
  if (isPendingReadOnly(p.status) && !viewOnly) {
    redirect(pendingReadonlyRedirect());
  }
  const [langs, bairros] = await Promise.all([allLanguages(), allBairros()]);
  const errs = (sp.erro || '').split(',').filter((e) => ERRORS[e]);
  const missing = missingForSubmit(d, priv);
  const locked = p.status === 'pending';
  const draftSavedLabel = sp.salvo === '1' ? formatDraftSavedAt(p.updated_at) : null;

  const reviewBlock = (
    <div className="kv" style={{ padding: 14, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--line)' }}>
      <span>Tipo</span><span>{KINDS[d.kind || 'pessoa']}</span>
      <span>Nome artístico</span><span><strong>{d.name || '—'}</strong></span>
      <span>Nome completo</span><span>{priv.legal_name || '—'}</span>
      <span>CPF/CNPJ</span><span>{priv.doc ? maskDoc(priv.doc) : '—'}</span>
      <span>Bairro</span><span>{bairros.find((b) => b.id === d.neighborhood_id)?.name || '—'}</span>
      <span>Linguagens</span><span>{langs.filter((l) => d.languages?.includes(l.id)).map((l) => l.name).join(', ') || '—'}</span>
      <span>Frase</span><span>{d.tagline || '—'}</span>
      <span>Oferece</span><span>{d.offers?.map(offerLabel).join(', ') || '—'}</span>
      <span>Fotos e vídeo</span><span>{d.photos?.length || 0} foto(s){d.video ? ' · 1 vídeo' : ''}</span>
      <span>Contatos públicos</span>
      <span>{CONTACTS.filter((c) => d.contacts?.[c.key]?.pub).map((c) => c.label).join(', ') || '—'}</span>
    </div>
  );

  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="container narrow page stack" style={{ gap: 18 }}>
        <div className="stack" style={{ gap: 4 }}>
          <Link href="/minha-area" className="small" data-unsaved-guard>
            ‹ Voltar para Minha área
          </Link>
          <h1>{viewOnly ? 'O que você enviou' : p.published ? 'Editar meu perfil' : 'Seu cadastro no Mapa Cultural'}</h1>
          <span className="muted">
            {viewOnly
              ? 'Revisão somente leitura do cadastro enviado para análise.'
              : p.published
                ? 'Sua versão aprovada continua no ar enquanto a Secretaria analisa as alterações.'
                : 'Leva uns 10 minutos. Tudo é salvo ao Continuar ou Voltar: você pode parar e continuar depois.'}
          </span>
        </div>

        {sp.aviso === 'em_analise' && (
          <div className="info" role="status">
            Seu cadastro está em análise. Por enquanto você só pode ver o que foi enviado — a edição volta quando a Secretaria pedir ajustes.
          </div>
        )}
        {locked && viewOnly && (
          <div className="info">Seu cadastro está em análise. Esta é a revisão do que você enviou (somente leitura).</div>
        )}

        {!viewOnly && (
          <ol className="steps" aria-label="Etapas do cadastro">
            {STEPS.map((s, i) => {
              const n = i + 1;
              return (
                <li key={s} className={n === step ? 'cur' : n < step ? 'done' : ''}>
                  <span className="bar" />
                  <Link href={`/minha-area/cadastro?etapa=${n}`} aria-current={n === step ? 'step' : undefined} data-unsaved-guard>
                    {n}.<span className="lbl"> {s}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}

        {errs.map((e) => (
          <div key={e} className="err" role="alert">{ERRORS[e]}</div>
        ))}
        <UnsavedGuard draftSavedLabel={draftSavedLabel} />

        <section className="card stack" style={{ gap: 18 }}>
          {viewOnly ? (
            <div className="stack" style={{ gap: 18 }}>
              <h2>Revisão do envio</h2>
              {reviewBlock}
              <div className="row between center" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                <Link className="btn btn-plain" href="/minha-area">Voltar para Minha área</Link>
                {(p.status === 'changes_requested' || p.status === 'rejected') && (
                  <Link className="btn" href="/minha-area/cadastro?etapa=1">Editar cadastro</Link>
                )}
              </div>
            </div>
          ) : step < 5 ? (
            <form action={saveStep} className="stack" style={{ gap: 18 }} data-draft-form>
              <input type="hidden" name="etapa" value={step} />

              {step === 1 && (
                <>
                  <h2>1. Quem é você</h2>
                  <fieldset className="row-sm" style={{ gap: 10 }}>
                    <legend>Este cadastro é de</legend>
                    {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => (
                      <label key={k} className="choice" style={{ flex: '1 1 240px' }}>
                        <input type="radio" name="kind" value={k} defaultChecked={(d.kind || 'pessoa') === k} style={{ width: 18, height: 18 }} />
                        {KINDS[k]}
                      </label>
                    ))}
                  </fieldset>
                  <div className="g2">
                    <label className="f">
                      Nome artístico ou do grupo <span className="hint">É o nome que aparece no site.</span>
                      <input className="input" name="name" defaultValue={d.name} maxLength={80} required />
                    </label>
                    <label className="f">
                      Nome completo ou razão social <span className="hint">Não aparece no site.</span>
                      <input className="input" name="legal_name" defaultValue={priv.legal_name} maxLength={120} required autoComplete="name" />
                    </label>
                    <DocField defaultValue={priv.doc || ''} />
                    <label className="f">
                      Bairro onde atua <span className="hint">No mapa aparece só o bairro, nunca o endereço.</span>
                      <select className="input" name="neighborhood_id" defaultValue={d.neighborhood_id ?? ''} required>
                        <option value="">Escolha…</option>
                        {bairros.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="f">
                      Atua desde (ano) <span className="hint">Opcional.</span>
                      <input className="input" name="since" type="number" min={1900} max={new Date().getFullYear()} defaultValue={d.since ?? ''} />
                    </label>
                  </div>
                  <span className="small muted">Não encontrou seu bairro? Escolha o mais próximo e avise a Secretaria.</span>
                </>
              )}

              {step === 2 && (
                <>
                  <h2>2. O que você faz</h2>
                  <LanguagePicker languages={langs} defaultSelected={d.languages || []} />
                  <label className="f">
                    Em uma frase, o que você faz <span className="hint">Ex.: Cantora e violonista · MPB, samba e bossa nova</span>
                    <input className="input" name="tagline" defaultValue={d.tagline} maxLength={120} />
                  </label>
                  <BioField defaultValue={d.bio || ''} />
                  <fieldset>
                    <legend>Você oferece</legend>
                    <div className="stack" style={{ gap: 2 }}>
                      {OFFERS.map((o) => (
                        <label key={o.key} className="check">
                          <input type="checkbox" name="offers" value={o.key} defaultChecked={d.offers?.includes(o.key)} />
                          <span>{o.label} <span className="muted small">· {o.desc}</span></span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}

              {step === 3 && (
                <>
                  <h2>3. Mostre seu trabalho</h2>
                  <PhotoManager photos={d.photos || []} avatar={d.avatar} cover={d.cover} max={MAX_PHOTOS} />
                  <label className="f">
                    Link de vídeo (YouTube ou Vimeo) <span className="hint">Opcional.</span>
                    <input className="input" name="video" type="url" defaultValue={d.video} placeholder="https://www.youtube.com/watch?v=…" />
                  </label>
                  <label className="check">
                    <input type="checkbox" name="image_rights" defaultChecked={d.image_rights} />
                    <span>Declaro que tenho direito de usar estas imagens e que as pessoas que aparecem nelas autorizaram a publicação.</span>
                  </label>
                </>
              )}

              {step === 4 && (
                <>
                  <h2>4. Contatos e privacidade</h2>
                  <p className="muted">Você escolhe o que fica público. O que não estiver marcado como público só a Secretaria vê.</p>
                  {CONTACTS.map((c) => {
                    const cur = d.contacts?.[c.key];
                    return (
                      <div key={c.key} className="row center" style={{ padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 10, gap: 12 }}>
                        <label className="f" style={{ flex: '1 1 320px' }}>
                          {c.label}
                          <input className="input" name={`c_${c.key}`} defaultValue={cur?.v ? (c.key === 'instagram' ? `@${cur.v}` : cur.v) : ''} placeholder={c.placeholder} />
                        </label>
                        <label className="check" style={{ flex: 'none', alignItems: 'center' }}>
                          <input type="checkbox" name={`p_${c.key}`} defaultChecked={cur ? cur.pub : c.key !== 'phone'} style={{ marginTop: 0 }} />
                          Mostrar no site
                        </label>
                      </div>
                    );
                  })}
                  <div className="info">No mapa você aparece só pelo <strong>bairro</strong>. Seu endereço nunca é pedido nem mostrado.</div>
                </>
              )}

              <div className="row between center" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                {step > 1 ? (
                  <button className="btn btn-plain" name="ir" value="voltar">Voltar</button>
                ) : (
                  <span />
                )}
                <div className="row-sm">
                  <button className="btn" name="ir" value="continuar">Continuar</button>
                </div>
              </div>
            </form>
          ) : (
            <form action={submitForReview} className="stack" style={{ gap: 18 }}>
              <h2>5. Revise e envie</h2>
              {reviewBlock}
              {missing.length > 0 ? (
                <div className="err stack" style={{ gap: 4 }}>
                  <strong>Antes de enviar, complete:</strong>
                  <ul style={{ margin: 0, paddingLeft: 20 }}>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
                </div>
              ) : (
                <>
                  <label className="check">
                    <input type="checkbox" name="terms" required defaultChecked={!!priv.terms_at} />
                    <span>
                      Li e aceito os <Link href="/termos" target="_blank">Termos de uso</Link> e a{' '}
                      <Link href="/privacidade" target="_blank">Política de privacidade</Link>, e autorizo a Prefeitura de Franca a publicar as
                      informações marcadas como públicas.
                    </span>
                  </label>
                  <label className="check">
                    <input type="checkbox" name="newsletter" defaultChecked={priv.newsletter} />
                    <span>Quero receber por e-mail avisos de editais e oportunidades da Secretaria de Cultura.</span>
                  </label>
                  <div className="info">Depois de enviar, a Secretaria analisa em até {PRAZO} dias úteis. Você recebe a resposta por e-mail.</div>
                </>
              )}
              <div className="row between center" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                <Link className="btn btn-plain" href="/minha-area/cadastro?etapa=4" data-unsaved-guard>Voltar</Link>
                <button className="btn btn-green" type="submit" disabled={missing.length > 0 || p.status === 'pending'}>
                  {p.status === 'pending' ? 'Já está em análise' : p.published ? 'Enviar alterações para análise' : 'Enviar para análise'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </>
  );
}
