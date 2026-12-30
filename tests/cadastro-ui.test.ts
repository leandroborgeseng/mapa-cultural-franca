import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BIO_MIN,
  bioCounterLabel,
  cadastroCtaHref,
  cadastroCtaLabel,
  formatDraftSavedAt,
  isPendingReadOnly,
  LANG_LIMIT,
  LANG_LIMIT_MSG,
  languageLimitReached,
  maskDocInput,
  PENDING_READONLY_HREF,
  pendingReadonlyRedirect,
  validateDocInput,
} from '../lib/cadastro-ui.ts';

describe('CTA cadastro por status', () => {
  it('Em análise → Ver o que enviei', () => {
    assert.equal(cadastroCtaLabel('pending'), 'Ver o que enviei');
    assert.equal(cadastroCtaHref('pending'), '/minha-area/cadastro?etapa=5&leitura=1');
  });

  it('Ajuste / devolvido → Editar cadastro', () => {
    assert.equal(cadastroCtaLabel('changes_requested'), 'Editar cadastro');
    assert.equal(cadastroCtaLabel('rejected'), 'Editar cadastro');
    assert.equal(cadastroCtaHref('changes_requested'), '/minha-area/cadastro?etapa=1');
  });

  it('Rascunho e publicado mantêm rótulos esperados', () => {
    assert.equal(cadastroCtaLabel('draft'), 'Continuar cadastro');
    assert.equal(cadastroCtaLabel('approved', true), 'Editar perfil');
  });
});

describe('Limite de 3 linguagens', () => {
  it('atinge o limite em 3 e expõe o aviso', () => {
    assert.equal(languageLimitReached(2), false);
    assert.equal(languageLimitReached(3), true);
    assert.equal(languageLimitReached(LANG_LIMIT), true);
    assert.match(LANG_LIMIT_MSG, /3 linguagens/i);
  });
});

describe('Máscara e validação CPF/CNPJ', () => {
  it('aplica máscara de CPF e CNPJ ao digitar', () => {
    assert.equal(maskDocInput('39053344705'), '390.533.447-05');
    assert.equal(maskDocInput('11222333000181'), '11.222.333/0001-81');
  });

  it('valida dígitos verificadores', () => {
    assert.equal(validateDocInput('390.533.447-05').ok, true);
    assert.equal(validateDocInput('111.111.111-11').ok, false);
    assert.equal(validateDocInput('11.222.333/0001-81').ok, true);
    assert.equal(validateDocInput('11.222.333/0001-00').ok, false);
    assert.equal(validateDocInput('123').ok, false);
  });
});

describe('Contador de bio (80 mínimos)', () => {
  it('mostra progresso e atingimento do mínimo', () => {
    assert.equal(bioCounterLabel(12), `12 de ${BIO_MIN} mínimos`);
    assert.equal(bioCounterLabel(80), `80 caracteres · mínimo de ${BIO_MIN} atingido`);
    assert.equal(bioCounterLabel(100), `100 caracteres · mínimo de ${BIO_MIN} atingido`);
  });
});

describe('Rascunho salvo às HH:MM', () => {
  it('formata horário em America/Sao_Paulo', () => {
    // 2024-06-15T18:05:00Z = 15:05 em São Paulo (UTC-3)
    const label = formatDraftSavedAt('2024-06-15T18:05:00.000Z');
    assert.equal(label, 'Rascunho salvo às 15:05');
    assert.match(formatDraftSavedAt(new Date()), /^Rascunho salvo às \d{2}:\d{2}$/);
  });
});

describe('Edição bloqueada em análise', () => {
  it('só pending força leitura; draft/ajuste/recusado continuam editáveis', () => {
    assert.equal(isPendingReadOnly('pending'), true);
    assert.equal(isPendingReadOnly('draft'), false);
    assert.equal(isPendingReadOnly('changes_requested'), false);
    assert.equal(isPendingReadOnly('rejected'), false);
    assert.equal(isPendingReadOnly('approved'), false);
    assert.equal(PENDING_READONLY_HREF, '/minha-area/cadastro?etapa=5&leitura=1');
    assert.equal(pendingReadonlyRedirect({ aviso: true }), '/minha-area/cadastro?etapa=5&leitura=1&aviso=em_analise');
  });
});
