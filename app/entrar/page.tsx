import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import FrancaMark from '@/components/FrancaMark';
import DemoQuickLogin from '@/components/DemoQuickLogin';
import { getUser } from '@/lib/auth';
import LoginForm from './LoginForm';
import { smtpConfigured } from '@/lib/mail';
import { DEMO_MODE } from '@/lib/util';

export const metadata: Metadata = { title: 'Entrar' };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getUser();
  if (user) {
    const back = sp.voltar?.startsWith('/') && !sp.voltar.startsWith('//') ? sp.voltar : null;
    redirect(back || (user.role === 'user' ? '/minha-area' : '/painel'));
  }
  const cadastro = sp.cadastro === '1';

  return (
  <>
    <style>{`
      .login-split { display: flex; flex-wrap: wrap; min-height: 100dvh; }
      .login-hero { flex: 1 1 340px; display: flex; flex-direction: column; justify-content: center; padding: 48px 40px; gap: 20px; }
      .login-side { flex: 1 1 380px; background: var(--canvas); display: flex; align-items: center; justify-content: center; padding: 32px 24px 48px; }
      .login-panel { width: 100%; max-width: 440px; display: flex; flex-direction: column; gap: 20px; }
      .login-mark-mobile { display: none; }
      @media (max-width: 720px) {
        .login-hero { display: none; }
        .login-mark-mobile { display: flex; justify-content: center; padding-top: 8px; }
        .login-side { align-items: flex-start; padding-top: 24px; }
      }
    `}</style>
    <a href="#conteudo" className="skip">Pular para o conteúdo</a>
    <main className="login-split">
      <section className="login-hero hero-gradient" aria-hidden={false}>
        <FrancaMark size={56} />
        <div className="stack" style={{ gap: 8, maxWidth: 400 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 36px)', fontWeight: 800, lineHeight: 1.15, color: '#fff' }}>
            Mapa Cultural de Franca
          </h1>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: 'rgba(255,255,255,.92)' }}>
            Cadastro, busca e mapa da cultura da nossa cidade — com aprovação da Secretaria de Cultura.
          </p>
          <p className="small" style={{ margin: 0, color: 'rgba(255,255,255,.78)', fontWeight: 600 }}>
            Prefeitura Municipal de Franca/SP
          </p>
        </div>
      </section>
      <section className="login-side">
        <div className="login-panel">
          <div className="login-mark-mobile">
            <FrancaMark size={44} />
          </div>
          <article id="conteudo" className="card stack" style={{ borderRadius: 'var(--r-card)', boxShadow: 'var(--sh-md)' }}>
            <div className="stack" style={{ gap: 6 }}>
              <p className="kicker">Acesso</p>
              <h2 style={{ margin: 0, fontSize: 26 }}>{cadastro ? 'Cadastre seu trabalho' : 'Entrar'}</h2>
              <p className="muted small" style={{ margin: 0 }}>
                {cadastro
                  ? 'O cadastro é gratuito. Informe seu e-mail e enviamos um link de acesso, sem senha para decorar.'
                  : 'Informe seu e-mail e enviamos um link de acesso. Não precisa de senha.'}
              </p>
            </div>
            {sp.erro === 'link' && (
              <div className="err" role="alert">Esse link de acesso expirou ou já foi usado. Peça um novo abaixo.</div>
            )}
            <LoginForm voltar={sp.voltar} demo={DEMO_MODE && !smtpConfigured()} />
          </article>
          {DEMO_MODE && <DemoQuickLogin voltar={sp.voltar} />}
        </div>
      </section>
    </main>
  </>
  );
}