'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
          background: '#F3F6FB',
          color: '#0F1B2D',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <main
          id="conteudo"
          style={{
            maxWidth: 480,
            width: '100%',
            background: '#fff',
            borderRadius: 14,
            padding: 28,
            boxShadow: '0 1px 2px rgba(15,27,45,.06)',
            border: '1px solid #E5EAF1',
          }}
        >
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', color: '#0066CC', textTransform: 'uppercase' }}>
            Mapa Cultural
          </p>
          <h1 style={{ margin: '8px 0 12px', fontSize: 24 }}>Algo deu errado</h1>
          <p role="alert" style={{ margin: '0 0 20px', color: '#36465B', lineHeight: 1.6 }}>
            Ocorreu um erro inesperado. Tente novamente ou volte à página inicial. Nenhum detalhe técnico é exibido por segurança.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                background: '#0066CC',
                color: '#fff',
                border: 0,
                borderRadius: 10,
                padding: '10px 16px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Tentar novamente
            </button>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: '#fff',
                color: '#0066CC',
                border: '1px solid #0066CC',
                borderRadius: 10,
                padding: '10px 16px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Página inicial
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
