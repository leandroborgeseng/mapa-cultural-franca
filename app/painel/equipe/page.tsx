import type { Metadata } from 'next';
import PanelShell from '@/components/PanelShell';
import { requireAdmin } from '@/lib/auth';
import { sql } from '@/lib/db';
import { fmtDate } from '@/lib/util';
import { setRole } from '../actions';

export const metadata: Metadata = { title: 'Equipe', robots: { index: false } };

export default async function Equipe({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireAdmin();
  const team = await sql`select email, role, last_login_at from users where role in ('moderator','admin') order by role, email`;
  return (
    <PanelShell user={user} current="equipe" title="Equipe e permissões" subtitle="Quem pode analisar cadastros">
      {sp.ok && <div className="ok" role="status">Permissão atualizada. A pessoa entra pelo próprio e-mail, em “Entrar”.</div>}
      {sp.erro === 'self' && <div className="err">Você não pode tirar a sua própria permissão de administrador.</div>}
      {sp.erro === '1' && <div className="err">Confira o e-mail e a permissão.</div>}
      <section className="card stack">
        <div className="tablebox">
          <table className="t" style={{ minWidth: 520 }}>
            <thead><tr><th scope="col">E-mail</th><th scope="col">Permissão</th><th scope="col">Último acesso</th></tr></thead>
            <tbody>
              {team.map((t) => (
                <tr key={t.email as string}><td>{t.email as string}</td><td>{t.role === 'admin' ? 'Administrador' : 'Moderador'}</td><td>{t.last_login_at ? fmtDate(t.last_login_at as Date, true) : 'nunca entrou'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={setRole} className="row-sm" style={{ alignItems: 'flex-end' }}>
          <label className="f" style={{ flex: '2 1 260px' }}>E-mail<input className="input" name="email" type="email" required /></label>
          <label className="f" style={{ flex: '1 1 180px' }}>Permissão
            <select className="input" name="role" defaultValue="moderator">
              <option value="moderator">Moderador</option>
              <option value="admin">Administrador</option>
              <option value="user">Remover do painel</option>
            </select>
          </label>
          <button className="btn btn-sm">Salvar</button>
        </form>
        <span className="xs muted">Moderadores analisam cadastros, denúncias e bairros. Administradores também gerenciam a equipe.</span>
      </section>
    </PanelShell>
  );
}
