-- =============================================================================
-- Resuélvelo · 1 de 2 · Modelo de datos (sección 6 de la especificación)
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pega este archivo completo
-- → Run. Después haz lo mismo con 20261202000002_seguridad.sql y por último
-- con supabase/seed.sql (datos iniciales).
--
-- Dinero: pesos dominicanos (RD$) con 2 decimales.
-- Ubicaciones: geography(Point) de PostGIS (longitud, latitud; SRID 4326).
-- =============================================================================

create extension if not exists postgis with schema extensions;

-- -----------------------------------------------------------------------------
-- Personas
-- -----------------------------------------------------------------------------

-- Un perfil por cada usuario de Supabase Auth (se crea solo al registrarse).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text check (role in ('client', 'tech', 'admin')), -- null = todavía no eligió
  full_name   text check (char_length(full_name) <= 80),
  phone       text unique,                                      -- formato +18095551234
  avatar_url  text,
  created_at  timestamptz not null default now()
);
comment on column public.profiles.role is 'client | tech | admin. Null hasta que la persona elige en /bienvenida.';

create table public.addresses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  label         text,                       -- "Casa", "Apartamento de mami"
  address_text  text not null,
  sector        text,                       -- Piantini, Naco, Los Prados...
  city          text,
  location      extensions.geography(Point, 4326),
  notes         text,                       -- "Torre B, apto 4C, preguntar por Juan"
  created_at    timestamptz not null default now()
);
create index addresses_user_id_idx on public.addresses (user_id);
create index addresses_location_idx on public.addresses using gist (location);

-- -----------------------------------------------------------------------------
-- Catálogo
-- -----------------------------------------------------------------------------

create table public.categories (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  icon             text,                      -- nombre del ícono (lucide), ej. "snowflake"
  active           boolean not null default true,
  commission_rate  numeric(5, 4) check (commission_rate between 0 and 1), -- null = usa settings.commission_rate
  sort_order       integer not null default 0
);

create table public.services (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.categories (id) on delete restrict,
  name          text not null,
  description   text,
  pricing_type  text not null check (pricing_type in ('fixed', 'quote', 'diagnosis')),
  base_price    numeric(12, 2) check (base_price >= 0),
  unit          text,                         -- "por equipo", "por punto"...
  est_minutes   integer check (est_minutes > 0),
  active        boolean not null default true,
  sort_order    integer not null default 0,
  unique (category_id, name),
  -- Precio fijo y diagnóstico necesitan precio; "cotización" no.
  check (pricing_type = 'quote' or base_price is not null)
);
comment on column public.services.pricing_type is 'fixed = precio fijo (Flujo A) · quote = requiere cotización (Flujo B) · diagnosis = visita de diagnóstico con precio fijo + cotización';
create index services_category_id_idx on public.services (category_id);

-- -----------------------------------------------------------------------------
-- Técnicos
-- -----------------------------------------------------------------------------

