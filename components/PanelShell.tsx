import Link from 'next/link';
import { sql } from '@/lib/db';
import type { User } from '@/lib/auth';
import { DEMO_MODE } from '@/lib/util';

export default async function PanelShell({ user, current, title, subtitle, children }: { user: User; current: string; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode }) {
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
  return (
    <>
      <a href="#conteudo" className="skip">Pular para o conteúdo</a>
      {DEMO_MODE && <div className="demo-bar">Ambiente de demonstração</div>}
      <div className="panel">
        <nav aria-label="Navegação do painel" className="panel-nav">
          <Link href="/painel" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 0, padding: '0 8px 16px', border: 0 }}>
            <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)' }}>Prefeitura de Franca</span>
            <span style={{ fontSize: 18, fontWeight: 700 }}>Painel da Cultura</span>
          </Link>
          {items.filter((i) => !i.admin || user.role === 'admin').map((i) => (
            <Link key={i.key} href={i.href} aria-current={current === i.key ? 'page' : undefined}>
              {i.label}
              {i.badge ? <span className="badge" style={i.key === 'denuncias' ? { background: 'var(--red)' } : undefined}>{i.badge}</span> : null}
            </Link>
          ))}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: '10px 0' }} />
          <Link href="/">Ver o site público</Link>
          <Link href="/dados-abertos/profissionais.csv">Exportar perfis (CSV)</Link>
        </nav>
        <div className="panel-main">
          <header className="panel-head">
            <div className="inner">
              <div className="stack" style={{ gap: 0 }}>
                <h1 style={{ fontSize: 24 }}>{title}</h1>
                {subtitle && <span className="small muted">{subtitle}</span>}
              </div>
              <span className="small">{user.email} · {user.role === 'admin' ? 'Administrador' : 'Moderador'}</span>
            </div>
          </header>
          <main id="conteudo" className="panel-body">{children}</main>
        </div>
      </div>
    </>
  );
}
