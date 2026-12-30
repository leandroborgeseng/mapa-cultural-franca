/** Helpers de UX do cadastro (puros, sem I/O — testáveis no node:test). */

function onlyDigits(s: string): string {
  return (s || '').replace(/\D/g, '');
}

function validCPF(raw: string): boolean {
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

function validCNPJ(raw: string): boolean {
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

/** Rótulo do CTA principal de cadastro na Minha Área, conforme status. */
export function cadastroCtaLabel(status: string, published?: boolean | null): string {
  if (status === 'pending') return 'Ver o que enviei';
  if (status === 'changes_requested' || status === 'rejected') return 'Editar cadastro';
  if (published) return 'Editar perfil';
  return 'Continuar cadastro';
}

export function cadastroCtaHref(status: string): string {
  if (status === 'pending') return '/minha-area/cadastro?etapa=5&leitura=1';
  return '/minha-area/cadastro?etapa=1';
}

/** Máscara de digitação CPF (11) / CNPJ (14). */
export function maskDocInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function validateDocInput(raw: string): { ok: boolean; message: string | null } {
  const d = onlyDigits(raw);
  if (!d) return { ok: false, message: 'Informe o CPF ou CNPJ.' };
  if (d.length < 11) return { ok: false, message: 'CPF incompleto.' };
  if (d.length === 11) {
    return validCPF(d) ? { ok: true, message: null } : { ok: false, message: 'CPF inválido. Confira os dígitos.' };
  }
  if (d.length < 14) return { ok: false, message: 'CNPJ incompleto.' };
  if (d.length === 14) {
    return validCNPJ(d) ? { ok: true, message: null } : { ok: false, message: 'CNPJ inválido. Confira os dígitos.' };
  }
  return { ok: false, message: 'Documento inválido.' };
}

export const BIO_MIN = 80;

/** Contador dinâmico "X de 80 mínimos". */
export function bioCounterLabel(length: number, min = BIO_MIN): string {
  if (length >= min) return `${length} caracteres · mínimo de ${min} atingido`;
  return `${length} de ${min} mínimos`;
}

/** "Rascunho salvo às HH:MM" em America/Sao_Paulo. */
export function formatDraftSavedAt(date: Date | string | number = new Date()): string {
  const dt = typeof date === 'object' && date instanceof Date ? date : new Date(date);
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `Rascunho salvo às ${hour}:${minute}`;
}

export const LANG_LIMIT = 3;
export const LANG_LIMIT_MSG = 'Você já escolheu 3 linguagens. Desmarque uma para trocar.';

export function languageLimitReached(selectedCount: number, limit = LANG_LIMIT): boolean {
  return selectedCount >= limit;
}

/** Em análise: só revisão somente leitura (sem editar). */
export const PENDING_READONLY_HREF = '/minha-area/cadastro?etapa=5&leitura=1';

export function isPendingReadOnly(status: string): boolean {
  return status === 'pending';
}

/** Destino seguro quando alguém tenta editar/salvar com status Em análise. */
export function pendingReadonlyRedirect(extra?: { aviso?: boolean }): string {
  const base = PENDING_READONLY_HREF;
  return extra?.aviso ? `${base}&aviso=em_analise` : base;
}
