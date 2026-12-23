import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { logout, logoutToEntrar } from '@/app/entrar/actions';
import { DEMO_MODE } from '@/lib/util';

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrador',
  moderator: 'Moderador',
  user: 'Artista / cidadão',
};

export default async function DemoSwitcher() {
  if (!DEMO_MODE) return null;
  const user = await getUser();
  return (
    <div className="demo-bar row-sm center" style={{ justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
      <span>Ambiente de demonstração — os dados podem ser apagados a qualquer momento.</span>
      {user ? (
        <>
          <span className="small">
            <strong>{user.email}</strong>
            {' · '}
            {ROLE_LABEL[user.role] || user.role}
          </span>
          <form action={logoutToEntrar} style={{ display: 'inline' }}>
            <button type="submit" className="linkbtn" style={{ fontSize: 14, fontWeight: 700, color: 'inherit' }}>
              Trocar perfil
            </button>
          </form>
          <form action={logout} style={{ display: 'inline' }}>
            <button type="submit" className="linkbtn" style={{ fontSize: 14, fontWeight: 700, color: 'inherit' }}>
              Sair
            </button>
          </form>
        </>
      ) : (
        <Link href="/entrar" className="small" style={{ fontWeight: 700, color: 'inherit' }}>
          Entrar no ambiente de testes
        </Link>
      )}
    </div>
  );
}