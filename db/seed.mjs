// Dados iniciais: linguagens (baseadas nas áreas culturais usadas pelo MinC/SNIIC) e bairros.
// Os bairros e coordenadas são um ponto de partida APROXIMADO: revise no Painel › Bairros
// (ou importe a camada oficial de bairros da Prefeitura) antes de ir para produção.

export const LANGUAGES = [
  ['musica', 'Música'],
  ['teatro', 'Teatro'],
  ['danca', 'Dança'],
  ['circo', 'Circo'],
  ['artes-visuais', 'Artes visuais'],
  ['artesanato', 'Artesanato'],
  ['audiovisual', 'Audiovisual'],
  ['fotografia', 'Fotografia'],
  ['literatura', 'Literatura e livro'],
  ['cultura-popular', 'Cultura popular'],
  ['cultura-afro', 'Cultura afro-brasileira'],
  ['cultura-indigena', 'Culturas indígenas'],
  ['hip-hop', 'Hip hop'],
  ['patrimonio', 'Patrimônio cultural'],
  ['moda', 'Moda'],
  ['design', 'Design'],
  ['gastronomia', 'Gastronomia'],
  ['cultura-digital', 'Cultura digital'],
  ['producao-cultural', 'Produção cultural'],
  ['tecnica', 'Técnica de palco (som, luz, cenografia)'],
  ['opera', 'Ópera e música erudita'],
  ['capoeira', 'Capoeira'],
  ['arte-urbana', 'Arte urbana e grafite'],
  ['educacao-cultural', 'Arte-educação'],
];

// [nome, região, lat, lng] — coordenadas aproximadas em torno do centro de Franca/SP
export const NEIGHBORHOODS = [
  ['Centro', 'Centro', -20.5386, -47.4009],
  ['Estação', 'Centro', -20.5345, -47.3965],
  ['Vila Aparecida', 'Centro', -20.5290, -47.4060],
  ['Cidade Nova', 'Centro', -20.5440, -47.3950],
  ['Jardim Paulista', 'Sul', -20.5520, -47.4030],
  ['City Petrópolis', 'Sul', -20.5585, -47.3920],
  ['Jardim Petraglia', 'Sul', -20.5610, -47.4100],
  ['Jardim Consolação', 'Sul', -20.5480, -47.4120],
  ['Jardim Aeroporto', 'Norte', -20.5150, -47.4120],
  ['Parque Progresso', 'Norte', -20.5190, -47.3920],
  ['Vila Santa Cruz', 'Norte', -20.5235, -47.4000],
  ['São Joaquim', 'Norte', -20.5120, -47.3990],
  ['Jardim Integração', 'Leste', -20.5370, -47.3800],
  ['Vila Industrial', 'Leste', -20.5300, -47.3860],
  ['Jardim Noêmia', 'Leste', -20.5450, -47.3760],
  ['Polo Club', 'Leste', -20.5530, -47.3830],
  ['Jardim Brasilândia', 'Oeste', -20.5330, -47.4210],
  ['Parque das Esmeraldas', 'Oeste', -20.5420, -47.4250],
  ['Residencial Palermo', 'Oeste', -20.5250, -47.4260],
  ['Jardim Santa Rita', 'Oeste', -20.5480, -47.4310],
];

export async function seedBase(sql) {
  for (const [i, [slug, name]] of LANGUAGES.entries()) {
    await sql`insert into languages (slug, name, sort) values (${slug}, ${name}, ${i})
              on conflict (slug) do nothing`;
  }
  for (const [name, region, lat, lng] of NEIGHBORHOODS) {
    await sql`insert into neighborhoods (name, region, lat, lng) values (${name}, ${region}, ${lat}, ${lng})
              on conflict (name) do nothing`;
  }
}
