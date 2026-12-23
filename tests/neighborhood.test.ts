import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseNeighborhoodId, resolveNeighborhoodId } from '../lib/neighborhood-validate.ts';

describe('Validação de neighborhood_id', () => {
  const validIds = new Set([1, 2, 18]);
  const lookup = async (id: number) => validIds.has(id);

  it('parseia id positivo ou null', () => {
    assert.equal(parseNeighborhoodId('3'), 3);
    assert.equal(parseNeighborhoodId('0'), null);
    assert.equal(parseNeighborhoodId('-1'), null);
    assert.equal(parseNeighborhoodId('abc'), null);
    assert.equal(parseNeighborhoodId(''), null);
  });

  it('rejeita ID inexistente', async () => {
    const r = await resolveNeighborhoodId('99999', lookup);
    assert.equal(r.id, null);
    assert.equal(r.error, 'neighborhood');
  });

  it('aceita ID válido', async () => {
    const r = await resolveNeighborhoodId('18', lookup);
    assert.equal(r.id, 18);
    assert.equal(r.error, undefined);
  });

  it('aceita vazio como null sem erro', async () => {
    const r = await resolveNeighborhoodId('', lookup);
    assert.deepEqual(r, { id: null });
  });
});
