-- =============================================================================
-- Resuélvelo · Datos iniciales: categorías de lanzamiento, servicios y reglas.
--
-- Corre esto DESPUÉS de las dos migraciones. Se puede correr más de una vez:
-- no duplica nada ni pisa lo que hayas cambiado desde el admin.
--
-- PRECIOS: son valores iniciales tomados de los rangos de la sección 1
-- (mano de obra, 2026). Hay que validarlos con 5–10 técnicos antes de abrir
-- (decisión pendiente de la sección 10). Se editan luego desde el admin.
-- =============================================================================

-- Categorías -------------------------------------------------------------------
-- commission_rate null = usa la comisión general (settings.commission_rate = 12%).
insert into public.categories (slug, name, icon, sort_order) values
  ('aire-acondicionado', 'Aire acondicionado', 'snowflake', 1),
  ('plomeria',           'Plomería',           'droplets',  2),
  ('electricidad',       'Electricidad',       'zap',       3)
on conflict (slug) do nothing;

-- Servicios --------------------------------------------------------------------
-- pricing_type: fixed = precio fijo (Flujo A) · quote = cotización (Flujo B)
--               diagnosis = visita de diagnóstico con precio fijo + cotización
insert into public.services
  (category_id, name, description, pricing_type, base_price, unit, est_minutes, sort_order)
select c.id, s.name, s.description, s.pricing_type, s.base_price, s.unit, s.est_minutes, s.sort_order
from (values
  -- Aire acondicionado
  ('aire-acondicionado', 'Mantenimiento de A/C (limpieza)',
     'Limpieza completa de un equipo tipo split: filtros, serpentín, bandeja y drenaje.',
     'fixed', 2000, 'por equipo', 60, 1),
  ('aire-acondicionado', 'Diagnóstico de A/C',
     'No enfría, gotea, hace ruido o no enciende. El técnico revisa y te envía la cotización de la reparación.',
     'diagnosis', 1500, 'por visita', 60, 2),
  ('aire-acondicionado', 'Instalación de split hasta 12,000 BTU',
     'Solo mano de obra. Tubería y materiales aparte.',
     'fixed', 5500, 'por equipo', 180, 3),
  ('aire-acondicionado', 'Instalación de split de 18,000 BTU',
     'Solo mano de obra. Tubería y materiales aparte.',
     'fixed', 7500, 'por equipo', 210, 4),
  ('aire-acondicionado', 'Instalación de split de 24,000 BTU',
     'Solo mano de obra. Tubería y materiales aparte.',
     'fixed', 9500, 'por equipo', 240, 5),
  ('aire-acondicionado', 'Instalación de split de 36,000 BTU o más',
     'Equipos grandes o instalaciones especiales. Recibe cotizaciones.',
     'quote', null, 'por equipo', null, 6),

  -- Plomería
  ('plomeria', 'Reparar o cambiar llave o grifo',
     'Llaves de fregadero, lavamanos o pared. La pieza nueva va aparte.',
     'fixed', 1500, 'por pieza', 45, 1),
  ('plomeria', 'Reparar inodoro',
     'Fuga, mecanismo del tanque o no descarga bien.',
     'fixed', 2000, 'por inodoro', 60, 2),
  ('plomeria', 'Instalar o reparar ducha',
     'Cambio de ducha, mezcladora o fuga en la ducha.',
     'fixed', 2500, 'por ducha', 60, 3),
  ('plomeria', 'Destape de tubería o desagüe',
     'Fregadero, lavamanos, ducha o desagüe tapado.',
     'fixed', 5500, 'por punto', 90, 4),
  ('plomeria', 'Reparar bomba de agua',
     'La bomba no prende, no sube el agua o se queda pegada. Recibe cotizaciones.',
     'quote', null, null, null, 5),
  ('plomeria', 'Reparar tubería visible',
     'Fugas en tuberías a la vista. Recibe cotizaciones.',
     'quote', null, null, null, 6),
  ('plomeria', 'Limpieza de cisterna o tinaco',
     'Recibe cotizaciones según el tamaño.',
     'quote', null, null, null, 7),
  ('plomeria', 'Cambiar tubería principal',
     'Recibe cotizaciones; puede requerir visita de evaluación.',
     'quote', null, null, null, 8),
  ('plomeria', 'Instalar calentador de agua',
     'Recibe cotizaciones.',
     'quote', null, null, null, 9),
  ('plomeria', 'Plomería para remodelación de baño',
     'Recibe cotizaciones; puede requerir visita de evaluación.',
     'quote', null, null, null, 10),

  -- Electricidad
  ('electricidad', 'Instalar o cambiar tomacorriente o interruptor',
     'La pieza nueva va aparte.',
     'fixed', 1500, 'por punto', 45, 1),
  ('electricidad', 'Instalar lámpara',
     'Lámpara de techo o pared con el cableado ya existente.',
     'fixed', 1500, 'por lámpara', 45, 2),
  ('electricidad', 'Cambiar breaker',
     'El breaker se dispara o está dañado. El breaker nuevo va aparte.',
     'fixed', 2000, 'por breaker', 45, 3),
  ('electricidad', 'Instalar abanico de techo',
     'Con el punto eléctrico ya existente.',
     'fixed', 2500, 'por abanico', 90, 4),
  ('electricidad', 'Diagnóstico de falla eléctrica',
     'Se va la luz en una parte de la casa, chispea o huele a quemado. El técnico revisa y cotiza.',
     'diagnosis', 1500, 'por visita', 60, 5),
  ('electricidad', 'Cambiar o instalar panel eléctrico',
     'Recibe cotizaciones.',
     'quote', null, null, null, 6),
  ('electricidad', 'Instalar inversor y baterías',
     'Solo mano de obra. Recibe cotizaciones.',
     'quote', null, null, null, 7),
  ('electricidad', 'Conectar planta eléctrica',
     'Transfer y conexión de la planta. Recibe cotizaciones.',
     'quote', null, null, null, 8),
  ('electricidad', 'Cableado nuevo',
     'Puntos nuevos o cambio de cableado. Recibe cotizaciones.',
     'quote', null, null, null, 9)
) as s (category_slug, name, description, pricing_type, base_price, unit, est_minutes, sort_order)
join public.categories c on c.slug = s.category_slug
on conflict (category_id, name) do nothing;

