import Link from 'next/link';
import Avatar from './Avatar';
import type { PubCard } from '@/lib/public';
import { kindShort } from '@/lib/options';

export default function ProfileCard({ p }: { p: PubCard }) {
  return (
    <Link href={`/p/${p.slug}`} className="pcard" style={{ padding: 0, overflow: 'hidden' }}>
      {p.d.cover ? (
        <img src={`/media/${p.d.cover}_t.webp`} alt="" style={{ width: '100%', height: 72, objectFit: 'cover', display: 'block' }} />
      ) : null}
      <div className="stack" style={{ gap: 10, padding: 16 }}>
        <div className="who">
          <Avatar name={p.name} photo={p.d.avatar} seed={p.id} />
          <span className="stack" style={{ gap: 0, minWidth: 0 }}>
            <span className="nm">{p.name}</span>
            <span className="xs muted">
              {kindShort(p.kind)}
              {p.bairro ? ` · ${p.bairro}` : ''}
            </span>
          </span>
        </div>
        {p.d.tagline && <span className="bio">{p.d.tagline}</span>}
        <div className="row-sm" style={{ gap: 6 }}>
          {p.langs.slice(0, 3).map((l) => (
            <span key={l} className="chip">{l}</span>
          ))}
          {p.offers.includes('contratacao') && <span className="chip chip-green">Aceita contratação</span>}
          {p.is_example && <span className="chip chip-amber">Exemplo</span>}
        </div>
      </div>
    </Link>
  );
}
