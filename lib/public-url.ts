/** Hosts internos do processo (nunca usar em redirects/links públicos). */
const INTERNAL_HOST = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|::1)(:\d+)?$/i;

export function isInternalHost(host: string): boolean {
  const h = (host || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  return INTERNAL_HOST.test(h);
}

function originFromConfigured(raw?: string | null): string | null {
  const v = (raw || '').trim().replace(/\/$/, '');
  if (!v) return null;
  try {
    const u = new URL(v);
    if (!u.protocol.startsWith('http')) return null;
    if (isInternalHost(u.hostname)) return null;
    return u.origin;
  } catch {
    return null;
  }
}

function originFromForwarded(host?: string | null, proto?: string | null): string | null {
  const h = (host || '').split(',')[0]?.trim();
  if (!h || isInternalHost(h.split(':')[0] || h)) return null;
  const p = ((proto || 'https').split(',')[0]?.trim() || 'https').replace(/:$/, '');
  const scheme = p === 'http' || p === 'https' ? p : 'https';
  return `${scheme}://${h}`.replace(/\/$/, '');
}

export type PublicOriginInput = {
  /** Preferência: APP_URL / SITE_URL já configurados */
  configured?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
  /** Último recurso só em desenvolvimento (pode ser localhost) */
  allowInternalConfigured?: boolean;
};

/**
 * Origem pública para redirects, e-mails, robots e sitemap.
 * Ordem: variável configurada (não interna) → headers do proxy → configurada mesmo se local (dev).
 * Nunca usa o host interno do request (0.0.0.0 / localhost do bind).
 */
export function resolvePublicOrigin(input: PublicOriginInput = {}): string {
  const configured =
    input.configured ??
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    '';

  const fromEnv = originFromConfigured(configured);
  if (fromEnv) return fromEnv;

  const fromFwd = originFromForwarded(input.forwardedHost, input.forwardedProto);
  if (fromFwd) return fromFwd;

  if (input.allowInternalConfigured !== false) {
    const raw = (configured || 'http://localhost:3000').replace(/\/$/, '');
    try {
      return new URL(raw).origin;
    } catch {
      return 'http://localhost:3000';
    }
  }

  throw new Error('URL pública não configurada (defina APP_URL ou headers X-Forwarded-*)');
}

/** Monta URL absoluta a partir de um caminho (/foo) e da origem pública. */
export function absoluteUrl(path: string, origin: string): string {
  const base = origin.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

/** Lê headers de proxy de um Request ou Headers. */
export function forwardedFrom(headersLike: Headers | { get(name: string): string | null }): {
  forwardedHost: string | null;
  forwardedProto: string | null;
} {
  return {
    forwardedHost: headersLike.get('x-forwarded-host') || headersLike.get('host'),
    forwardedProto: headersLike.get('x-forwarded-proto'),
  };
}