-- Reglas de negocio (sección 4) --------------------------------------------------
insert into public.settings (key, value) values
  -- Comisión de la plataforma sobre el precio final, igual para todas las categorías.
  ('commission_rate',          '0.12'),
  -- Búsqueda de técnicos (Flujo A): 8 km; si nadie acepta en 3 min, ampliar a 15 km.
  ('search_radius_km',         '8'),
  ('expanded_radius_km',       '15'),
  -- Oferta visible 3 minutos por ronda, máximo 3 rondas; luego se avisa al cliente y al admin.
  ('offer_seconds',            '180'),
  ('max_offer_rounds',         '3'),
  -- Calificación mínima para recibir trabajos.
  ('min_tech_rating',          '4.0'),
  -- Flujo B: hasta 5 técnicos invitados, 24 h para cotizar, cotización válida 72 h.
  ('max_quote_invites',        '5'),
  ('quote_response_hours',     '24'),
  ('quote_valid_hours',        '72'),
  -- Recargos automáticos: urgente mismo día +30%; noche 8 pm–7 am +50%; domingo/feriado +30%.
  ('surcharges',               '{"urgent": 0.30, "night": 0.50, "night_start_hour": 20, "night_end_hour": 7, "sunday_holiday": 0.30}'),
  -- Feriados (fechas "AAAA-MM-DD") para el recargo de feriado. Llénalos desde el admin.
  ('holidays',                 '[]'),
  -- Monedero: saldo mínimo para recibir trabajos.
  ('wallet_min_balance',       '500'),
  -- Cancelación del cliente después de que el técnico salió: cargo de visita.
  ('client_cancel_fee',        '500'),
  -- Cancelaciones del técnico: 3 en 30 días = suspensión temporal.
  ('tech_cancellation_limit',  '{"count": 3, "days": 30}'),
  -- Ubicación en vivo: cada 10–15 s; si no llega en 60 s, "Última ubicación hace X min".
  ('location_update_seconds',  '12'),
  ('location_stale_seconds',   '60')
on conflict (key) do nothing;
