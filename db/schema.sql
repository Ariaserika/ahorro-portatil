create table if not exists movimientos (
  id uuid primary key default gen_random_uuid(),
  usuario_id text not null,
  tipo text not null check (tipo in ('aporte', 'retiro')),
  monto bigint not null check (monto > 0),
  cobro bigint check (cobro > 0),
  creado_en timestamptz not null default now()
);
create index if not exists movimientos_usuario on movimientos (usuario_id, creado_en desc);
;
alter table movimientos add column if not exists hash text;
create unique index if not exists movimientos_hash on movimientos (hash);
create table if not exists cuentas (
  usuario_id text primary key,
  contrato text not null,
  creada_en timestamptz not null default now()
)
