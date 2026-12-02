-- =============================================================================
-- Resuélvelo · 2 de 2 · Seguridad (Row Level Security), funciones y triggers
--
-- Corre esto DESPUÉS de 20261202000001_modelo_de_datos.sql.
--
-- Reglas (sección 6): un cliente solo ve sus trabajos; un técnico solo ve las
-- ofertas enviadas a él y los trabajos asignados; el admin ve todo.
--
-- Escrituras: lo que todavía no tiene pantalla (crear pedido, aceptar oferta,
-- cotizar, calificar...) queda cerrado. Cada etapa abre su camino con una
-- función (RPC) que valida las reglas de negocio en el servidor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Funciones de ayuda para las políticas.
-- SECURITY DEFINER: leen las tablas sin pasar por RLS (así las políticas no se
-- llaman entre sí en círculo). Solo devuelven sí/no sobre quien pregunta.
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_job_client(p_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs where id = p_job_id and client_id = (select auth.uid())
  );
$$;

-- Técnico ASIGNADO al trabajo (ya aceptó o fue elegido).
create or replace function public.is_job_tech(p_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs where id = p_job_id and tech_id = (select auth.uid())
  );
$$;

create or replace function public.is_job_participant(p_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs
    where id = p_job_id
      and (client_id = (select auth.uid()) or tech_id = (select auth.uid()))
  );
$$;

-- El técnico recibió una oferta (Flujo A) o una invitación a cotizar (Flujo B).
-- Con esto puede ver el trabajo (servicio, fotos, descripción) pero NO la
-- dirección exacta ni el teléfono del cliente: eso llega al ser asignado.
create or replace function public.has_job_invite(p_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.job_offers where job_id = p_job_id and tech_id = (select auth.uid())
  ) or exists (
    select 1 from public.quotes where job_id = p_job_id and tech_id = (select auth.uid())
  );
$$;

