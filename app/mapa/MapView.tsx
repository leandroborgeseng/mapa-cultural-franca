'use client';
import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

type Point = { id: number; name: string; lat: number; lng: number; qtd: number; people: { name: string; slug: string; tagline: string | null }[] };

const TILES = process.env.NEXT_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, style: Partial<CSSStyleDeclaration> = {}) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  Object.assign(e.style, style);
  return e;
}

export default function MapView({ points, ling }: { points: Point[]; ling?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return;
    maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    const map = new maplibregl.Map({
      container: box.current,
      style: {
        version: 8,
        sources: { osm: { type: 'raster', tiles: [TILES], tileSize: 256, attribution: '© colaboradores do OpenStreetMap', maxzoom: 19 } },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      },
      center: [-47.4009, -20.5386],
      zoom: 12.3,
      cooperativeGestures: true,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    const max = Math.max(1, ...points.map((p) => p.qtd));
    for (const p of points.filter((x) => x.qtd > 0)) {
      const size = 30 + Math.round((p.qtd / max) * 26);
      const btn = el('button', { type: 'button', textContent: String(p.qtd) }, {
        width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: 'rgba(0,102,204,.92)', border: '3px solid #fff',
        color: '#fff', fontWeight: '700', fontSize: '13px', boxShadow: '0 1px 4px rgba(0,0,0,.3)', cursor: 'pointer', fontFamily: 'inherit',
      });
      btn.setAttribute('aria-label', `${p.name}: ${p.qtd} ${p.qtd === 1 ? 'perfil' : 'perfis'}`);
      const pop = el('div', {}, { display: 'flex', flexDirection: 'column', gap: '8px' });
      const head = el('div', {}, { display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'baseline' });
      head.append(el('strong', { textContent: p.name }, { fontSize: '16px', color: '#0F1B2D' }), el('span', { textContent: `${p.qtd} ${p.qtd === 1 ? 'perfil' : 'perfis'}` }, { fontSize: '13px', color: '#5B6B82' }));
      pop.append(head);
      for (const person of p.people.slice(0, 5)) {
        const a = el('a', { href: `/p/${person.slug}` }, { display: 'flex', flexDirection: 'column', textDecoration: 'none', color: '#0F1B2D', lineHeight: '1.3' });
        a.append(el('span', { textContent: person.name }, { fontWeight: '600', fontSize: '14px' }));
        if (person.tagline) a.append(el('span', { textContent: person.tagline }, { fontSize: '12px', color: '#5B6B82' }));
        pop.append(a);
      }
      pop.append(el('a', { href: `/profissionais?bairro=${p.id}${ling ? `&ling=${ling}` : ''}`, textContent: p.qtd > 5 ? `Ver os ${p.qtd} de ${p.name}` : 'Ver na lista' }, {
        display: 'block', textAlign: 'center', padding: '8px 12px', borderRadius: '8px', background: '#0066CC', color: '#fff', fontWeight: '600', fontSize: '14px', textDecoration: 'none',
      }));
      new maplibregl.Marker({ element: btn }).setLngLat([p.lng, p.lat]).setPopup(new maplibregl.Popup({ offset: size / 2 + 4, maxWidth: '300px' }).setDOMContent(pop)).addTo(map);
    }
    return () => map.remove();
  }, [points, ling]);

  return <div ref={box} style={{ width: '100%', height: '100%', minHeight: 560 }} role="region" aria-label="Mapa de Franca com a quantidade de profissionais por bairro" />;
}
