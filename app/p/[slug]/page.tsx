import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Avatar from '@/components/Avatar';
import ProfileCard from '@/components/ProfileCard';
import { sql } from '@/lib/db';
import { searchProfiles } from '@/lib/public';
import type { Draft } from '@/lib/profiles';
import { CONTACTS, OFFERS, kindShort } from '@/lib/options';
import { APP_URL, fmtDate, videoEmbed } from '@/lib/util';
import ShareButton from './ShareButton';
import { report } from './actions';

export const dynamic = 'force-dynamic';

type Row = {
  id: string; slug: string; d: Draft; is_example: boolean; published_at: Date; first_published_at: Date;
  bairro: string | null; bairro_id: number | null; langs: { id: number; name: string }[];
};

async function load(slug: string): Promise<Row | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const r = await sql`
    select p.id, p.slug, p.published as d, p.is_example, p.published_at, p.first_published_at,
           n.name as bairro, n.id as bairro_id,
           coalesce((select json_agg(json_build_object('id', l.id, 'name', l.name) order by l.sort)
                     from languages l where l.id = any(p.pub_languages)), '[]') as langs
    from profiles p left join neighborhoods n on n.id = p.pub_neighborhood_id
    where p.slug = ${slug} and p.published is not null and not p.hidden`;
  return (r[0] as unknown as Row) || null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: 'Perfil não encontrado' };
  return {
    title: p.d.name,
    description: p.d.tagline || undefined,
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: { title: p.d.name, description: p.d.tagline || undefined, images: p.d.avatar ? [`/media/${p.d.avatar}.webp`] : undefined },
  };
}

function contactHref(key: string, v: string, slug: string) {
  switch (key) {
    case 'whatsapp': return `/p/${slug}/whatsapp`;
    case 'instagram': return `https://instagram.com/${v}`;
    case 'email': return `mailto:${v}`;
    case 'phone': return `tel:+55${v}`;
    default: return v;
  }
}
function contactText(key: string, v: string) {
  if (key === 'whatsapp' || key === 'phone') return v.length === 11 ? `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}` : `(${v.slice(0, 2)}) ${v.slice(2, 6)}-${v.slice(6)}`;
  if (key === 'instagram') return `@${v}`;
  if (key === 'site') return v.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return v;
}