create table public.tech_profiles (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  cedula             text,
  cedula_front_url   text,
  cedula_back_url    text,
  selfie_url         text,
  bio                text,
  status             text not null default 'pending'
                       check (status in ('pending', 'approved', 'rejected', 'suspended')),
  is_available       boolean not null default false,
  current_location   extensions.geography(Point, 4326),
  service_radius_km  numeric(5, 2) not null default 8 check (service_radius_km > 0 and service_radius_km <= 100),
  rating_avg         numeric(3, 2) not null default 0,
  rating_count       integer not null default 0,
  acceptance_rate    numeric(5, 4),           -- null = todavía sin datos
  completion_rate    numeric(5, 4),
  last_job_at        timestamptz,             -- para el reparto justo de trabajos
  approved_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index tech_profiles_location_idx on public.tech_profiles using gist (current_location);
create index tech_profiles_status_idx on public.tech_profiles (status, is_available);

create table public.tech_categories (
  tech_id      uuid not null references public.tech_profiles (user_id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  primary key (tech_id, category_id)
);
create index tech_categories_category_id_idx on public.tech_categories (category_id);

-- -----------------------------------------------------------------------------
-- Trabajos
-- -----------------------------------------------------------------------------

create table public.jobs (
  id                 uuid primary key default gen_random_uuid(),
  client_id          uuid not null references public.profiles (id) on delete restrict,
  tech_id            uuid references public.profiles (id) on delete restrict,
  service_id         uuid references public.services (id) on delete restrict,
  category_id        uuid not null references public.categories (id) on delete restrict,
  flow               text not null check (flow in ('instant', 'quote')),
  address_id         uuid not null references public.addresses (id) on delete restrict,
  description        text,
  photos             text[] not null default '{}',
  scheduled_for      timestamptz,             -- null = lo antes posible
  is_urgent          boolean not null default false,
  status             text not null default 'requested' check (status in (
                       'requested',   -- solicitado (buscando técnico o esperando cotizaciones)
                       'unassigned',  -- nadie aceptó tras las rondas: se avisa al cliente y al admin
                       'accepted',    -- aceptado
                       'on_the_way',  -- en camino (mapa en vivo encendido)
                       'arrived',     -- llegó
                       'in_progress', -- en progreso
                       'completed',   -- completado
                       'rated',       -- calificado
                       'cancelled'    -- cancelado
                     )),
  price_quoted       numeric(12, 2) check (price_quoted >= 0),
  surcharges         jsonb not null default '[]',  -- [{ "tipo": "urgente", "porcentaje": 0.30, "monto": 450 }]
  price_final        numeric(12, 2) check (price_final >= 0),
  commission_amount  numeric(12, 2) check (commission_amount >= 0),
  payment_method     text check (payment_method in ('cash', 'transfer', 'card')),
  paid_at            timestamptz,
  cancelled_by       uuid references public.profiles (id) on delete set null,
  cancel_reason      text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index jobs_client_id_idx on public.jobs (client_id, created_at desc);
create index jobs_tech_id_idx on public.jobs (tech_id, created_at desc);
create index jobs_status_idx on public.jobs (status);
create index jobs_address_id_idx on public.jobs (address_id);

-- Ofertas del Flujo A (tipo Uber): una fila por técnico y ronda.
create table public.job_offers (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid not null references public.jobs (id) on delete cascade,
  tech_id       uuid not null references public.tech_profiles (user_id) on delete cascade,
  round         integer not null default 1 check (round >= 1),
  status        text not null default 'sent' check (status in ('sent', 'accepted', 'rejected', 'expired')),
  distance_km   numeric(6, 2),
  sent_at       timestamptz not null default now(),
  expires_at    timestamptz,
  responded_at  timestamptz,
  unique (job_id, tech_id, round)
);
create index job_offers_tech_id_idx on public.job_offers (tech_id, status);

-- Cotizaciones del Flujo B: la fila nace como invitación y el técnico la llena.
create table public.quotes (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.jobs (id) on delete cascade,
  tech_id      uuid not null references public.tech_profiles (user_id) on delete cascade,
  amount       numeric(12, 2) check (amount >= 0),
  message      text,
  eta_days     integer check (eta_days >= 0),
  valid_until  timestamptz,
  status       text not null default 'invited'
                 check (status in ('invited', 'sent', 'accepted', 'rejected', 'expired', 'declined')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (job_id, tech_id)
);
create index quotes_tech_id_idx on public.quotes (tech_id, status);

-- Línea de tiempo del trabajo (se llena sola al cambiar jobs.status).
create table public.job_events (
  id          bigint generated always as identity primary key,
  job_id      uuid not null references public.jobs (id) on delete cascade,
  status      text not null,
  actor_id    uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index job_events_job_id_idx on public.job_events (job_id, created_at);

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs (id) on delete cascade,
  sender_id   uuid not null references public.profiles (id) on delete cascade,
  body        text check (char_length(body) <= 2000),
  image_url   text,
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  check (coalesce(btrim(body), '') <> '' or image_url is not null)
);
create index messages_job_id_idx on public.messages (job_id, created_at);

create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs (id) on delete cascade,
  from_user   uuid not null references public.profiles (id) on delete cascade,
  to_user     uuid not null references public.profiles (id) on delete cascade,
  rating      integer not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 1000),
  created_at  timestamptz not null default now(),
  unique (job_id, from_user),
  check (from_user <> to_user)
);
create index reviews_to_user_idx on public.reviews (to_user, created_at desc);

-- -----------------------------------------------------------------------------
-- Dinero del técnico
-- -----------------------------------------------------------------------------

create table public.wallets (
  tech_id     uuid primary key references public.tech_profiles (user_id) on delete cascade,
  balance     numeric(12, 2) not null default 0,
  updated_at  timestamptz not null default now()
);

-- El saldo solo cambia cuando un movimiento queda "confirmed" (ver seguridad.sql).
-- Montos: positivo suma al saldo, negativo resta (la comisión es negativa).
create table public.wallet_transactions (
  id            uuid primary key default gen_random_uuid(),
  tech_id       uuid not null references public.tech_profiles (user_id) on delete cascade,
  type          text not null check (type in ('topup', 'commission', 'adjustment', 'refund')),
  amount        numeric(12, 2) not null check (amount <> 0),
  job_id        uuid references public.jobs (id) on delete set null,
  proof_url     text,                         -- comprobante de la transferencia (recargas)
  status        text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  note          text,
  confirmed_at  timestamptz,
  created_at    timestamptz not null default now(),
  check (type <> 'topup' or amount > 0),
  check (type <> 'commission' or amount < 0)
);
create index wallet_transactions_tech_id_idx on public.wallet_transactions (tech_id, created_at desc);
create index wallet_transactions_pending_idx on public.wallet_transactions (status) where status = 'pending';

-- -----------------------------------------------------------------------------
-- Disputas y configuración
-- -----------------------------------------------------------------------------

create table public.disputes (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.jobs (id) on delete cascade,
  opened_by    uuid not null references public.profiles (id) on delete cascade,
  reason       text not null,
  status       text not null default 'open' check (status in ('open', 'resolved', 'closed')),
  resolution   text,
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);
create index disputes_job_id_idx on public.disputes (job_id);

-- Reglas de negocio editables desde el admin (radio, tiempos, recargos, saldo mínimo...).
create table public.settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);
