import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { requireUser } from '@/lib/auth';
import { profileByUser } from '@/lib/profiles';
import { deleteAccount, setHidden } from '../actions';

export const metadata: Metadata = { title: 'Meus dados e privacidade', robots: { index: false } };

export default async function MeusDados({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const p = await profileByUser(user.id);
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="container narrow page stack">
        <Link href="/minha-area" className="small">‹ Voltar para Minha área</Link>
        <div className="stack" style={{ gap: 4 }}>
          <h1>Meus dados e privacidade</h1>
          <p className="muted" style={{ margin: 0 }}>
            Aqui você pode baixar, corrigir a visibilidade ou excluir os dados da sua conta no Mapa Cultural.
          </p>
        </div>
        {sp.ok && <div className="ok" role="status">Pronto.</div>}
        {sp.erro === 'confirm' && <div className="err" role="alert">Para excluir, digite EXCLUIR em letras maiúsculas.</div>}

        <section className="card stack">
          <h2>Baixar meus dados</h2>
          <p className="muted">Um arquivo com tudo o que o Mapa Cultural guarda sobre você: cadastro, versão publicada e histórico.</p>
          <a className="btn btn-outline" href="/minha-area/dados/exportar" style={{ alignSelf: 'flex-start' }}>Baixar (JSON)</a>
        </section>

        {p?.published && (
          <section className="card stack">
            <h2>{p.hidden ? 'Reexibir meu perfil' : 'Esconder meu perfil'}</h2>
            <p className="muted">
              {p.hidden
                ? 'Seu perfil está escondido. Ao reexibir, ele volta para a busca e o mapa.'
                : 'Seu perfil sai da busca e do mapa até você reexibir. Nada é apagado.'}
            </p>
            <form action={setHidden}>
              <input type="hidden" name="hide" value={p.hidden ? '0' : '1'} />
              <button className="btn btn-outline">{p.hidden ? 'Reexibir perfil' : 'Esconder perfil'}</button>
            </form>
          </section>
        )}

        <section className="card stack" style={{ borderColor: 'var(--danger-line)' }}>
          <h2>Excluir minha conta</h2>
          <p className="muted">Apaga seu cadastro, suas fotos e seu perfil público. Não dá para desfazer.</p>
          <form action={deleteAccount} className="stack" style={{ maxWidth: 420 }}>
            <label className="f">
              Para confirmar, digite EXCLUIR
              <input className="input" name="confirm" autoComplete="off" />
            </label>
            <button className="btn btn-red" style={{ alignSelf: 'flex-start' }}>Excluir minha conta</button>
          </form>
        </section>
      </main>
    </>
  );
}
