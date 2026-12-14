-- Analytics propio de La Costa SRL. Ejecutar UNA vez en el SQL Editor del proyecto lacosta-web-config (gfpjwvnblglbgiszcwzn).
-- Crea: tabla de eventos (+ resumen diario), la función que registra eventos (la usa /api/evento) y la que arma las cifras del panel.

create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  tipo text not null,
  pagina text, producto text, nombre text, marca text, categoria text, color text,
  termino text, resultados int, dim text, valor text, extra text,
  origen text, dispositivo text, vid text,
  nueva boolean not null default false,
  bot boolean not null default false,
  interno boolean not null default false
);
create index if not exists eventos_ts_idx on public.eventos (ts);
create index if not exists eventos_tipo_ts_idx on public.eventos (tipo, ts);
alter table public.eventos enable row level security;
drop policy if exists eventos_admin_select on public.eventos;
create policy eventos_admin_select on public.eventos for select to authenticated using (public.es_admin());

create table if not exists public.eventos_dia (
  dia date not null, tipo text not null, pagina text, producto text, nombre text, marca text, categoria text,
  termino text, dim text, valor text, extra text, origen text, dispositivo text,
  bot boolean not null, interno boolean not null, n int not null
);
alter table public.eventos_dia enable row level security;
drop policy if exists eventos_dia_admin_select on public.eventos_dia;
create policy eventos_dia_admin_select on public.eventos_dia for select to authenticated using (public.es_admin());

-- Pasa a resumen diario lo que tiene más de 365 días y borra el detalle.
create or replace function public.resumir_eventos() returns void language plpgsql security definer set search_path = public as $$
begin
  insert into eventos_dia (dia, tipo, pagina, producto, nombre, marca, categoria, termino, dim, valor, extra, origen, dispositivo, bot, interno, n)
  select (ts at time zone 'America/Asuncion')::date, tipo, pagina, producto, max(nombre), marca, categoria, termino, dim, valor, extra, origen, dispositivo, bot, interno, count(*)
  from eventos where ts < now() - interval '365 days'
  group by 1, tipo, pagina, producto, marca, categoria, termino, dim, valor, extra, origen, dispositivo, bot, interno;
  delete from eventos where ts < now() - interval '365 days';
end $$;
revoke all on function public.resumir_eventos() from public, anon, authenticated;

