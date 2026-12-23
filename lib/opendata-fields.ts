/** Campos públicos dos dados abertos — nunca incluir privados. */
export const OPEN_DATA_FIELDS = [
  'nome',
  'tipo',
  'linguagens',
  'bairro',
  'oferece',
  'no_mapa_desde',
  'atualizado_em',
  'url',
] as const;

export type OpenDataField = (typeof OPEN_DATA_FIELDS)[number];

/** Chaves que nunca devem aparecer na exportação pública. */
export const FORBIDDEN_OPEN_DATA_KEYS = [
  'email',
  'e-mail',
  'telefone',
  'phone',
  'whatsapp',
  'doc',
  'cpf',
  'cnpj',
  'legal_name',
  'nome_completo',
  'private',
  'contacts',
  'newsletter',
] as const;

export function assertOpenDataRowSafe(row: Record<string, unknown>): string[] {
  const keys = Object.keys(row);
  const unexpected = keys.filter((k) => !(OPEN_DATA_FIELDS as readonly string[]).includes(k));
  const forbidden = keys.filter((k) =>
    (FORBIDDEN_OPEN_DATA_KEYS as readonly string[]).includes(k.toLowerCase() as (typeof FORBIDDEN_OPEN_DATA_KEYS)[number]),
  );
  return [...new Set([...unexpected, ...forbidden])];
}
