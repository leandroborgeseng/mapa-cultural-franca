import type { Metadata } from 'next';
import Link from 'next/link';
import TextPage from '@/components/TextPage';
import { PRAZO } from '@/lib/util';

export const metadata: Metadata = { title: 'Como funciona' };

export default function ComoFunciona() {
  return (
    <TextPage title="Como funciona" current="como">
      <h2>Para quem é</h2>
      <p>Para artistas, grupos, técnicos, produtores, artesãos, mestres e mestras da cultura popular que atuam em Franca. O cadastro é gratuito.</p>
      <h2>Passo a passo</h2>
      <ol style={{ margin: 0, paddingLeft: 20 }} className="stack">
        <li><strong>Entre com seu e-mail.</strong> Enviamos um link de acesso, sem senha.</li>
        <li><strong>Preencha o cadastro em 5 etapas:</strong> quem você é, o que faz, fotos e vídeo, contatos e revisão.</li>
        <li><strong>A Secretaria de Cultura analisa</strong> em até {PRAZO} dias úteis. Ela pode aprovar, pedir um ajuste ou, se o cadastro não se encaixar no Mapa, recusar com o motivo.</li>
        <li><strong>Seu perfil vai ao ar</strong> na busca e no mapa, com link próprio e QR code para divulgar.</li>
      </ol>
      <h2>E se eu quiser mudar algo depois?</h2>
      <p>Você pode editar quando quiser. A alteração passa por nova análise, mas a versão aprovada continua no ar até lá.</p>
      <h2>Privacidade</h2>
      <p>Você escolhe quais contatos ficam públicos. Nome completo e CPF/CNPJ servem só para a Secretaria confirmar a identidade e nunca aparecem no site. No mapa aparece apenas o bairro. Você pode baixar seus dados, esconder ou excluir seu perfil a qualquer momento em <Link href="/minha-area/dados">Meus dados</Link>.</p>
      <Link href="/entrar?cadastro=1" className="btn" style={{ alignSelf: 'flex-start' }}>Fazer meu cadastro</Link>
    </TextPage>
  );
}
