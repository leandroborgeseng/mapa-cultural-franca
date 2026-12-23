import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCsv, csvAttachmentHeaders, escapeCsvCell } from '../lib/csv.ts';

describe('CSV inscritos em editais (newsletter)', () => {
  it('monta CSV com BOM, injection-safe e headers corretos', () => {
    const rows = [
      {
        email: 'inscrito.zzteste@aion.local',
        nome_artistico: '=Hack',
        nome_completo: 'ZZTESTE Silva',
        status: 'approved',
        enviado_em: '2026-01-01T00:00:00.000Z',
        atualizado_em: '2026-01-02T00:00:00.000Z',
      },
    ];
    const cols = ['email', 'nome_artistico', 'nome_completo', 'status', 'enviado_em', 'atualizado_em'];
    const csv = buildCsv(cols, rows);
    assert.equal(csv.charCodeAt(0), 0xfeff);
    assert.ok(csv.includes(escapeCsvCell('=Hack')));
    assert.ok(csv.includes("'=Hack") || csv.includes("\"'=Hack\""));
    const headers = csvAttachmentHeaders('inscritos-editais.csv') as Record<string, string>;
    assert.equal(headers['Content-Disposition'], 'attachment; filename="inscritos-editais.csv"');
    assert.equal(headers['Cache-Control'], 'no-store');
  });
});

describe('CSV auditoria com filtro', () => {
  it('exporta linhas filtradas com proteção', () => {
    const rows = [
      {
        quando: '2026-03-10T12:00:00.000Z',
        quem: 'admin.demo@franca.sp.gov.br',
        acao: '+permissão',
        perfil: 'ZZTESTE',
        profile_id: '',
        detalhe: '@x',
      },
    ];
    const csv = buildCsv(['quando', 'quem', 'acao', 'perfil', 'profile_id', 'detalhe'], rows);
    assert.ok(csv.includes("'+permissão") || csv.includes("\"'+permissão\""));
    assert.ok(csv.includes("'@x") || csv.includes("\"'@x\""));
    const headers = csvAttachmentHeaders('auditoria.csv') as Record<string, string>;
    assert.equal(headers['Cache-Control'], 'no-store');
  });
});
