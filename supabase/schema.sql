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

-- Ventas automáticas por Hotmart: de dónde salió el código y con qué compra.
alter table public.licencias add column if not exists origen      text not null default 'manual'; -- 'manual' o 'hotmart'
alter table public.licencias add column if not exists correo      text not null default '';       -- correo del comprador
alter table public.licencias add column if not exists transaccion text;                           -- código de compra de Hotmart (HP...)
alter table public.licencias add column if not exists vendida_el  timestamptz;
create unique index if not exists licencias_transaccion_idx on public.licencias (transaccion) where transaccion is not null;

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

-- ------------------------------------------------------------------
-- Interesados que llenan el quiz de la página de venta (/comprar).
-- ------------------------------------------------------------------
create table if not exists public.leads (
  id           bigint generated always as identity primary key,
  creado_el    timestamptz not null default now(),
  nombre       text not null,
  whatsapp     text not null,
  oficio       text not null default '',
  como_cotiza  text not null default '',
  veces        integer not null default 1,      -- cuántas veces llenó el quiz
  contactado   boolean not null default false,
  notas        text not null default '',
  ip_hash      text not null default ''          -- huella de la IP (no la IP) para frenar abusos
);
create index if not exists leads_creado_idx on public.leads (creado_el desc);
create index if not exists leads_whatsapp_idx on public.leads (whatsapp);
create index if not exists leads_ip_idx on public.leads (ip_hash, creado_el);

alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select, insert, update, delete on public.leads to service_role;
grant usage, select on all sequences in schema public to service_role;
