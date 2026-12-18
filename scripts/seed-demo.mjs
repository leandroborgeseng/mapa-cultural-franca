// Cria perfis de EXEMPLO (fictícios, marcados como "Exemplo") e alguns cadastros na fila,
// para demonstrar o sistema. Uso: npm run seed:demo   — para apagar: npm run seed:demo -- --limpar
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

if (process.argv.includes('--limpar')) {
  await sql`delete from users where email like '%@exemplo.mapacultural'`;
  console.log('Perfis de exemplo removidos.');
  await sql.end();
  process.exit(0);
}

const L = Object.fromEntries((await sql`select slug, id, name from languages`).map((r) => [r.slug, r]));
const B = Object.fromEntries((await sql`select name, id from neighborhoods`).map((r) => [r.name, r.id]));

const BIO = 'Perfil de exemplo criado para demonstrar o Mapa Cultural de Franca. Os dados são fictícios e servem apenas para mostrar como a página de um profissional aparece para o público, com apresentação, linguagens, bairro e formas de contato.';

const people = [
  ['Ana Ribeiro', 'pessoa', ['musica'], 'Centro', 'Cantora e violonista · MPB, samba e bossa nova', ['contratacao', 'aulas'], 2010],
  ['Cia. Arte em Cena', 'grupo', ['teatro', 'circo'], 'Jardim Paulista', 'Teatro infantil e de rua', ['contratacao', 'aulas'], 2014],
  ['Mestre Joaquim Souza', 'pessoa', ['cultura-popular', 'cultura-afro'], 'Vila Aparecida', 'Congada e folia de reis', ['aulas'], 1985],
  ['Lúcia Martins', 'pessoa', ['artesanato', 'moda'], 'Estação', 'Artesã em couro e calçado artesanal', ['contratacao', 'aulas'], 2001],
  ['Banda Calçadão', 'grupo', ['musica'], 'Jardim Petraglia', 'Pop rock e flashback para eventos', ['contratacao'], 2016],
  ['Marcos Tavares', 'pessoa', ['tecnica', 'producao-cultural'], 'Estação', 'Técnico de som e luz para shows e teatro', ['contratacao', 'tecnico'], 2008],
  ['Coletivo Grafite Norte', 'grupo', ['arte-urbana', 'artes-visuais'], 'Parque Progresso', 'Murais, grafite e oficinas para jovens', ['contratacao', 'aulas'], 2018],
  ['Juliana Prado', 'pessoa', ['musica', 'educacao-cultural'], 'City Petrópolis', 'Pianista e professora de musicalização infantil', ['aulas'], 2012],
  ['Samba da Estação', 'grupo', ['musica', 'cultura-popular'], 'Estação', 'Roda de samba tradicional', ['contratacao'], 2009],
  ['Bruna Teles', 'pessoa', ['danca'], 'Jardim Aeroporto', 'Bailarina e coreógrafa de dança contemporânea', ['contratacao', 'aulas', 'acessibilidade'], 2015],
];

let i = 0;
for (const [name, kind, langs, bairro, tagline, offers, since] of people) {
  i++;
  const email = `exemplo${i}@exemplo.mapacultural`;
  const [u] = await sql`insert into users (email) values (${email}) on conflict (email) do update set email = excluded.email returning id`;
  const draft = {
    kind, name, tagline, bio: BIO, offers, since,
    neighborhood_id: B[bairro] ?? null,
    languages: langs.map((s) => L[s]?.id).filter(Boolean),
    contacts: { instagram: { v: 'mapacultural.exemplo', pub: true }, email: { v: email, pub: true } },
    photos: [], image_rights: false,
  };
  const pending = i > 8; // os dois últimos ficam aguardando análise
  const search = norm([name, tagline, BIO, langs.map((s) => L[s]?.name).join(' '), bairro].join(' '));
  const slug = norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  await sql`
    insert into profiles (user_id, slug, status, draft, private, published, published_at, first_published_at,
      pub_name, pub_kind, pub_neighborhood_id, pub_languages, pub_offers, pub_search, is_example, submitted_at)
    values (${u.id}, ${pending ? null : slug}, ${pending ? 'pending' : 'approved'}, ${sql.json(draft)},
      ${sql.json({ legal_name: `${name} (exemplo)`, terms_at: new Date().toISOString() })},
      ${pending ? null : sql.json(draft)}, ${pending ? null : sql`now() - ${`${i} days`}::interval`}, ${pending ? null : sql`now() - ${`${i} days`}::interval`},
      ${pending ? null : name}, ${kind}, ${pending ? null : draft.neighborhood_id}, ${pending ? [] : draft.languages}, ${pending ? [] : offers},
      ${pending ? null : search}, true, now() - ${`${i - 8} days`}::interval)
    on conflict (user_id) do nothing`;
}
console.log(`Exemplos criados: ${people.length - 2} publicados e 2 na fila de análise.`);
await sql.end();
