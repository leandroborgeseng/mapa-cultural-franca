import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { mapData } from '@/lib/public';
import { allLanguages } from '@/lib/profiles';
import MapView from './MapView';

export const metadata: Metadata = { title: 'Mapa cultural' };
export const dynamic = 'force-dynamic';

export default async function Mapa({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ling = Number(sp.ling) || undefined;
  const [points, langs] = await Promise.all([mapData(ling), allLanguages()]);
  const ranked = [...points].filter((p) => p.qtd > 0).sort((a, b) => b.qtd - a.qtd);
  const max = Math.max(1, ...ranked.map((r) => r.qtd));

  return (
    <>
      <SiteHeader current="mapa" />
      <main id="conteudo" className="container page stack">
        <div className="stack" style={{ gap: 0 }}>
          <p className="kicker">Território</p>
          <h1>Mapa cultural</h1>
          <span className="muted">Profissionais aparecem pelo bairro onde atuam, nunca pelo endereço. Clique em um círculo para ver quem está lá.</span>
        </div>
        <div className="row" style={{ alignItems: 'stretch' }}>
          <aside aria-label="Filtros do mapa" className="card card-tight stack" style={{ flex: '1 1 280px', maxWidth: '100%' }}>
            <form className="stack" style={{ gap: 8 }}>
              <label className="f">Linguagem
                <select name="ling" className="input" defaultValue={ling || ''}>
                  <option value="">Todas</option>
                  {langs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <button className="btn btn-plain btn-sm">Filtrar</button>
            </form>
            <div className="stack" style={{ gap: 4 }}>
              <span className="small" style={{ fontWeight: 600 }}>Bairros com mais perfis</span>
              {ranked.length === 0 && <span className="small muted">Ainda não há perfis publicados{ling ? ' nesta linguagem' : ''}.</span>}
              {ranked.slice(0, 12).map((b) => (
                <Link key={b.id} href={`/profissionais?bairro=${b.id}${ling ? `&ling=${ling}` : ''}`} className="row-sm" style={{ flexWrap: 'nowrap', minHeight: 36, padding: '0 8px', borderRadius: 8, color: 'var(--ink)', textDecoration: 'none', fontSize: 14 }}>
                  <span style={{ flex: 1 }}>{b.name}</span>
                  <span style={{ width: 70, height: 6, background: 'var(--muted-bg)', borderRadius: 3 }}><span style={{ display: 'block', width: `${Math.round((b.qtd / max) * 100)}%`, height: 6, background: 'var(--brand)', borderRadius: 3 }} /></span>
                  <span className="mono muted" style={{ width: 24, textAlign: 'right', fontSize: 13 }}>{b.qtd}</span>
                </Link>
              ))}
            </div>
          </aside>
          <section className="grow" style={{ minHeight: 560, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--line)' }}>
            <MapView points={points} ling={ling} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
