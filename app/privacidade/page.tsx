import type { Metadata } from 'next';
import TextPage from '@/components/TextPage';

export const metadata: Metadata = { title: 'Política de privacidade' };

export default function Privacidade() {
  return (
    <TextPage title="Política de privacidade" draft>
      <h2>Quem trata os dados</h2>
      <p>Prefeitura Municipal de Franca, por meio da Secretaria Municipal de Cultura (controladora). Encarregado de dados (DPO): [NOME E CONTATO DO ENCARREGADO].</p>
      <h2>Quais dados coletamos e por quê</h2>
      <ul style={{ margin: 0, paddingLeft: 20 }}>
        <li><strong>E-mail:</strong> para o acesso por link e para avisar o resultado da análise.</li>
        <li><strong>Nome completo e CPF/CNPJ:</strong> para confirmar a identidade e evitar cadastros duplicados. Não são publicados.</li>
        <li><strong>Nome artístico, linguagens, bairro, textos, fotos, vídeo e contatos marcados como públicos:</strong> para divulgação no site, com o seu consentimento.</li>
        <li><strong>Contagem de visitas e de cliques no WhatsApp:</strong> números agregados, mostrados só para você.</li>
      </ul>
      <h2>Base legal</h2>
      <p>Consentimento do titular (art. 7º, I, da LGPD) para a publicação e execução de política pública de cultura (art. 7º, III) para a gestão do cadastro.</p>
      <h2>O que não fazemos</h2>
      <p>Não pedimos nem publicamos endereço residencial: no mapa aparece apenas o bairro. Removemos automaticamente dados ocultos das fotos, como a localização do GPS. Não vendemos nem compartilhamos dados com terceiros. Os dados abertos trazem apenas informações que já são públicas no site, sem contatos.</p>
      <h2>Seus direitos</h2>
      <p>Em “Minha área › Meus dados” você pode baixar todos os seus dados, esconder seu perfil e excluir sua conta. Para outras solicitações, fale com o encarregado de dados.</p>
      <h2>Por quanto tempo</h2>
      <p>Enquanto o cadastro estiver ativo. Ao excluir a conta, apagamos cadastro, fotos e perfil; mantemos apenas o registro de que a exclusão ocorreu.</p>
    </TextPage>
  );
}
