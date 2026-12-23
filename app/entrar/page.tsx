import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getUser } from '@/lib/auth';
import LoginForm from './LoginForm';
import { smtpConfigured } from '@/lib/mail';
import { DEMO_MODE } from '@/lib/util';

export const metadata: Metadata = { title: 'Entrar' };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getUser();
  if (user) redirect(sp.voltar?.startsWith('/') && !sp.voltar.startsWith('//') ? sp.voltar : '/minha-area');
  const cadastro = sp.cadastro === '1';
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="container narrow page" style={{ maxWidth: 560 }}>
        <div className="card stack">
          <div className="stack" style={{ gap: 4 }}>
            <h1>{cadastro ? 'Cadastre seu trabalho' : 'Entrar'}</h1>
            <p className="muted">
              {cadastro
                ? 'O cadastro é gratuito. Para começar, informe seu e-mail: enviamos um link de acesso, sem senha para decorar.'
                : 'Informe seu e-mail e enviamos um link de acesso. Não precisa de senha.'}
            </p>
          </div>
          {sp.erro === 'link' && (
            <div className="err" role="alert">Esse link de acesso expirou ou já foi usado. Peça um novo abaixo.</div>
          )}
          <LoginForm voltar={sp.voltar} demo={DEMO_MODE && !smtpConfigured()} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
