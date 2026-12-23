import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCsv, escapeCsvCell } from '../lib/csv.ts';
import { auditFilterBounds, parseAuditDate } from '../lib/audit-query.ts';

describe('CSV — escape e injection', () => {
  it('escapa vírgulas e aspas', () => {
    assert.equal(escapeCsvCell('a,b'), '"a,b"');
    assert.equal(escapeCsvCell('diz "oi"'), '"diz ""oi"""');
  });

  it('protege contra CSV injection (= + - @)', () => {
    assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
    assert.equal(escapeCsvCell('-2+3'), "'-2+3");
    assert.equal(escapeCsvCell('@sum'), "'@sum");
    assert.ok(buildCsv(['x'], [{ x: '=1+1' }]).includes("'=1+1"));
  });

  it('usa BOM UTF-8 e CRLF', () => {
    const csv = buildCsv(['email', 'nome'], [{ email: 'zzteste@aion.local', nome: 'ZZTESTE' }]);
    assert.equal(csv.charCodeAt(0), 0xfeff);
    assert.ok(csv.includes('\r\n'));
    assert.ok(csv.includes('zzteste@aion.local'));
  });
});

describe('Auditoria — filtros de/até', () => {
  it('aceita datas ISO e rejeita inválidas', () => {
    assert.equal(parseAuditDate('2026-01-15'), '2026-01-15');
    assert.equal(parseAuditDate('15/01/2026'), null);
    assert.equal(parseAuditDate(''), null);
  });

  it('normaliza de/até', () => {
    const f = auditFilterBounds({ de: '2026-03-01', ate: '2026-03-31' });
    assert.deepEqual(f, { de: '2026-03-01', ate: '2026-03-31' });
  });
});
