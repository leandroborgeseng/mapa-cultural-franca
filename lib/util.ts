export const APP_URL = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
export const DEMO_MODE = process.env.DEMO_MODE === 'true';
export const PRAZO = Number(process.env.PRAZO_ANALISE_DIAS || 5);

/** minúsculas e sem acentos, para busca */
export function normalize(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(s: string): string {
  return normalize(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'perfil';
}

export function initials(name: string): string {
  const parts = (name || '?').trim().split(/\s+/).filter((p) => !/^(de|da|do|dos|das|e)$/i.test(p));
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const PALETTE = ['#0B5BB0', '#8A4B00', '#146C43', '#5B3CB0', '#A3264F', '#0E6670'];
export function colorFor(key: string): string {
  let h = 0;
  for (const c of key || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function onlyDigits(s: string): string {
  return (s || '').replace(/\D/g, '');
}

export function validCPF(raw: string): boolean {
  const c = onlyDigits(raw);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(c[9]) && calc(10) === Number(c[10]);
}

export function validCNPJ(raw: string): boolean {
  const c = onlyDigits(raw);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * w[i];
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
}

export function maskDoc(raw: string): string {
  const c = onlyDigits(raw);
  if (c.length === 11) return `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**`;
  if (c.length === 14) return `**.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-**`;
  return c ? '***' : '';
}

export function fmtDate(d: Date | string | null | undefined, withTime = false): string {
  if (!d) return '';
  const dt = typeof d === 'string' ? new Date(d) : d;
  const opts: Intl.DateTimeFormatOptions = { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' };
  if (withTime) Object.assign(opts, { hour: '2-digit', minute: '2-digit' });
  return dt.toLocaleString('pt-BR', opts);
}

export function daysSince(d: Date | string | null | undefined): number {
  if (!d) return 0;
  const dt = typeof d === 'string' ? new Date(d) : d;
  return Math.floor((Date.now() - dt.getTime()) / 86400000);
}

export function fmtInt(n: number): string {
  return new Intl.NumberFormat('pt-BR').format(n);
}

/** Converte link do YouTube/Vimeo em endereço de incorporação; null se não reconhecer */
export function videoEmbed(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id: string | null = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host === 'youtube.com') {
      id = u.searchParams.get('v');
      if (!id) {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
        if (m) id = m[1];
      }
    } else if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const m = u.pathname.match(/(\d{5,})/);
      if (m) return `https://player.vimeo.com/video/${m[1]}`;
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch {}
  return null;
}

/** Simples limitador em memória (por processo). */
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    buckets.set(key, arr);
    return false;
  }
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) buckets.clear();
  return true;
}
