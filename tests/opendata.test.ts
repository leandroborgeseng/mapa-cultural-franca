import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  OPEN_DATA_FIELDS,
  FORBIDDEN_OPEN_DATA_KEYS,
  assertOpenDataRowSafe,
} from '../lib/opendata-fields.ts';

describe('Dados abertos — sem campos privados', () => {
  it('lista só campos públicos', () => {
    assert.deepEqual([...OPEN_DATA_FIELDS], [
      'nome',
      'tipo',
      'linguagens',
      'bairro',
      'oferece',
      'no_mapa_desde',
      'atualizado_em',
      'url',
    ]);
  });

  it('rejeita linha com e-mail, telefone ou documento', () => {
    const bad = {
      nome: 'ZZTESTE',
      tipo: 'Artista/profissional',
      linguagens: 'Música',
      bairro: 'Centro',
      oferece: '',
      no_mapa_desde: '2026-01-01',
      atualizado_em: '2026-01-01',
      url: 'http://localhost/p/zzteste',
      email: 'zzteste@aion.local',
      cpf: '000',
    };
    const issues = assertOpenDataRowSafe(bad);
    assert.ok(issues.includes('email'));
    assert.ok(issues.includes('cpf'));
  });

  it('aceita linha pública limpa', () => {
    const row = Object.fromEntries(OPEN_DATA_FIELDS.map((k) => [k, 'ZZTESTE']));
    assert.deepEqual(assertOpenDataRowSafe(row), []);
  });

  it('lista de chaves proibidas cobre privacidade', () => {
    for (const k of ['email', 'telefone', 'doc', 'cpf', 'cnpj', 'newsletter']) {
      assert.ok((FORBIDDEN_OPEN_DATA_KEYS as readonly string[]).includes(k));
    }
  });
});
