import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ProfileCard from '@/components/ProfileCard';
import { searchProfiles, stats } from '@/lib/public';
import { allBairros } from '@/lib/profiles';
import { OFFERS } from '@/lib/options';

export const metadata: Metadata = { title: 'Profissionais da cultura' };
export const dynamic = 'force-dynamic';

type SP = Record<string, string | string[] | undefined>;
const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

export default async function Profissionais({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = String(arr(sp.q)[0] || '').slice(0, 100);
  const tipo = String(arr(sp.tipo)[0] || '');
  const ling = arr(sp.ling).map(Number).filter((n) => n > 0);
  const bairro = Number(arr(sp.bairro)[0]) || undefined;
  const oferta = arr(sp.oferta).filter((o) => OFFERS.some((x) => x.key === o));
  const ordem = String(arr(sp.ordem)[0] || '');
  const pagina = Number(arr(sp.pagina)[0]) || 1;

  const [res, st, bairros] = await Promise.all([searchProfiles({ q, tipo, ling, bairro, oferta, ordem, pagina }), stats(), allBairros()]);

  const qs = (over: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    if (tipo) u.set('tipo', tipo);
    ling.forEach((l) => u.append('ling', String(l)));
    if (bairro) u.set('bairro', String(bairro));
    oferta.forEach((o) => u.append('oferta', o));
    if (ordem) u.set('ordem', ordem);
    for (const [k, v] of Object.entries(over)) v === undefined ? u.delete(k) : u.set(k, String(v));
    return `/profissionais?${u}`;
  };
  const anyFilter = q || tipo || ling.length || bairro || oferta.length;

  return (
    <>
      <SiteHeader current="profissionais" />
      <main id="conteudo" className="container page stack">
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 0 }}>
            <p className="kicker">Busca pública</p>
            <h1>Profissionais da cultura</h1>
            <span className="muted">Todos os perfis foram conferidos pela Secretaria de Cultura antes de aparecer aqui.</span>
          </div>
          <Link href={bairro ? `/mapa` : '/mapa'} className="btn btn-outline btn-sm">Ver no mapa</Link>
        </div>

        <div className="row" style={{ alignItems: 'flex-start' }}>
          <form aria-label="Filtros" className="card card-tight stack" style={{ flex: '1 1 260px', maxWidth: '100%' }}>
            <label className="f">Buscar<input type="search" name="q" defaultValue={q} className="input" placeholder="Nome, linguagem, serviço…" /></label>
            <fieldset className="stack" style={{ gap: 0 }}>
              <legend>Tipo de perfil</legend>
              <label className="check"><input type="radio" name="tipo" value="" defaultChecked={!tipo} />Todos</label>
              <label className="check"><input type="radio" name="tipo" value="pessoa" defaultChecked={tipo === 'pessoa'} />Artistas e profissionais</label>
              <label className="check"><input type="radio" name="tipo" value="grupo" defaultChecked={tipo === 'grupo'} />Grupos, bandas e coletivos</label>
            </fieldset>
            <fieldset className="stack" style={{ gap: 0 }}>
              <legend>Linguagem</legend>
              <div className="stack" style={{ gap: 0, maxHeight: 300, overflowY: 'auto' }}>
                {st.langs.map((l) => (
                  <label key={l.id} className="check" style={{ minHeight: 32 }}>
                    <input type="checkbox" name="ling" value={l.id} defaultChecked={ling.includes(l.id)} />
                    <span style={{ flex: 1 }}>{l.name}</span>
                    <span className="xs muted">{l.qtd}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="f">Bairro
              <select name="bairro" className="input" defaultValue={bairro || ''}>
                <option value="">Toda a cidade</option>
                {bairros.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <fieldset className="stack" style={{ gap: 0 }}>
              <legend>Oferece</legend>
              {OFFERS.map((o) => (
                <label key={o.key} className="check"><input type="checkbox" name="oferta" value={o.key} defaultChecked={oferta.includes(o.key)} />{o.label}</label>
              ))}
            </fieldset>
            <button className="btn">Aplicar filtros</button>
            {anyFilter ? <Link href="/profissionais" className="btn btn-plain">Limpar filtros</Link> : null}
          </form>

          <section aria-label="Resultados" className="grow stack" style={{ gap: 14 }}>
            <div className="row between center">
              <span style={{ fontWeight: 600 }} role="status">
                {res.total} {res.total === 1 ? 'resultado' : 'resultados'}
              </span>
              <div className="row-sm small" style={{ gap: 6 }}>
                <span className="muted">Ordenar:</span>
                <Link href={qs({ ordem: undefined, pagina: undefined })} className="ds-badge" aria-current={ordem !== 'nome' ? 'true' : undefined} style={{ borderColor: ordem !== 'nome' ? 'var(--brand)' : 'var(--line)', background: ordem !== 'nome' ? 'var(--brand-soft)' : 'var(--surface)', color: ordem !== 'nome' ? 'var(--brand)' : 'var(--muted)' }}>mais recentes</Link>
                <Link href={qs({ ordem: 'nome', pagina: undefined })} className="ds-badge" aria-current={ordem === 'nome' ? 'true' : undefined} style={{ borderColor: ordem === 'nome' ? 'var(--brand)' : 'var(--line)', background: ordem === 'nome' ? 'var(--brand-soft)' : 'var(--surface)', color: ordem === 'nome' ? 'var(--brand)' : 'var(--muted)' }}>nome (A–Z)</Link>
              </div>
            </div>
            {res.rows.length ? (
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))' }}>
                {res.rows.map((p) => <ProfileCard key={p.id} p={p} />)}
              </div>
            ) : (
              <div className="ds-vazio stack" style={{ gap: 8 }}>
                <strong style={{ color: 'var(--ink)' }}>Nenhum perfil encontrado.</strong>
                <span>Tente outra palavra ou tire alguns filtros.</span>
              </div>
            )}
            {res.pages > 1 && (
              <nav aria-label="Páginas" className="row-sm" style={{ justifyContent: 'center' }}>
                {res.page > 1 && <Link className="btn btn-plain btn-sm" href={qs({ pagina: res.page - 1 })}>Anterior</Link>}
                <span className="small muted">Página {res.page} de {res.pages}</span>
                {res.page < res.pages && <Link className="btn btn-plain btn-sm" href={qs({ pagina: res.page + 1 })}>Próxima</Link>}
              </nav>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
