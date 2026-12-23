'use client';
import { useActionState } from 'react';
import { demoQuickLogin, type DemoLoginState } from '@/app/entrar/actions';

const PROFILES: { role: 'admin' | 'moderator' | 'user'; label: string; hint: string }[] = [
  { role: 'admin', label: 'Administrador (Secretaria)', hint: 'Painel completo e equipe' },
  { role: 'moderator', label: 'Moderador', hint: 'Análise de cadastros' },
  { role: 'user', label: 'Artista / Cidadão', hint: 'Minha área e cadastro' },
];

export default function DemoQuickLoginForm({ voltar }: { voltar?: string }) {
  const [state, action, pending] = useActionState<DemoLoginState, FormData>(demoQuickLogin, {});

  return (
    <div className="stack" style={{ gap: 8 }}>
      {state.error && <div className="err" role="alert">{state.error}</div>}
      <div className="stack" style={{ gap: 6 }}>
        {PROFILES.map((p) => (
          <form key={p.role} action={action}>
            <input type="hidden" name="role" value={p.role} />
            <input type="hidden" name="voltar" value={voltar || ''} />
            <button
              type="submit"
              className="btn btn-plain"
              disabled={pending}
              style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', minHeight: 48, background: 'var(--surface)' }}
            >
              <span className="stack" style={{ gap: 0, alignItems: 'flex-start' }}>
                <span style={{ fontWeight: 700 }}>{p.label}</span>
                <span className="xs muted">{p.hint}</span>
              </span>
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}