import type { Metadata } from 'next';
import TextPage from '@/components/TextPage';

export const metadata: Metadata = { title: 'Dados abertos' };

export default function DadosAbertos() {
  return (
    <TextPage title="Dados abertos" current="dados">
      <p>Os dados públicos dos perfis aprovados podem ser baixados livremente para pesquisa, planejamento de políticas culturais e jornalismo.</p>
      <p>Os arquivos trazem apenas o que já é público no site: nome artístico, tipo, linguagens, bairro, o que oferece e o link do perfil. Contatos, nome completo e documentos não fazem parte dos arquivos.</p>
      <div className="row-sm">
        <a className="btn btn-outline" href="/dados-abertos/profissionais.csv">Baixar CSV</a>
        <a className="btn btn-outline" href="/dados-abertos/profissionais.json">Baixar JSON</a>
      </div>
      <p className="small muted">Atualizados em tempo real. Licença sugerida: CC BY 4.0, citando “Mapa Cultural de Franca, Prefeitura Municipal de Franca”.</p>
    </TextPage>
  );
}
