'use client';
import { useActionState } from 'react';
import { requestLogin, type LoginState } from './actions';

export default function LoginForm({ voltar, demo }: { voltar?: string; demo?: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLogin, {});

  if (state.sent) {
    return (
      <div className="stack" role="status">
        <div className="ok">
          Enviamos um link de acesso para <strong>{state.sent}</strong>. Abra seu e-mail e clique no link. Ele vale por 30 minutos.
        </div>
        {state.demoLink && (
          <div className="notice stack" style={{ gap: 8 }}>
            <span>Modo demonstração: o e-mail não foi enviado. Use o link abaixo.</span>
            <a href={state.demoLink} className="btn" style={{ alignSelf: 'flex-start' }}>Entrar com este link</a>
          </div>
        )}
        <span className="small muted">Não chegou? Confira a caixa de spam ou tente novamente em alguns minutos.</span>
      </div>
    );
  }

  return (
    <form action={action} className="stack">
      <input type="hidden" name="voltar" value={voltar || ''} />
      <label className="f">
        Seu e-mail
        <input className="input" type="email" name="email" required autoComplete="email" placeholder="voce@exemplo.com" />
      </label>
      {demo && (
        <label className="f">
          Código de acesso da demonstração
          <span className="hint">Ambiente de testes: o código é repassado pela Secretaria de Cultura.</span>
          <input className="input" name="codigo" required autoComplete="off" />
        </label>
      )}
      {state.error && <div className="err" role="alert">{state.error}</div>}
      <button className="btn" type="submit" disabled={pending}>{pending ? 'Enviando…' : 'Receber link de acesso'}</button>
      <button className="btn btn-plain" type="button" disabled title="Em breve">Entrar com gov.br (em breve)</button>
    </form>
  );
}
