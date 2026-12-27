-- Postgres 15+. Uruchomić przy użyciu konta migracyjnego przed ustawieniem DATABASE_URL.
begin;
create table if not exists pm_store (
  scope text primary key check(scope in ('catalog','drafts')),
  revision bigint not null check(revision>0),
  body jsonb not null check(jsonb_typeof(body)='object' and body ? 'revision' and (body->>'revision')::bigint=revision),
  updated_at timestamptz not null default now()
);
revoke all on pm_store from public;
commit;