-- Cliente y técnico de un mismo trabajo asignado pueden ver el perfil del otro.
create or replace function public.is_counterpart(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs
    where tech_id is not null
      and (
        (client_id = (select auth.uid()) and tech_id = p_user_id)
        or (tech_id = (select auth.uid()) and client_id = p_user_id)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger tech_profiles_updated_at before update on public.tech_profiles
  for each row execute function public.set_updated_at();
create trigger jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();
create trigger quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

-- Al registrarse en Supabase Auth se crea su perfil (sin rol todavía).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, phone)
  values (
    new.id,
    case when coalesce(new.phone, '') = '' then null else '+' || ltrim(new.phone, '+') end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nadie (salvo el admin) puede cambiarse el rol ni el teléfono desde la app.
-- current_user es 'authenticated' cuando la petición viene del navegador; las
-- funciones del servidor (SECURITY DEFINER) y el SQL Editor no pasan por aquí.
create or replace function public.protect_profile_columns()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.phone is distinct from old.phone
       or new.created_at is distinct from old.created_at then
      raise exception 'No puedes cambiar ese dato de tu perfil' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- El técnico edita sus datos, pero el estado (aprobación) y sus números
-- (calificación, tasas) solo los cambia el admin o el sistema.
-- Solo un técnico aprobado puede ponerse "disponible".
create or replace function public.protect_tech_profile_columns()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if new.user_id is distinct from old.user_id
       or new.status is distinct from old.status
       or new.rating_avg is distinct from old.rating_avg
       or new.rating_count is distinct from old.rating_count
       or new.acceptance_rate is distinct from old.acceptance_rate
       or new.completion_rate is distinct from old.completion_rate
       or new.last_job_at is distinct from old.last_job_at
       or new.approved_at is distinct from old.approved_at
       or new.created_at is distinct from old.created_at then
      raise exception 'Ese dato solo lo puede cambiar Resuélvelo' using errcode = '42501';
    end if;
  end if;

  if new.status <> 'approved' and new.is_available then
    if not old.is_available then
      raise exception 'Tu cuenta todavía no está aprobada' using errcode = '42501';
    end if;
    new.is_available := false; -- lo suspendieron o rechazaron: sale de "disponible"
  end if;

  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.approved_at := now();
  end if;
  return new;
end;
$$;

create trigger tech_profiles_protect_columns before update on public.tech_profiles
  for each row execute function public.protect_tech_profile_columns();

-- Cada cambio de estado del trabajo queda en la línea de tiempo.
create or replace function public.log_job_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.job_events (job_id, status, actor_id)
    values (new.id, new.status, (select auth.uid()));
  end if;
  return new;
end;
$$;

create trigger jobs_log_status after insert or update of status on public.jobs
  for each row execute function public.log_job_status();

-- El saldo del monedero solo se mueve con movimientos confirmados, una sola vez.
create or replace function public.apply_wallet_transaction()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.status = 'confirmed' then
    if new.status is distinct from old.status
       or new.amount is distinct from old.amount
       or new.tech_id is distinct from old.tech_id then
      raise exception 'Un movimiento confirmado no se puede cambiar' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.status = 'confirmed' then
    insert into public.wallets (tech_id) values (new.tech_id) on conflict (tech_id) do nothing;
    update public.wallets
       set balance = balance + new.amount, updated_at = now()
     where tech_id = new.tech_id;
    new.confirmed_at := coalesce(new.confirmed_at, now());
  end if;
  return new;
end;
$$;

create trigger wallet_transactions_apply before insert or update on public.wallet_transactions
  for each row execute function public.apply_wallet_transaction();

-- -----------------------------------------------------------------------------
-- RPC: elegir rol al registrarse (pantalla /bienvenida)
-- -----------------------------------------------------------------------------

create or replace function public.set_my_role(p_role text, p_full_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := (select auth.uid());
  v_name    text := nullif(btrim(regexp_replace(coalesce(p_full_name, ''), '\s+', ' ', 'g')), '');
  v_current text;
begin
  if v_uid is null then
    raise exception 'Tienes que iniciar sesión' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('client', 'tech') then
    raise exception 'Elige si eres cliente o técnico' using errcode = '22023';
  end if;
  if v_name is null or char_length(v_name) < 2 then
    raise exception 'Escribe tu nombre' using errcode = '22023';
  end if;
  if char_length(v_name) > 80 then
    raise exception 'El nombre es muy largo' using errcode = '22023';
  end if;

  -- Por si el perfil no existe (usuario creado antes de instalar el trigger).
  insert into public.profiles (id, phone)
  select u.id, case when coalesce(u.phone, '') = '' then null else '+' || ltrim(u.phone, '+') end
    from auth.users u where u.id = v_uid
  on conflict (id) do nothing;

  select role into v_current from public.profiles where id = v_uid for update;

  if v_current is not null and v_current <> p_role then
    raise exception 'Esta cuenta ya está registrada como %',
      case v_current when 'client' then 'cliente' when 'tech' then 'técnico' else 'administrador' end
      using errcode = '42501';
  end if;

  update public.profiles set role = p_role, full_name = v_name where id = v_uid;

  if p_role = 'tech' then
    insert into public.tech_profiles (user_id) values (v_uid) on conflict (user_id) do nothing;
    insert into public.wallets (tech_id) values (v_uid) on conflict (tech_id) do nothing;
  end if;

  return p_role;
end;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security: activado en TODAS las tablas.
-- Sin política = nadie entra desde el navegador.
-- -----------------------------------------------------------------------------

alter table public.profiles            enable row level security;
alter table public.addresses           enable row level security;
alter table public.categories          enable row level security;
alter table public.services            enable row level security;
alter table public.tech_profiles       enable row level security;
alter table public.tech_categories     enable row level security;
alter table public.jobs                enable row level security;
alter table public.job_offers          enable row level security;
alter table public.quotes              enable row level security;
alter table public.job_events          enable row level security;
alter table public.messages            enable row level security;
alter table public.reviews             enable row level security;
alter table public.wallets             enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.disputes            enable row level security;
alter table public.settings            enable row level security;

-- profiles ---------------------------------------------------------------------
create policy "perfil: ver el mío o el de mi contraparte; admin todos"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_counterpart(id) or public.is_admin());

create policy "perfil: editar el mío (nombre y foto); admin cualquiera"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- addresses --------------------------------------------------------------------
create policy "direcciones: mías o la del trabajo asignado; admin todas"
  on public.addresses for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1 from public.jobs j
      where j.address_id = addresses.id and j.tech_id = (select auth.uid())
    )
  );

create policy "direcciones: crear las mías"
  on public.addresses for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "direcciones: editar las mías"
  on public.addresses for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "direcciones: borrar las mías"
  on public.addresses for delete to authenticated
  using (user_id = (select auth.uid()));

-- categories y services: catálogo público ---------------------------------------
create policy "categorías: todos ven las activas; el admin ve todas"
  on public.categories for select to anon, authenticated
  using (active or public.is_admin());

create policy "categorías: el admin crea"
  on public.categories for insert to authenticated with check (public.is_admin());
create policy "categorías: el admin edita"
  on public.categories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "categorías: el admin borra"
  on public.categories for delete to authenticated using (public.is_admin());

create policy "servicios: todos ven los activos; el admin ve todos"
  on public.services for select to anon, authenticated
  using (active or public.is_admin());

create policy "servicios: el admin crea"
  on public.services for insert to authenticated with check (public.is_admin());
create policy "servicios: el admin edita"
  on public.services for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "servicios: el admin borra"
  on public.services for delete to authenticated using (public.is_admin());

-- tech_profiles ------------------------------------------------------------------
-- Se crean con set_my_role(). Cédula y fotos: solo el técnico y el admin.
create policy "técnico: ver mi ficha; el admin ve todas"
  on public.tech_profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "técnico: editar mi ficha; el admin edita todas"
  on public.tech_profiles for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- tech_categories ------------------------------------------------------------------
