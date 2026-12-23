import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { consumeLoginToken, startSession } from '@/lib/auth';

export const metadata: Metadata = { title: 'Confirmar acesso', robots: { index: false } };

async function confirmar(form: FormData) {
  'use server';
  const token = String(form.get('token') || '');
  const back = String(form.get('voltar') || '');
  const user = token ? await consumeLoginToken(token) : null;
  if (!user) redirect('/entrar?erro=link');
  await startSession(user.id);
  redirect(back.startsWith('/') && !back.startsWith('//') ? back : user.role === 'user' ? '/minha-area' : '/painel');
}

// O link do e-mail só abre esta página; o acesso acontece ao clicar no botão.
// Assim, leitores de e-mail que "visitam" links automaticamente não gastam o link.
export default async function Verificar({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="container page" style={{ maxWidth: 560 }}>
        <form action={confirmar} className="card stack" style={{ borderRadius: 'var(--r-card)', boxShadow: 'var(--sh-sm)' }}>
          <p className="kicker">Acesso</p>
          <h1 style={{ margin: 0 }}>Confirmar acesso</h1>
          <p className="muted" style={{ margin: 0 }}>Clique no botão para entrar no Mapa Cultural de Franca.</p>
          <input type="hidden" name="token" value={sp.token || ''} />
          <input type="hidden" name="voltar" value={sp.voltar || ''} />
          <button className="btn" type="submit">Entrar</button>
        </form>
      </main>
    </>
  );
}
