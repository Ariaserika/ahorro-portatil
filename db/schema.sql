-- Historial de movimientos confirmados en Stellar, por cuenta con passkey.
-- Se puede aplicar varias veces (scripts/migrar.mjs).
create table if not exists movimientos (
  id uuid primary key default gen_random_uuid(),
  cuenta text,
  tipo text not null check (tipo in ('aporte', 'retiro')),
  monto bigint not null check (monto > 0),
  cobro bigint check (cobro > 0),
  hash text,
  creado_en timestamptz not null default now()
);
-- Versiones anteriores guardaban el usuario de otro sistema de sesión.
alter table movimientos add column if not exists cuenta text;
alter table movimientos add column if not exists hash text;
alter table movimientos add column if not exists usuario_id text;
alter table movimientos alter column usuario_id drop not null;
create unique index if not exists movimientos_hash on movimientos (hash);
create index if not exists movimientos_cuenta on movimientos (cuenta, creado_en desc);