-- Registra un lote de eventos (lo llama /api/evento). Valida tipos y largos. De vez en cuando dispara el resumen anual.
create or replace function public.registrar_eventos(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare x jsonb; n int := 0;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return; end if;
  for x in select * from jsonb_array_elements(p) loop
    exit when n >= 25; n := n + 1;
    if coalesce(x->>'tipo', '') not in ('pagina','producto','cotizar','envio','envio_item','busqueda','filtro','wa') then continue; end if;
    insert into eventos (tipo, pagina, producto, nombre, marca, categoria, color, termino, resultados, dim, valor, extra, origen, dispositivo, vid, nueva, bot, interno)
    values (x->>'tipo', left(x->>'pagina', 60), left(x->>'producto', 40), left(x->>'nombre', 120), left(upper(x->>'marca'), 60), left(x->>'categoria', 30), left(x->>'color', 40),
      nullif(left(lower(btrim(regexp_replace(coalesce(x->>'termino', ''), '\s+', ' ', 'g'))), 100), ''),
      case when (x->>'resultados') ~ '^\d{1,6}$' then (x->>'resultados')::int end,
      left(x->>'dim', 20), left(x->>'valor', 80), left(x->>'extra', 60), left(x->>'origen', 60), left(x->>'dispositivo', 10), left(x->>'vid', 40),
      coalesce((x->>'nueva') = 'true', false), coalesce((x->>'bot') = 'true', false), coalesce((x->>'interno') = 'true', false));
  end loop;
  if random() < 0.002 then perform resumir_eventos(); end if;
end $$;
grant execute on function public.registrar_eventos(jsonb) to anon, authenticated;

-- Cifras del panel: período [p_desde, p_hasta) y el período anterior de igual largo. Solo administradores (es_admin).
create or replace function public.analytics(p_desde timestamptz, p_hasta timestamptz, p_bots boolean default false, p_internos boolean default false)
returns jsonb language plpgsql stable security invoker set search_path = public as $$
declare v_prev timestamptz := p_desde - (p_hasta - p_desde); r jsonb;
begin
  if not public.es_admin() then raise exception 'sin permiso'; end if;
  with e as (
    select *, (ts >= p_desde) as act from eventos
    where ts >= v_prev and ts < p_hasta and (p_bots or not bot) and (p_internos or not interno)
  ), a as materialized (select * from e where act)
  select jsonb_build_object(
    'totales', jsonb_build_object(
      'actual', (select jsonb_build_object('paginas', count(*) filter (where tipo='pagina'), 'sesiones', count(*) filter (where tipo='pagina' and nueva), 'visitantes', count(distinct vid) filter (where tipo='pagina'),
        'vistas_producto', count(*) filter (where tipo='producto'), 'cotizaciones', count(*) filter (where tipo='cotizar'), 'envios', count(*) filter (where tipo='envio'), 'wa', count(*) filter (where tipo='wa'), 'busquedas', count(*) filter (where tipo='busqueda')) from e where act),
      'anterior', (select jsonb_build_object('paginas', count(*) filter (where tipo='pagina'), 'sesiones', count(*) filter (where tipo='pagina' and nueva), 'visitantes', count(distinct vid) filter (where tipo='pagina'),
        'vistas_producto', count(*) filter (where tipo='producto'), 'cotizaciones', count(*) filter (where tipo='cotizar'), 'envios', count(*) filter (where tipo='envio'), 'wa', count(*) filter (where tipo='wa'), 'busquedas', count(*) filter (where tipo='busqueda')) from e where not act)),
    'dias', coalesce((select jsonb_agg(t order by t.d) from (select (ts at time zone 'America/Asuncion')::date d, count(*) filter (where tipo='pagina') paginas, count(*) filter (where tipo='pagina' and nueva) sesiones, count(distinct vid) filter (where tipo='pagina') visitantes from a group by 1) t), '[]'),
    'horas', coalesce((select jsonb_agg(t order by t.h) from (select extract(hour from ts at time zone 'America/Asuncion')::int h, count(*) n from a where tipo='pagina' group by 1) t), '[]'),
    'semana', coalesce((select jsonb_agg(t order by t.dow) from (select extract(dow from ts at time zone 'America/Asuncion')::int dow, count(*) n from a where tipo='pagina' group by 1) t), '[]'),
    'paginas', coalesce((select jsonb_agg(t order by t.n desc) from (select pagina, count(*) n, count(distinct vid) visitantes from a where tipo='pagina' group by 1 order by 2 desc limit 20) t), '[]'),
    'productos', coalesce((select jsonb_agg(t order by t.vistas desc, t.ultima desc nulls last, t.cotizados desc) from (
        select producto, max(nombre) nombre, max(marca) marca, count(*) filter (where tipo='producto') vistas, count(*) filter (where tipo='cotizar') cotizados, count(*) filter (where tipo='envio_item') enviados, max(ts) filter (where tipo='producto') ultima, max(ts) filter (where tipo='cotizar') ultima_cotizacion
        from a where producto is not null and tipo in ('producto','cotizar','envio_item') group by producto order by vistas desc, ultima desc nulls last, cotizados desc limit 300) t), '[]'),
    'marcas', coalesce((select jsonb_agg(t order by t.vistas desc, t.ultima desc nulls last) from (select marca, count(*) filter (where tipo='producto') vistas, count(*) filter (where tipo='cotizar') cotizados, max(ts) filter (where tipo='producto') ultima from a where marca is not null and marca <> '' and tipo in ('producto','cotizar') group by marca order by vistas desc, ultima desc nulls last limit 50) t), '[]'),
    'categorias', coalesce((select jsonb_agg(t order by t.vistas desc) from (select categoria, count(*) vistas from a where tipo='producto' and categoria is not null group by 1 order by 2 desc) t), '[]'),
    'busquedas', coalesce((select jsonb_agg(t order by t.n desc) from (select termino, count(*) n, count(*) filter (where resultados = 0) sin from a where tipo='busqueda' and termino is not null group by 1 order by 2 desc limit 100) t), '[]'),
    'filtros', coalesce((select jsonb_agg(t order by t.n desc) from (select dim, valor, count(*) n from a where tipo='filtro' group by 1, 2 order by 3 desc limit 100) t), '[]'),
    'origen', coalesce((select jsonb_agg(t order by t.n desc) from (select coalesce(nullif(origen, ''), 'Directo') origen, count(*) n from a where tipo='pagina' and nueva group by 1 order by 2 desc) t), '[]'),
    'dispositivo', coalesce((select jsonb_agg(t order by t.n desc) from (select coalesce(dispositivo, 'pc') dispositivo, count(*) n from a where tipo='pagina' and nueva group by 1 order by 2 desc) t), '[]'),
    'wa', coalesce((select jsonb_agg(t order by t.n desc) from (select coalesce(extra, 'otro') lugar, count(*) n from a where tipo='wa' group by 1 order by 2 desc) t), '[]')
  ) into r;
  return r;
end $$;
revoke execute on function public.analytics(timestamptz, timestamptz, boolean, boolean) from anon, public;
grant execute on function public.analytics(timestamptz, timestamptz, boolean, boolean) to authenticated;
