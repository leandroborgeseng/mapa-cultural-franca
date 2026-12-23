import Link from 'next/link';
import FrancaMark from '@/components/FrancaMark';
import { sql } from '@/lib/db';
import type { User } from '@/lib/auth';
import DemoSwitcher from '@/components/DemoSwitcher';
import { logout } from '@/app/entrar/actions';

const KICKER: Record<string, string> = {
  fila: 'Moderação',
  denuncias: 'Moderação',
  bairros: 'Cadastros auxiliares',
  equipe: 'Administração',
  auditoria: 'Transparência interna',
};

export default async function PanelShell({
  user,
  current,
  title,
  subtitle,
  children,
}: {
  user: User;
  current: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [c] = await sql`select
      (select count(*)::int from profiles where status = 'pending') as fila,
      (select count(*)::int from reports where resolved_at is null) as denuncias`;
  const items: { key: string; href: string; label: string; badge?: number; admin?: boolean }[] = [
    { key: 'fila', href: '/painel', label: 'Fila de análise', badge: c.fila },
    { key: 'denuncias', href: '/painel/denuncias', label: 'Denúncias', badge: c.denuncias },
    { key: 'bairros', href: '/painel/bairros', label: 'Bairros e linguagens' },
    { key: 'equipe', href: '/painel/equipe', label: 'Equipe e permissões', admin: true },
    { key: 'auditoria', href: '/painel/auditoria', label: 'Registro de auditoria' },
  ];
  const kicker = (KICKER[current] || 'Moderação').toUpperCase();
  const roleLabel = user.role === 'admin' ? 'Administrador' : 'Moderador';

  return (
    <>
      <a href="#conteudo" className="skip">
        Pular para o conteúdo
      </a>
      <DemoSwitcher />
      <div className="panel">
        <nav aria-label="Navegação do painel" className="panel-nav">
          <Link href="/painel" className="panel-brand">
            <FrancaMark size={36} />
            <span className="panel-brand-text">
              <span className="panel-brand-title">Painel da Cultura</span>
              <span className="panel-brand-sub">Prefeitura de Franca</span>
            </span>
          </Link>
          {items
            .filter((i) => !i.admin || user.role === 'admin')
            .map((i) => (
              <Link key={i.key} href={i.href} aria-current={current === i.key ? 'page' : undefined}>
                {i.label}
                {i.badge ? (
                  <span
                    className="badge"
                    style={i.key === 'denuncias' ? { background: 'var(--danger)' } : undefined}
                  >
                    {i.badge}
                  </span>
                ) : null}
              </Link>
            ))}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: '10px 0' }} />
          <Link href="/">Ver o site público</Link>
          <Link href="/dados-abertos/profissionais.csv">Exportar perfis (CSV)</Link>
          <Link href="/painel/inscritos-editais">Inscritos em editais (CSV)</Link>
        </nav>
        <div className="panel-main">
          <header className="panel-head">
            <div className="inner">
              <div className="stack" style={{ gap: 4 }}>
                <p className="kicker">{kicker}</p>
                <h1>{title}</h1>
                {subtitle && <span className="small muted">{subtitle}</span>}
              </div>
              <div className="row-sm center" style={{ gap: 12 }}>
                <span className="small muted">
                  {user.email} · {roleLabel}
                </span>
                <form action={logout}>
                  <button type="submit" className="btn btn-plain btn-sm">
                    Sair
                  </button>
                </form>
              </div>
            </div>
          </header>
          <main id="conteudo" className="panel-body">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}