import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

export default function TextPage({ title, current, draft, children }: { title: string; current?: string; draft?: boolean; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader current={current} />
      <main id="conteudo" className="container narrow page stack">
        <h1>{title}</h1>
        {draft && <div className="notice">Minuta para validação da Procuradoria e da Secretaria de Cultura. Não é a versão final.</div>}
        <article className="card stack" style={{ gap: 14, color: 'var(--text)' }}>{children}</article>
      </main>
      <SiteFooter />
    </>
  );
}
