// Aplica o esquema, migrations numeradas e os dados iniciais. Roda automaticamente antes de `npm start`.
import postgres from 'postgres';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { seedBase } from '../db/seed.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL não definido');
  process.exit(1);
}
const sql = postgres(url, { max: 1, onnotice: () => {} });

let tries = 0;
for (;;) {
  try {
    await sql`select 1`;
    break;
  } catch (e) {
    if (++tries > 30) throw e;
    console.log('Aguardando o banco de dados…');
    await new Promise((r) => setTimeout(r, 2000));
  }
}

const schema = await readFile(path.join(here, '..', 'db', 'schema.sql'), 'utf8');
await sql.unsafe(schema);

// Versionamento aditivo e idempotente (bancos que já rodaram schema.sql continuam ok)
await sql`
  create table if not exists schema_migrations (
    id text primary key,
    applied_at timestamptz not null default now()
  )`;

const migrationsDir = path.join(here, '..', 'db', 'migrations');
let files = [];
try {
  files = (await readdir(migrationsDir))
    .filter((f) => /^\d+_.+\.sql$/i.test(f))
    .sort();
} catch {
  files = [];
}

for (const file of files) {
  const id = file.replace(/\.sql$/i, '');
  const [exists] = await sql`select 1 from schema_migrations where id = ${id}`;
  if (exists) continue;
  const body = await readFile(path.join(migrationsDir, file), 'utf8');
  await sql.begin(async (tx) => {
    await tx.unsafe(body);
    await tx`insert into schema_migrations (id) values (${id})`;
  });
  console.log(`Migration aplicada: ${id}`);
}

await seedBase(sql);

// ADMIN_EMAILS: cria o usuário como admin se ainda não existir.
// Não sobrescreve o papel de quem já existe (ex.: rebaixado em Painel › Equipe).
const admins = (process.env.ADMIN_EMAILS || '')
  .split(/[,;]/)
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
for (const email of admins) {
  await sql`insert into users (email, role) values (${email}, 'admin')
            on conflict (email) do nothing`;
}

console.log(`Banco pronto. Administradores em ADMIN_EMAILS: ${admins.length ? admins.join(', ') : '(nenhum)'}`);
await sql.end();