create policy "categorías del técnico: ver las mías; el admin ve todas"
  on public.tech_categories for select to authenticated
  using (tech_id = (select auth.uid()) or public.is_admin());

create policy "categorías del técnico: agregar las mías"
  on public.tech_categories for insert to authenticated
  with check (tech_id = (select auth.uid()) or public.is_admin());

create policy "categorías del técnico: quitar las mías"
  on public.tech_categories for delete to authenticated
  using (tech_id = (select auth.uid()) or public.is_admin());

-- jobs ------------------------------------------------------------------------------
-- Crear y mover trabajos se hará con funciones (Etapas 3 a 7) que calculan
-- precios y validan estados en el servidor. Por ahora: solo lectura.
create policy "trabajos: cliente los suyos; técnico asignados u ofrecidos"
  on public.jobs for select to authenticated
  using (
    client_id = (select auth.uid())
    or tech_id = (select auth.uid())
    or public.has_job_invite(id)
    or public.is_admin()
  );

create policy "trabajos: el admin edita (reasignar, corregir)"
  on public.jobs for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- job_offers -------------------------------------------------------------------------
create policy "ofertas: el técnico ve las suyas; el admin todas"
  on public.job_offers for select to authenticated
  using (tech_id = (select auth.uid()) or public.is_admin());

-- quotes ------------------------------------------------------------------------------
create policy "cotizaciones: técnico las suyas; cliente las de su trabajo"
  on public.quotes for select to authenticated
  using (
    tech_id = (select auth.uid())
    or public.is_job_client(job_id)
    or public.is_admin()
  );

-- job_events --------------------------------------------------------------------------
create policy "línea de tiempo: cliente y técnico del trabajo; admin"
  on public.job_events for select to authenticated
  using (public.is_job_participant(job_id) or public.is_admin());

-- messages ----------------------------------------------------------------------------
create policy "chat: lo ven cliente y técnico del trabajo; admin todo"
  on public.messages for select to authenticated
  using (public.is_job_participant(job_id) or public.is_admin());

create policy "chat: escriben el cliente y el técnico del trabajo"
  on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.is_job_participant(job_id));

-- reviews ------------------------------------------------------------------------------
create policy "reseñas: las que hice y las que me hicieron; admin todas"
  on public.reviews for select to authenticated
  using (
    from_user = (select auth.uid())
    or to_user = (select auth.uid())
    or public.is_admin()
  );

-- wallets ------------------------------------------------------------------------------
create policy "monedero: el técnico ve el suyo; el admin todos"
  on public.wallets for select to authenticated
  using (tech_id = (select auth.uid()) or public.is_admin());

-- wallet_transactions ---------------------------------------------------------------------
create policy "movimientos: el técnico ve los suyos; el admin todos"
  on public.wallet_transactions for select to authenticated
  using (tech_id = (select auth.uid()) or public.is_admin());

-- El técnico solo puede REPORTAR una recarga (queda pendiente hasta que el admin confirme).
create policy "movimientos: el técnico reporta una recarga pendiente"
  on public.wallet_transactions for insert to authenticated
  with check (
    tech_id = (select auth.uid())
    and type = 'topup'
    and status = 'pending'
    and confirmed_at is null
  );

create policy "movimientos: el admin crea ajustes"
  on public.wallet_transactions for insert to authenticated
  with check (public.is_admin());

create policy "movimientos: el admin confirma o rechaza"
  on public.wallet_transactions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- disputes ----------------------------------------------------------------------------------
create policy "disputas: cliente y técnico del trabajo; admin todas"
  on public.disputes for select to authenticated
  using (public.is_job_participant(job_id) or public.is_admin());

create policy "disputas: las abre el cliente o el técnico del trabajo"
  on public.disputes for insert to authenticated
  with check (
    opened_by = (select auth.uid())
    and public.is_job_participant(job_id)
    and status = 'open'
    and resolution is null
  );

create policy "disputas: el admin resuelve"
  on public.disputes for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- settings ----------------------------------------------------------------------------------
create policy "configuración: todos la leen (no tiene secretos)"
  on public.settings for select to anon, authenticated using (true);

create policy "configuración: el admin edita"
  on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "configuración: el admin agrega"
  on public.settings for insert to authenticated with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Permisos. Los proyectos nuevos de Supabase ya no los dan solos, así que van
-- explícitos. RLS (arriba) decide qué filas ve cada quien.
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables in schema public from anon;
grant select on public.categories, public.services, public.settings to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Funciones: las de ayuda las usan las políticas; set_my_role solo con sesión.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.is_admin(),
  public.is_job_client(uuid),
  public.is_job_tech(uuid),
  public.is_job_participant(uuid),
  public.has_job_invite(uuid),
  public.is_counterpart(uuid)
to anon, authenticated, service_role;
grant execute on function public.set_my_role(text, text) to authenticated, service_role;
