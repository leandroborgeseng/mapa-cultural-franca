import type { Metadata } from 'next';
import TextPage from '@/components/TextPage';

export const metadata: Metadata = { title: 'Termos de uso' };

export default function Termos() {
  return (
    <TextPage title="Termos de uso" draft>
      <h2>1. O que é o Mapa Cultural</h2>
      <p>Serviço gratuito da Prefeitura Municipal de Franca, gerido pela Secretaria Municipal de Cultura, para divulgar profissionais e grupos que atuam na cultura do município.</p>
      <h2>2. Cadastro e aprovação</h2>
      <p>Todo cadastro e toda alteração passam por análise da Secretaria antes de serem publicados. A Secretaria pode pedir ajustes, recusar cadastros que não se enquadrem no objetivo do Mapa e ocultar perfis com informações falsas, ofensivas ou com uso indevido de imagens.</p>
      <h2>3. Responsabilidade pelo conteúdo</h2>
      <p>Quem se cadastra declara que as informações são verdadeiras e que tem direito de uso das imagens e vídeos enviados, inclusive autorização das pessoas que aparecem neles.</p>
      <h2>4. Contratações</h2>
      <p>O Mapa apenas divulga contatos. A Prefeitura não intermedeia, não garante e não se responsabiliza por negociações e contratações entre usuários e profissionais.</p>
      <h2>5. Proibições</h2>
      <p>Não é permitido publicar propaganda político-partidária, conteúdo discriminatório, ofensivo, ilegal ou que viole direitos de terceiros.</p>
      <h2>6. Exclusão</h2>
      <p>Você pode esconder ou excluir seu perfil a qualquer momento em “Minha área › Meus dados”.</p>
    </TextPage>
  );
}
