// Aplica o esquema e os dados iniciais. Roda automaticamente antes de `npm start`.
import postgres from 'postgres';
import { readFile } from 'node:fs/promises';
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
await seedBase(sql);

// Promove os e-mails de ADMIN_EMAILS a administradores (cria o usuário se não existir)
const admins = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
for (const email of admins) {
  await sql`insert into users (email, role) values (${email}, 'admin')
            on conflict (email) do update set role = 'admin'`;
}

console.log(`Banco pronto. Administradores: ${admins.length ? admins.join(', ') : '(nenhum em ADMIN_EMAILS)'}`);
await sql.end();
