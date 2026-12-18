import Link from 'next/link';
import { getUser, isModerator } from '@/lib/auth';
import { DEMO_MODE } from '@/lib/util';

const LINKS = [
  { href: '/', label: 'Início', key: 'inicio' },
  { href: '/profissionais', label: 'Profissionais', key: 'profissionais' },
  { href: '/mapa', label: 'Mapa', key: 'mapa' },
  { href: '/como-funciona', label: 'Como funciona', key: 'como' },
  { href: '/dados-abertos', label: 'Dados abertos', key: 'dados' },
];

export default async function SiteHeader({ current }: { current?: string }) {
  const user = await getUser();
  return (
    <>
      <a href="#conteudo" className="skip">Pular para o conteúdo</a>
      {DEMO_MODE && <div className="demo-bar">Ambiente de demonstração: os dados podem ser apagados a qualquer momento.</div>}
      <header className="site-header">
        <div className="inner">
          <Link href="/" className="brand">
            <span className="over">Prefeitura de Franca · Secretaria de Cultura</span>
            <span className="name">Mapa Cultural</span>
          </Link>
          <nav aria-label="Navegação principal" className="nav">
            {LINKS.map((l) => (
              <Link key={l.key} href={l.href} aria-current={current === l.key ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="hdr-actions">
            {user ? (
              <>
                {isModerator(user) && (
                  <Link href="/painel" className="btn-ghost-w">Painel</Link>
                )}
                <Link href="/minha-area" className="btn-white">Minha área</Link>
              </>
            ) : (
              <>
                <Link href="/entrar" className="btn-ghost-w">Entrar</Link>
                <Link href="/entrar?cadastro=1" className="btn-white">Cadastre-se</Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
