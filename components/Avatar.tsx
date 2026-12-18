import { colorFor, initials } from '@/lib/util';

export default function Avatar({ name, photo, size = 56, seed }: { name: string; photo?: string | null; size?: number; seed?: string }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: colorFor(seed || name), fontSize: Math.round(size * 0.34) }} aria-hidden="true">
      {photo ? <img src={`/media/${photo}_t.webp`} alt="" /> : initials(name)}
    </span>
  );
}
