import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="inner">
        <div className="stack" style={{ gap: 4 }}>
          <span className="h" style={{ fontSize: 16 }}>Mapa Cultural de Franca</span>
          <span>Prefeitura Municipal de Franca</span>
          <span>Secretaria Municipal de Cultura</span>
        </div>
        <div className="stack" style={{ gap: 4 }}>
          <span className="h">Transparência</span>
          <Link href="/dados-abertos">Dados abertos (CSV e JSON)</Link>
          <Link href="/privacidade">Política de privacidade (LGPD)</Link>
          <Link href="/termos">Termos de uso</Link>
        </div>
        <div className="stack" style={{ gap: 4 }}>
          <span className="h">Participe</span>
          <Link href="/entrar?cadastro=1">Cadastre seu trabalho</Link>
          <Link href="/como-funciona">Como funciona a aprovação</Link>
          <Link href="/minha-area">Minha área</Link>
        </div>
      </div>
    </footer>
  );
}
