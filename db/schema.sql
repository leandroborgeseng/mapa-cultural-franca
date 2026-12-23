-- Mapa Cultural de Franca — esquema do banco (idempotente: pode rodar a cada inicialização)

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  -- Preenchido quando um admin é rebaixado em Painel › Equipe (não repromover via ADMIN_EMAILS)
  admin_demoted_at timestamptz,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

-- Links de acesso por e-mail (guardamos só o hash do token)
create table if not exists login_tokens (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists languages (
  id serial primary key,
  slug text unique not null,
  name text unique not null,
  sort int not null default 0
);

create table if not exists neighborhoods (
  id serial primary key,
  name text unique not null,
  region text,
  lat double precision,
  lng double precision,
  approx boolean not null default true
);

-- Um perfil por usuário.
-- draft     = versão em edição/análise
-- published = versão aprovada que está no ar (continua no ar enquanto uma alteração é analisada)
-- private   = dados que só a Secretaria vê (nome completo, CPF/CNPJ, aceite dos termos)
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete cascade,
  slug text unique,
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'changes_requested', 'rejected', 'approved')),
  draft jsonb not null default '{}'::jsonb,
  private jsonb not null default '{}'::jsonb,
  published jsonb,
  published_at timestamptz,
  first_published_at timestamptz,
  pub_name text,
  pub_kind text,
  pub_neighborhood_id int references neighborhoods(id) on delete set null,
  pub_languages int[] not null default '{}',
  pub_offers text[] not null default '{}',
  pub_search text,
  hidden boolean not null default false,
  is_example boolean not null default false,
  views int not null default 0,
  wa_clicks int not null default 0,
  submitted_at timestamptz,
  last_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_status_idx on profiles (status, submitted_at);
create index if not exists profiles_pub_idx on profiles (published_at) where published is not null;

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  file text not null,
  thumb text not null,
  width int,
  height int,
  created_at timestamptz not null default now()
);

create table if not exists decisions (
  id serial primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  moderator_id uuid references users(id) on delete set null,
  decision text not null check (decision in ('approved', 'changes_requested', 'rejected', 'hidden', 'unhidden')),
  message text,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Registro de auditoria: sem chave estrangeira em profile_id para sobreviver à exclusão do perfil
create table if not exists audit_log (
  id bigserial primary key,
  actor_id uuid references users(id) on delete set null,
  actor_label text,
  action text not null,
  profile_id uuid,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_profile_idx on audit_log (profile_id, created_at);

create table if not exists reports (
  id serial primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  reason text not null,
  contact text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references users(id) on delete set null
);
