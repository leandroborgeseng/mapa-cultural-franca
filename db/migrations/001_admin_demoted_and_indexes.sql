-- Aditivo e idempotente: bancos já populados com schema.sql continuam seguros.

-- Marca demissão manual de administrador (Painel › Equipe) para não repromover via ADMIN_EMAILS.
alter table users add column if not exists admin_demoted_at timestamptz;

-- Busca por texto e checagens frequentes
create extension if not exists pg_trgm;

create index if not exists profiles_pub_search_trgm_idx
  on profiles using gin (pub_search gin_trgm_ops);

create index if not exists photos_profile_id_idx
  on photos (profile_id);

create index if not exists profiles_private_doc_idx
  on profiles ((private->>'doc'));
