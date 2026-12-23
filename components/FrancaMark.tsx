import Image from 'next/image';

type FrancaMarkProps = {
  size?: number;
  className?: string;
};

/** Cata-vento da Prefeitura de Franca (proporção 558×844). */
export default function FrancaMark({ size = 40, className }: FrancaMarkProps) {
  const width = Math.round((size * 558) / 844);
  return (
    <Image
      src="/brand/franca-mark.png"
      alt="Prefeitura de Franca"
      width={width}
      height={size}
      className={className}
      priority
    />
  );
}