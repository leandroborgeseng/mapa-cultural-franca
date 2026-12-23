'use client';

import Link from 'next/link';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="conteudo" className="container narrow page stack" style={{ minHeight: '60vh', justifyContent: 'center' }}>
      <div className="stack" style={{ gap: 4 }}>
        <p className="kicker">Mapa Cultural</p>
        <h1>Algo deu errado</h1>
      </div>
      <article className="card stack" style={{ gap: 14, color: 'var(--ink-2)' }}>
        <p role="alert">
          Não foi possível concluir esta ação agora. Você pode tentar de novo ou voltar à página inicial.
        </p>
        <div className="row-sm" style={{ gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => reset()}>
            Tentar novamente
          </button>
          <Link href="/" className="btn btn-outline">
            Página inicial
          </Link>
        </div>
      </article>
    </main>
  );
}
