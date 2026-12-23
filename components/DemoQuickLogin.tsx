import DemoQuickLoginForm from './DemoQuickLoginForm';

export default function DemoQuickLogin({ voltar }: { voltar?: string }) {
  return (
    <aside className="stack" style={{ gap: 10, padding: 16, borderRadius: 'var(--r-card)', border: '1px solid var(--warn-line)', background: 'var(--warn-bg)' }}>
      <div className="stack" style={{ gap: 4 }}>
        <strong style={{ fontSize: 15, color: 'var(--warn-ink)' }}>Ambiente de testes</strong>
        <p className="small" style={{ margin: 0, color: 'var(--warn-ink)', fontWeight: 500 }}>
          Acesso rápido só existe com o modo demonstração ativo. Não use em produção.
        </p>
      </div>
      <DemoQuickLoginForm voltar={voltar} />
    </aside>
  );
}