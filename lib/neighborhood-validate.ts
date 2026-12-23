/** Validação de neighborhood_id antes de gravar no rascunho. */

export function parseNeighborhoodId(raw: unknown): number | null {
  const nb = Number(raw);
  return Number.isInteger(nb) && nb > 0 ? nb : null;
}

/**
 * Confere se o bairro existe. Evita FK 500 na aprovação (`publishDraft`).
 * `lookup` deve retornar true se o id existir em `neighborhoods`.
 */
export async function resolveNeighborhoodId(
  raw: unknown,
  lookup: (id: number) => Promise<boolean>,
): Promise<{ id: number | null; error?: 'neighborhood' }> {
  const id = parseNeighborhoodId(raw);
  if (id == null) return { id: null };
  if (!(await lookup(id))) return { id: null, error: 'neighborhood' };
  return { id };
}
