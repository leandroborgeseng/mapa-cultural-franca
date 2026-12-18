import Link from 'next/link';
import TextPage from '@/components/TextPage';

export default function NotFound() {
  return (
    <TextPage title="Página não encontrada">
      <p>O endereço pode estar errado, ou o perfil foi escondido ou excluído.</p>
      <Link href="/profissionais" className="btn" style={{ alignSelf: 'flex-start' }}>Ver profissionais</Link>
    </TextPage>
  );
}
