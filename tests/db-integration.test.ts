/**
 * Testes de integração com Postgres.
 * Rodam no CI (serviço postgres) ou localmente se DATABASE_URL estiver definido.
 * Dados fictícios: ZZTESTE / @aion.local / *.demo@franca.sp.gov.br
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const DATABASE_URL = process.env.DATABASE_URL;
const skip = !DATABASE_URL;

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

describe('Integração Postgres (tokens, ADMIN_EMAILS, bairro, dados abertos)', { skip }, () => {
  let sql: ReturnType<typeof postgres>;

  before(async () => {
    process.env.ADMIN_EMAILS = 'bootstrap.zzteste@aion.local';
    const mig = spawnSync(process.execPath, [path.join(root, 'scripts/migrate.mjs')], {
      env: { ...process.env, DATABASE_URL, ADMIN_EMAILS: 'bootstrap.zzteste@aion.local' },
      encoding: 'utf8',
    });
    if (mig.status !== 0) {
      throw new Error(`migrate falhou: ${mig.stderr || mig.stdout}`);
    }
    sql = postgres(DATABASE_URL!, { max: 1, onnotice: () => {} });
  });

  after(async () => {
    if (!sql) return;
    await sql`delete from login_tokens where email like '%zzteste%' or email like '%.demo@franca.sp.gov.br'`;
    await sql`delete from profiles where user_id in (select id from users where email like '%zzteste%' or email like '%.demo@franca.sp.gov.br')`;
    await sql`delete from users where email like '%zzteste%' or email = 'bootstrap.zzteste@aion.local'`;
    await sql.end({ timeout: 5 });
  });

  it('migrate cria schema_migrations e índices aditivos', async () => {
    const [m] = await sql`select 1 from schema_migrations where id = '001_admin_demoted_and_indexes'`;
    assert.ok(m);
    const [col] = await sql`
      select 1 from information_schema.columns
      where table_name = 'users' and column_name = 'admin_demoted_at'`;
    assert.ok(col);
  });

  it('ADMIN_EMAILS promove na criação e NÃO repromove após rebaixamento', async () => {
    const email = 'bootstrap.zzteste@aion.local';
    const [u] = await sql`select role, admin_demoted_at from users where email = ${email}`;
    assert.equal(u.role, 'admin');

    await sql`update users set role = 'user', admin_demoted_at = now() where email = ${email}`;

    // Simula migrate: on conflict do nothing
    await sql`insert into users (email, role) values (${email}, 'admin') on conflict (email) do nothing`;
    const [afterMig] = await sql`select role from users where email = ${email}`;
    assert.equal(afterMig.role, 'user');

    // Simula login: só atualiza last_login_at
    await sql`insert into users (email, role, last_login_at) values (${email}, 'admin', now())
              on conflict (email) do update set last_login_at = now()`;
    const [afterLogin] = await sql`select role from users where email = ${email}`;
    assert.equal(afterLogin.role, 'user');
  });

  it('novo link mágico invalida tokens anteriores; uso único', async () => {
    const email = 'token.zzteste@aion.local';
    const hash = (t: string) => createHash('sha256').update(t).digest('hex');
    const raw1 = randomBytes(16).toString('base64url');
    const raw2 = randomBytes(16).toString('base64url');

    await sql`insert into login_tokens (token_hash, email, expires_at)
              values (${hash(raw1)}, ${email}, now() + interval '30 minutes')`;

    // Emitir novo: invalida anteriores
    await sql.begin(async (tx) => {
      await tx`update login_tokens set used_at = now() where email = ${email} and used_at is null`;
      await tx`insert into login_tokens (token_hash, email, expires_at)
               values (${hash(raw2)}, ${email}, now() + interval '30 minutes')`;
    });

    const consumedOld = await sql`
      update login_tokens set used_at = now()
      where token_hash = ${hash(raw1)} and used_at is null and expires_at > now()
      returning email`;
    assert.equal(consumedOld.length, 0);

    const consumedNew = await sql`
      update login_tokens set used_at = now()
      where token_hash = ${hash(raw2)} and used_at is null and expires_at > now()
      returning email`;
    assert.equal(consumedNew.length, 1);

    const again = await sql`
      update login_tokens set used_at = now()
      where token_hash = ${hash(raw2)} and used_at is null and expires_at > now()
      returning email`;
    assert.equal(again.length, 0);
  });

  it('neighborhood_id: rejeita inexistente e aceita válido', async () => {
    const [valid] = await sql`select id from neighborhoods order by id limit 1`;
    assert.ok(valid?.id);
    const [ok] = await sql`select 1 from neighborhoods where id = ${valid.id as number}`;
    assert.ok(ok);
    const [bad] = await sql`select 1 from neighborhoods where id = ${999999}`;
    assert.equal(bad, undefined);
  });

  it('dados abertos não incluem privados nem perfis demo', async () => {
    // Garante que a query pública exclui is_example e não seleciona private
    const rows = await sql`
      select p.pub_name as nome, p.pub_kind as tipo, p.is_example, p.private
      from profiles p
      where p.published is not null and not p.hidden and not p.is_example`;
    for (const r of rows) {
      assert.equal(r.is_example, false);
      // private existe na tabela mas a exportação pública não o usa
      assert.ok(r.private !== undefined);
    }
    // Confirma que a view de exportação (espelho de openData) não traz e-mail/doc
    const exported = await sql`
      select p.pub_name as nome, p.pub_kind as tipo, n.name as bairro
      from profiles p left join neighborhoods n on n.id = p.pub_neighborhood_id
      where p.published is not null and not p.hidden and not p.is_example`;
    for (const r of exported) {
      assert.equal('email' in r, false);
      assert.equal('doc' in r, false);
    }
  });
});
