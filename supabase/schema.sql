-- Obrix (antes Cotizador Pro): códigos de acceso
-- Pega todo esto en Supabase → SQL Editor → New query → Run.

create table if not exists public.licencias (
  codigo           text primary key,
  nombre           text not null default '',
  telefono         text not null default '',
  activa           boolean not null default true,
  max_dispositivos integer not null default 1 check (max_dispositivos between 1 and 20),
  vence_el         date,               -- null = sin vencimiento
  notas            text not null default '',
  creada_el        timestamptz not null default now()
);

-- Cuánto pagó cada cliente (en US$), para el total vendido en /admin.
alter table public.licencias add column if not exists monto_pagado numeric(10,2) not null default 0;

create table if not exists public.activaciones (
  id             bigint generated always as identity primary key,
  codigo         text not null references public.licencias (codigo) on delete cascade on update cascade,
  dispositivo_id text not null,
  activada_el    timestamptz not null default now(),
  ultimo_uso     timestamptz not null default now(),
  unique (codigo, dispositivo_id)
);
create index if not exists activaciones_ultimo_uso_idx on public.activaciones (ultimo_uso);

-- Para limitar intentos fallidos por IP (10 cada 15 minutos).
create table if not exists public.intentos_fallidos (
  id        bigint generated always as identity primary key,
  ip        text not null,
  creado_el timestamptz not null default now()
);
create index if not exists intentos_fallidos_ip_idx on public.intentos_fallidos (ip, creado_el);

-- Row Level Security activado y SIN políticas: nadie entra desde el navegador.
-- Solo el servidor de la app, con la clave service_role, lee y escribe.
alter table public.licencias         enable row level security;
alter table public.activaciones      enable row level security;
alter table public.intentos_fallidos enable row level security;

revoke all on public.licencias, public.activaciones, public.intentos_fallidos from anon, authenticated;

-- Permisos para el servidor (clave secreta / service_role).
-- Los proyectos nuevos de Supabase ya no los dan solos.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.licencias, public.activaciones, public.intentos_fallidos to service_role;
grant usage, select on all sequences in schema public to service_role;
