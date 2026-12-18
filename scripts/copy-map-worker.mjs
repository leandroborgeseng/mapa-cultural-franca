// A MapLibre 6 distribui o "worker" num arquivo separado; servimos uma cópia em /maplibre/
import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('public/maplibre', { recursive: true });
await copyFile('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs', 'public/maplibre/maplibre-gl-worker.mjs');
console.log('worker da MapLibre copiado para public/maplibre/');
