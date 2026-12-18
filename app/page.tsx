import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ProfileCard from '@/components/ProfileCard';
import { searchProfiles, stats } from '@/lib/public';
import { allBairros } from '@/lib/profiles';
import { PRAZO, fmtInt } from '@/lib/util';

export const dynamic = 'force-dynamic';

const PAL = [['#EAF2FF', '#0B5BB0'], ['#FFF5E8', '#8A4B00'], ['#EAF8F0', '#146C43'], ['#F3EEFF', '#5B3CB0'], ['#FDE8EF', '#A3264F'], ['#E6F6F7', '#0E6670']];

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [st, recent, bairros] = await Promise.all([stats(), searchProfiles({}, 4), allBairros()]);
  const topLangs = st.langs.slice(0, 12);

  return (
    <>
      <SiteHeader current="inicio" />
      <main id="conteudo">
        {sp.excluido && <div className="container" style={{ paddingTop: 16 }}><div className="ok">Sua conta foi excluída.</div></div>}
        <section style={{ background: 'var(--blue-soft)', borderBottom: '1px solid var(--blue-line)' }}>
          <div className="container stack" style={{ padding: '48px 24px 40px', gap: 20 }}>
            <h1 style={{ fontSize: 'clamp(32px, 5vw, 44px)', fontWeight: 800, lineHeight: 1.15, color: 'var(--navy)', maxWidth: 760 }}>
              Encontre quem faz a cultura de Franca
            </h1>
            <p style={{ fontSize: 18, color: '#334155', maxWidth: 680 }}>
              Músicos, atores, artesãos, produtores, técnicos e mestres da cultura popular, com cadastro aprovado pela Secretaria de Cultura.
              Busque, conheça o trabalho e entre em contato direto.
            </p>
            <form role="search" action="/profissionais" className="row-sm" style={{ maxWidth: 820, background: '#fff', border: '1px solid var(--blue-line)', borderRadius: 12, padding: 8, boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
              <label style={{ flex: '999 1 280px' }}>
                <span className="sr-only">O que você procura</span>
                <input type="search" name="q" className="input" style={{ border: 0, minHeight: 48 }} placeholder="Nome, linguagem ou serviço (ex.: samba, teatro infantil, couro)" />
              </label>
              <label style={{ flex: '1 1 200px' }}>
                <span className="sr-only">Bairro</span>
                <select name="bairro" className="input" style={{ minHeight: 48 }} defaultValue="">
                  <option value="">Toda a cidade</option>
                  {bairros.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
              <button className="btn" style={{ minHeight: 48, padding: '0 22px', fontSize: 16 }}>Buscar</button>
            </form>
          </div>
        </section>

        <div className="container stack" style={{ padding: '28px 24px 8px', gap: 36 }}>
          <section aria-label="A cultura de Franca em números" className="grid g-tiles">
            <div className="tile"><span className="val">{fmtInt(st.total)}</span><strong className="small">Profissionais e grupos</strong><span className="xs muted">com cadastro aprovado</span></div>
            <div className="tile"><span className="val">{st.langs.filter((l) => l.qtd > 0).length}</span><strong className="small">Linguagens</strong><span className="xs muted">representadas no mapa</span></div>
            <div className="tile"><span className="val">{st.bairros}</span><strong className="small">Bairros</strong><span className="xs muted">com ao menos um perfil</span></div>
            <div className="tile"><span className="val">{st.grupos}</span><strong className="small">Coletivos e grupos</strong><span className="xs muted">bandas, companhias e associações</span></div>
          </section>

          <section className="stack" style={{ gap: 14 }}>
            <div className="row between" style={{ alignItems: 'baseline' }}>
              <h2 style={{ fontSize: 24 }}>Explore por linguagem</h2>
              <Link href="/profissionais" style={{ fontWeight: 600 }}>Ver todos os profissionais</Link>
            </div>
            <div className="grid g-langs">
              {topLangs.map((l, i) => (
                <Link key={l.id} href={`/profissionais?ling=${l.id}`} className="pcard" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '12px 14px', boxShadow: 'none' }}>
                  <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 10, background: PAL[i % 6][0], color: PAL[i % 6][1], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>
                    {l.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="stack" style={{ gap: 0, lineHeight: 1.3 }}>
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{l.name}</span>
                    <span className="xs muted">{l.qtd} {l.qtd === 1 ? 'perfil' : 'perfis'}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {recent.rows.length > 0 && (
            <section className="stack" style={{ gap: 14 }}>
              <div className="row between" style={{ alignItems: 'baseline' }}>
                <h2 style={{ fontSize: 24 }}>Recém-chegados ao Mapa</h2>
                <Link href="/profissionais" style={{ fontWeight: 600 }}>Ver todos</Link>
              </div>
              <div className="grid g-cards">{recent.rows.map((p) => <ProfileCard key={p.id} p={p} />)}</div>
            </section>
          )}

          <section className="card row center" style={{ gap: 20 }}>
            <div className="stack grow" style={{ gap: 10, flexBasis: 320 }}>
              <h2 style={{ fontSize: 22 }}>A cultura em cada bairro</h2>
              <p className="muted">Veja no mapa onde estão os profissionais da cidade. Para proteger a privacidade, pessoas aparecem pelo bairro, nunca pelo endereço.</p>
              <Link href="/mapa" className="btn" style={{ alignSelf: 'flex-start' }}>Abrir o mapa</Link>
            </div>
            <div className="stack side" style={{ gap: 8 }}>
              <strong>Em breve no Mapa Cultural</strong>
              <span className="small muted">Agenda cultural · Editais (PNAB e municipais) · Espaços culturais</span>
            </div>
          </section>

          <section id="cadastro" className="card stack" style={{ gap: 18 }}>
            <div className="row between center">
              <div className="stack" style={{ gap: 0 }}>
                <h2 style={{ fontSize: 24 }}>Você trabalha com cultura em Franca?</h2>
                <span className="muted">O cadastro é gratuito e o seu perfil aparece aqui depois da aprovação da Secretaria.</span>
              </div>
              <Link href="/entrar?cadastro=1" className="btn" style={{ minHeight: 48 }}>Fazer meu cadastro</Link>
            </div>
            <ol className="grid" style={{ margin: 0, padding: 0, listStyle: 'none', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
              {[
                ['Entre com seu e-mail', 'Sem senha para decorar: enviamos um link de acesso.'],
                ['Conte o que você faz', 'Linguagens, bairro, fotos, vídeo e formas de contato.'],
                ['A Secretaria analisa', `Em até ${PRAZO} dias úteis. Se faltar algo, avisamos o que ajustar.`],
                ['Seu perfil vai ao ar', 'Na busca, no mapa e com link próprio para divulgar.'],
              ].map(([t, x], i) => (
                <li key={t} className="row-sm" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 12, padding: 12, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--line)' }}>
                  <span style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: 'var(--blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{i + 1}</span>
                  <span className="stack" style={{ gap: 0 }}><strong className="small" style={{ fontSize: 15 }}>{t}</strong><span className="xs" style={{ color: '#4b5563' }}>{x}</span></span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
