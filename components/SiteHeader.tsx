import Link from 'next/link';
import FrancaMark from '@/components/FrancaMark';
import { getUser, isModerator } from '@/lib/auth';
import DemoSwitcher from '@/components/DemoSwitcher';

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
      <a href="#conteudo" className="skip">
        Pular para o conteúdo
      </a>
      <DemoSwitcher />
      <header className="site-header">
        <div className="inner">
          <Link href="/" className="brand">
            <FrancaMark size={40} />
            <span className="brand-text">
              <span className="name">Mapa Cultural de Franca</span>
              <span className="sub">Prefeitura Municipal de Franca/SP</span>
            </span>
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
                  <Link href="/painel" className="btn-ghost-w">
                    Painel
                  </Link>
                )}
                <Link href="/minha-area" className="btn-white">
                  Minha área
                </Link>
              </>
            ) : (
              <>
                <Link href="/entrar" className="btn btn-outline">
                  Entrar
                </Link>
                <Link href="/entrar?cadastro=1" className="btn-white">
                  Cadastre-se
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}