export default async function Perfil({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const p = await load(slug);
  if (!p) notFound();
  await sql`update profiles set views = views + 1 where id = ${p.id}`;

  const d = p.d;
  const url = `${APP_URL}/p/${p.slug}`;
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, width: 132, color: { dark: '#1F2937', light: '#FFFFFF' } });
  const embed = videoEmbed(d.video);
  const gallery = (d.photos || []).filter((x) => x !== d.cover);
  const contacts = CONTACTS.filter((c) => d.contacts?.[c.key]?.pub && d.contacts?.[c.key]?.v);
  const wa = d.contacts?.whatsapp?.pub ? d.contacts.whatsapp.v : null;
  const others = p.langs[0] ? (await searchProfiles({ ling: [p.langs[0].id] }, 5)).rows.filter((o) => o.id !== p.id).slice(0, 4) : [];

  return (
    <>
      <SiteHeader current="profissionais" />
      <main id="conteudo" className="container page stack">
        <nav aria-label="Você está em" className="row-sm small muted" style={{ gap: 6 }}>
          <Link href="/">Início</Link><span aria-hidden="true">›</span>
          <Link href="/profissionais">Profissionais</Link><span aria-hidden="true">›</span>
          <span>{d.name}</span>
        </nav>
        {p.is_example && <div className="notice">Perfil de exemplo, criado para demonstração.</div>}

        <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {d.cover ? (
            <img src={`/media/${d.cover}.webp`} alt="" style={{ width: '100%', height: 240, objectFit: 'cover' }} />
          ) : (
            <div style={{ height: 140, background: 'linear-gradient(90deg, var(--blue-soft), var(--blue-line))' }} />
          )}
          <div className="row between" style={{ padding: '0 24px 22px', alignItems: 'flex-end' }}>
            <div className="row" style={{ alignItems: 'flex-end', gap: 18 }}>
              <span style={{ marginTop: -60, borderRadius: '50%', border: '4px solid #fff', display: 'inline-flex' }}>
                <Avatar name={d.name || ''} photo={d.avatar} size={128} seed={p.id} />
              </span>
              <div className="stack" style={{ gap: 4 }}>
                <h1 style={{ fontSize: 30, fontWeight: 800 }}>{d.name}</h1>
                {d.tagline && <span style={{ color: '#4b5563' }}>{d.tagline}</span>}
                <div className="row-sm" style={{ gap: 6 }}>
                  <span className="chip chip-green">✓ Cadastro aprovado pela Secretaria</span>
                  {p.langs.map((l) => <Link key={l.id} href={`/profissionais?ling=${l.id}`} className="chip" style={{ textDecoration: 'none' }}>{l.name}</Link>)}
                  {p.bairro && <span className="chip chip-gray">{p.bairro} · Franca/SP</span>}
                </div>
              </div>
            </div>
            <div className="row-sm">
              {wa && <a href={`/p/${p.slug}/whatsapp`} className="btn btn-green" rel="nofollow">Chamar no WhatsApp</a>}
              <ShareButton url={url} title={d.name || ''} />
            </div>
          </div>
        </section>

        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow stack">
            <section className="card stack" style={{ gap: 10 }}>
              <h2>Sobre</h2>
              <p style={{ whiteSpace: 'pre-line', color: 'var(--text)' }}>{d.bio}</p>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10, marginTop: 6 }}>
                <div className="tile" style={{ boxShadow: 'none', background: 'var(--bg)' }}><span className="xs muted">Tipo</span><strong>{kindShort(d.kind)}</strong></div>
                {d.since && <div className="tile" style={{ boxShadow: 'none', background: 'var(--bg)' }}><span className="xs muted">Atua desde</span><strong>{d.since}</strong></div>}
                {p.bairro && <div className="tile" style={{ boxShadow: 'none', background: 'var(--bg)' }}><span className="xs muted">Bairro</span><strong>{p.bairro}</strong></div>}
              </div>
            </section>

            {(gallery.length > 0 || embed) && (
              <section className="card stack">
                <h2>Portfólio</h2>
                {gallery.length > 0 && (
                  <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                    {gallery.map((id) => (
                      <a key={id} href={`/media/${id}.webp`} target="_blank" rel="noopener">
                        <img src={`/media/${id}_t.webp`} alt={`Foto do trabalho de ${d.name}`} loading="lazy" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 8 }} />
                      </a>
                    ))}
                  </div>
                )}
                {embed && (
                  <iframe src={embed} title={`Vídeo de ${d.name}`} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" style={{ width: '100%', aspectRatio: '16 / 9', border: 0, borderRadius: 8 }} />
                )}
              </section>
            )}

            {d.offers && d.offers.length > 0 && (
              <section className="card stack" style={{ gap: 10 }}>
                <h2>O que oferece</h2>
                {OFFERS.filter((o) => d.offers!.includes(o.key)).map((o) => (
                  <div key={o.key} className="row-sm" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', padding: 12, border: '1px solid var(--line)', borderRadius: 10 }}>
                    <span style={{ flex: 'none', width: 10, height: 10, marginTop: 8, borderRadius: '50%', background: 'var(--blue)' }} />
                    <span className="stack" style={{ gap: 0 }}><strong style={{ fontSize: 15 }}>{o.label}</strong><span className="small muted">{o.desc}</span></span>
                  </div>
                ))}
              </section>
            )}
          </div>

          <aside className="side stack">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 18 }}>Contato</h2>
              {contacts.map((c) => {
                const v = d.contacts![c.key]!.v;
                return (
                  <a key={c.key} href={contactHref(c.key, v, p.slug)} rel="nofollow noopener" target={c.key === 'instagram' || c.key === 'site' ? '_blank' : undefined}
                     style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)', textDecoration: 'none', fontSize: 15, overflowWrap: 'anywhere' }}>
                    <span style={{ fontWeight: 600, color: c.color, width: 84, flex: 'none' }}>{c.label === 'Site ou outra rede' ? 'Site' : c.label}</span>
                    {contactText(c.key, v)}
                  </a>
                );
              })}
              <span className="xs muted">Os contatos foram escolhidos pelo próprio profissional. A Prefeitura não intermedeia contratações.</span>
            </section>

            <section className="card stack" style={{ gap: 10, alignItems: 'flex-start' }}>
              <h2 style={{ fontSize: 18 }}>Divulgue este perfil</h2>
              <div role="img" aria-label="QR code com o link deste perfil" dangerouslySetInnerHTML={{ __html: qr }} style={{ width: 132, height: 132 }} />
              <span className="small" style={{ overflowWrap: 'anywhere' }}>{url.replace(/^https?:\/\//, '')}</span>
            </section>

            <details className="card stack" style={{ gap: 8 }}>
              <summary className="small" style={{ cursor: 'pointer', color: 'var(--blue)' }}>Informar dado incorreto ou abuso</summary>
              {sp.denuncia === 'ok' ? (
                <div className="ok" style={{ marginTop: 10 }}>Obrigado! A Secretaria vai verificar.</div>
              ) : (
                <form action={report} className="stack" style={{ gap: 10, marginTop: 10 }}>
                  <input type="hidden" name="slug" value={p.slug} />
                  <label className="f">O que está errado?<textarea name="reason" className="input" required maxLength={1000} rows={3} style={{ minHeight: 80 }} /></label>
                  <label className="f">Seu contato (opcional)<input name="contact" className="input" maxLength={200} /></label>
                  <button className="btn btn-plain btn-sm" style={{ alignSelf: 'flex-start' }}>Enviar para a Secretaria</button>
                </form>
              )}
            </details>
            <span className="xs muted" style={{ padding: '0 4px' }}>No Mapa desde {fmtDate(p.first_published_at)} · atualizado em {fmtDate(p.published_at)}</span>
          </aside>
        </div>

        {others.length > 0 && (
          <section className="stack" style={{ gap: 12 }}>
            <h2>Outros profissionais de {p.langs[0].name}</h2>
            <div className="grid g-cards">{others.map((o) => <ProfileCard key={o.id} p={o} />)}</div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
