'use client';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { removePhoto, setPhotoRole } from '../actions';

type Props = { photos: string[]; avatar?: string | null; cover?: string | null; max: number };

export default function PhotoManager({ photos, avatar, cover, max }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [, start] = useTransition();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMsg(null);
    let sent = 0;
    for (const f of Array.from(files).slice(0, Math.max(0, max - photos.length))) {
      const fd = new FormData();
      fd.append('file', f);
      const r = await fetch('/api/fotos', { method: 'POST', body: fd });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setMsg(j.error || 'Falha ao enviar uma das fotos.');
        break;
      }
      sent++;
    }
    setBusy(false);
    if (input.current) input.current.value = '';
    if (sent) router.refresh();
  }

  const act = (fn: () => Promise<void>) => start(async () => { await fn(); router.refresh(); });

  return (
    <div className="stack">
      <div className="role-legend row-sm" style={{ gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="stack" style={{ gap: 6, alignItems: 'center', minWidth: 120 }}>
          <span
            aria-hidden="true"
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              border: '2px dashed var(--brand)',
              background: 'var(--brand-soft)',
              display: 'grid',
              placeItems: 'center',
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--brand-hover)',
            }}
          >
            Foto
          </span>
          <span className="xs muted" style={{ textAlign: 'center', maxWidth: 140 }}>
            Foto de perfil (círculo no cartão e no perfil)
          </span>
        </div>
        <div className="stack" style={{ gap: 6, alignItems: 'center', minWidth: 160 }}>
          <span
            aria-hidden="true"
            style={{
              width: 140,
              height: 48,
              borderRadius: 8,
              border: '2px dashed var(--off)',
              background: 'linear-gradient(90deg, var(--surface-2), var(--brand-soft))',
              display: 'grid',
              placeItems: 'center',
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--ink-2)',
            }}
          >
            Capa
          </span>
          <span className="xs muted" style={{ textAlign: 'center', maxWidth: 180 }}>
            Capa (faixa no topo do perfil e na prévia do cartão)
          </span>
        </div>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
        style={{ minHeight: 120, borderRadius: 10, background: 'var(--surface)', border: '2px dashed var(--off)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16, textAlign: 'center' }}
      >
        <label className="btn btn-outline" style={{ cursor: busy ? 'wait' : 'pointer' }}>
          {busy ? 'Enviando…' : 'Escolher fotos'}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="sr-only" disabled={busy || photos.length >= max} onChange={(e) => upload(e.target.files)} />
        </label>
        <span className="small muted">ou arraste as fotos para cá · até {max} fotos · JPG, PNG ou WebP · até 8 MB cada</span>
        <span className="xs muted">Removemos automaticamente dados ocultos das fotos, como a localização do GPS.</span>
      </div>
      {msg && <div className="err" role="alert">{msg}</div>}
      {photos.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
          {photos.map((id) => (
            <div key={id} className="stack" style={{ gap: 6, border: '1px solid var(--line)', borderRadius: 10, padding: 8, background: 'var(--surface)' }}>
              <div style={{ position: 'relative' }}>
                <img src={`/media/${id}_t.webp`} alt="" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 6 }} />
                <div className="row-sm" style={{ position: 'absolute', left: 6, bottom: 6, gap: 4 }}>
                  {avatar === id && (
                    <span className="chip" style={{ background: 'var(--surface)', boxShadow: 'var(--sh-sm)' }} title="Foto de perfil">
                      ● Perfil
                    </span>
                  )}
                  {cover === id && (
                    <span className="chip chip-purple" style={{ background: 'var(--surface)', boxShadow: 'var(--sh-sm)' }} title="Capa">
                      ▬ Capa
                    </span>
                  )}
                </div>
              </div>
              <div className="stack" style={{ gap: 2 }}>
                <button type="button" className="linkbtn xs" style={{ textAlign: 'left' }} onClick={() => act(() => setPhotoRole(id, 'avatar'))}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: '50%', border: '1.5px solid currentColor', display: 'inline-block' }} />
                    {avatar === id ? 'Deixar de usar como foto de perfil' : 'Usar como foto de perfil'}
                  </span>
                </button>
                <button type="button" className="linkbtn xs" style={{ textAlign: 'left' }} onClick={() => act(() => setPhotoRole(id, 'cover'))}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 22, height: 12, borderRadius: 2, border: '1.5px solid currentColor', display: 'inline-block' }} />
                    {cover === id ? 'Deixar de usar como capa' : 'Usar como capa'}
                  </span>
                </button>
                <button type="button" className="linkbtn xs" style={{ textAlign: 'left', color: 'var(--red)' }} onClick={() => { if (confirm('Remover esta foto?')) act(() => removePhoto(id)); }}>
                  Remover
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
