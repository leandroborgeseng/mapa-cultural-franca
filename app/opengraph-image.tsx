import { ImageResponse } from 'next/og';

export const alt = 'Mapa Cultural de Franca — Prefeitura de Franca';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** OpenGraph padrão (1200×630) no padrão visual PMF (#0066CC). */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          background: 'linear-gradient(135deg, #0066CC 0%, #1E7BD6 55%, #005BB5 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
              fontWeight: 700,
            }}
          >
            ✶
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 22, opacity: 0.9, letterSpacing: 1, textTransform: 'uppercase' }}>
              Prefeitura de Franca
            </span>
            <span style={{ fontSize: 18, opacity: 0.8 }}>Secretaria Municipal de Cultura</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}>
            Mapa Cultural de Franca
          </div>
          <div style={{ fontSize: 28, opacity: 0.92, maxWidth: 860, lineHeight: 1.35 }}>
            Profissionais, grupos e linguagens da cultura de Franca/SP
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
