-- Republic Beer Garden · Pide desde tu mesa · Esquema Supabase (fase 1)
-- Mesas por zona, cuenta abierta por mesa, pedidos (rondas), llamadas al mesonero, pagos.
-- Precios en USD; los montos en Bs se calculan con la tasa del día.

create extension if not exists pgcrypto;

-- ---------- Configuración y personal ----------
create table zonas (
  id serial primary key,
  nombre text not null unique            -- Terraza, Planta alta, Planta baja, Lateral...
);

create table mesas (
  id serial primary key,
  numero int not null unique,
  zona_id int references zonas(id),
  token text not null unique default encode(gen_random_bytes(9), 'base64'),  -- va en el QR; no se adivina
  activa boolean not null default true
);

create type rol_personal as enum ('mesonero', 'caja', 'admin', 'cocina', 'barra');

create table personal (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  rol rol_personal not null,
  activo boolean not null default true
);

-- Mesonero asignado a cada mesa en el turno (la caja o el admin lo cambian)
alter table mesas add column mesonero_id uuid references personal(user_id);

create table tasas (
  fecha date primary key,
  bs_por_usd numeric(12,4) not null,
  fuente text not null default 'BCV'
);

-- ---------- Carta e inventario ----------
create type estacion as enum ('Cocina', 'Parrilla', 'Pizzas', 'Barra');

create table categorias (
  id text primary key,
  nombre text not null,
  orden int not null default 0,
  estacion estacion not null
);

create table productos (
  id text primary key,                     -- mismos ids que data/carta.json
  categoria_id text not null references categorias(id),
  nombre text not null,
  descripcion text,
  precio_usd numeric(10,2) not null,
  variantes jsonb,                         -- [{label:'Tobo de 10', price: 12, unidades: 10}, {label:'Unidad', price:1.5}]
  alcohol boolean not null default false,
  disponible boolean not null default true,
  stock int,                               -- null = no se controla stock
  stock_minimo int
);

-- ---------- Cuentas, pedidos y llamadas ----------
create type estado_cuenta as enum ('abierta', 'por_pagar', 'cerrada');

create table cuentas (                     -- la "cuenta abierta" de una mesa, o de un grupo sin mesa
  id uuid primary key default gen_random_uuid(),
  mesa_id int references mesas(id),        -- null = cuenta suelta (barra, de pie en la discoteca...)
  nombre text,                             -- para cuentas sueltas: "Barra · Carlos", "4 del tobo junto a la cabina"
  zona_id int references zonas(id),        -- dónde están, para que el mesonero los ubique
  check (mesa_id is not null or nombre is not null),
  estado estado_cuenta not null default 'abierta',
  abierta_por uuid references personal(user_id),   -- el mesonero que abre la mesa
  mesonero_id uuid references personal(user_id),   -- quién atiende esta cuenta (por defecto, el de la mesa)
  abierta_en timestamptz not null default now(),
  cerrada_en timestamptz,
  factura_nombre text,
  factura_rif text
);
create unique index una_cuenta_abierta_por_mesa on cuentas(mesa_id) where estado <> 'cerrada';

create type estado_pedido as enum ('enviado', 'preparando', 'listo', 'entregado', 'cancelado');

create table pedidos (                     -- cada ronda dentro de la cuenta
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references cuentas(id),
  numero serial,
  estado estado_pedido not null default 'enviado',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table pedido_lineas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos(id) on delete cascade,
  producto_id text not null references productos(id),
  nombre text not null,                    -- copia al momento del pedido
  variante text,
  cantidad int not null check (cantidad between 1 and 99),
  precio_unit_usd numeric(10,2) not null,  -- copia al momento del pedido
  extras jsonb,
  nota text,
  estacion estacion not null
);

create type estado_llamada as enum ('pendiente', 'atendida');
create type motivo_llamada as enum ('mesonero', 'cuenta', 'punto_de_venta');

create table llamadas (
  id uuid primary key default gen_random_uuid(),
  mesa_id int not null references mesas(id),
  cuenta_id uuid references cuentas(id),
  motivo motivo_llamada not null default 'mesonero',
  detalle text,                            -- opcional: 'limpiar', 'traer algo', 'otro'
  estado estado_llamada not null default 'pendiente',
  creada_en timestamptz not null default now(),
  atendida_por uuid references personal(user_id),
  atendida_en timestamptz
);

-- Instrucciones de la caja a un mesonero: "lleva esto a la 14", "cobra en la terraza"...
create type estado_tarea as enum ('pendiente', 'vista', 'hecha');
create table tareas (
  id uuid primary key default gen_random_uuid(),
  para uuid not null references personal(user_id),
  de uuid references personal(user_id),
  cuenta_id uuid references cuentas(id),
  texto text not null,
  estado estado_tarea not null default 'pendiente',
  creada_en timestamptz not null default now(),
  hecha_en timestamptz
);

-- ---------- Pagos ----------
create type medio_pago as enum ('pago_movil', 'debito', 'usd_efectivo');
create type estado_pago as enum ('por_verificar', 'confirmado', 'rechazado');

create table pagos (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references cuentas(id),
  medio medio_pago not null,
  monto_usd numeric(10,2) not null,
  monto_bs numeric(14,2),
  tasa numeric(12,4),
  referencia text,                         -- Pago Móvil: últimos dígitos de la referencia
  banco_origen text,
  captura_path text,                       -- foto opcional del comprobante (Supabase Storage)
  telefono_origen text,
  propina_usd numeric(10,2) not null default 0,
  estado estado_pago not null default 'por_verificar',  -- caja o mesonero lo confirman a mano (fase 1)
  creado_en timestamptz not null default now(),
  verificado_por uuid references personal(user_id),
  verificado_en timestamptz
);

-- ---------- Vista: total de cada cuenta ----------
create view cuentas_totales with (security_invoker = true) as
select c.id as cuenta_id, c.mesa_id, c.nombre, c.zona_id, c.mesonero_id, c.estado,
  coalesce(sum(l.cantidad * l.precio_unit_usd) filter (where p.estado <> 'cancelado'), 0) as consumo_usd,
  coalesce((select sum(pg.monto_usd) from pagos pg where pg.cuenta_id = c.id and pg.estado = 'confirmado'), 0) as pagado_usd
from cuentas c
left join pedidos p on p.cuenta_id = c.id
left join pedido_lineas l on l.pedido_id = p.id
group by c.id;

-- ---------- Descuento de stock al pedir ----------
create function descontar_stock() returns trigger language plpgsql as $$
begin
  -- una variante puede gastar varias unidades: {"label":"Tobo de 10","price":12,"unidades":10}
  update productos p set stock = p.stock - new.cantidad * coalesce(
           (select (v->>'unidades')::int from jsonb_array_elements(p.variantes) v where v->>'label' = new.variante), 1),
         disponible = case when p.stock - new.cantidad * coalesce(
           (select (v->>'unidades')::int from jsonb_array_elements(p.variantes) v where v->>'label' = new.variante), 1) <= 0
           then false else p.disponible end
   where p.id = new.producto_id and p.stock is not null;
  return new;
end $$;
create trigger trg_descontar_stock after insert on pedido_lineas
  for each row execute function descontar_stock();

-- ---------- Seguridad (RLS) ----------
-- El cliente no inicia sesión: entra con el token de la mesa y todo lo hace por funciones RPC
-- (abajo) que validan el token. El personal inicia sesión y ve todo según su rol.
create function es_personal() returns boolean language sql stable security definer as $$
  select exists (select 1 from personal where user_id = auth.uid() and activo)
$$;
create function mi_rol() returns rol_personal language sql stable security definer as $$
  select rol from personal where user_id = auth.uid() and activo
$$;

alter table zonas enable row level security;
alter table mesas enable row level security;
alter table personal enable row level security;
alter table tasas enable row level security;
alter table categorias enable row level security;
alter table productos enable row level security;
alter table cuentas enable row level security;
alter table pedidos enable row level security;
alter table pedido_lineas enable row level security;
alter table llamadas enable row level security;
alter table pagos enable row level security;
alter table tareas enable row level security;

-- Carta y tasa: lectura pública
create policy carta_publica on categorias for select using (true);
create policy productos_publicos on productos for select using (true);
create policy tasa_publica on tasas for select using (true);
create policy zonas_publicas on zonas for select using (true);

-- Personal: acceso completo (afinar por rol más adelante)
create policy personal_todo_mesas on mesas for all using (es_personal()) with check (es_personal());
create policy personal_lee_personal on personal for select using (es_personal());
-- Solo el admin crea, edita o desactiva mesoneros, cajas y demás
create policy admin_gestiona_personal on personal for all using (mi_rol() = 'admin') with check (mi_rol() = 'admin');
create policy admin_gestiona_zonas on zonas for all using (mi_rol() = 'admin') with check (mi_rol() = 'admin');
create policy admin_gestiona_categorias on categorias for all using (mi_rol() = 'admin') with check (mi_rol() = 'admin');
-- Tareas: caja y admin las mandan; cada mesonero ve y marca las suyas
create policy tareas_ver on tareas for select using (para = auth.uid() or mi_rol() in ('caja', 'admin'));
create policy tareas_crear on tareas for insert with check (mi_rol() in ('caja', 'admin'));
create policy tareas_actualizar on tareas for update using (para = auth.uid() or mi_rol() in ('caja', 'admin'));
create policy personal_todo_tasas on tasas for all using (es_personal()) with check (es_personal());
create policy personal_todo_productos on productos for all using (es_personal()) with check (es_personal());
create policy personal_todo_cuentas on cuentas for all using (es_personal()) with check (es_personal());
create policy personal_todo_pedidos on pedidos for all using (es_personal()) with check (es_personal());
create policy personal_todo_lineas on pedido_lineas for all using (es_personal()) with check (es_personal());
create policy personal_todo_llamadas on llamadas for all using (es_personal()) with check (es_personal());
create policy personal_todo_pagos on pagos for all using (es_personal()) with check (es_personal());

-- ---------- RPC del cliente (validan el token del QR) ----------
create function mesa_por_token(p_token text) returns mesas language sql stable security definer as $$
  select * from mesas where token = p_token and activa
$$;

create function cliente_estado(p_token text) returns jsonb language plpgsql stable security definer as $$
declare m mesas; c cuentas;
begin
  m := mesa_por_token(p_token);
  if m.id is null then raise exception 'Mesa no válida'; end if;
  select * into c from cuentas where mesa_id = m.id and estado <> 'cerrada';
  return jsonb_build_object(
    'mesa', m.numero,
    'cuenta', case when c.id is null then null else jsonb_build_object(
      'id', c.id, 'estado', c.estado,
      'totales', (select to_jsonb(t) from cuentas_totales t where t.cuenta_id = c.id),
      'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'numero', p.numero, 'estado', p.estado,
                    'lineas', (select jsonb_agg(to_jsonb(l)) from pedido_lineas l where l.pedido_id = p.id))
                    order by p.creado_en), '[]') from pedidos p where p.cuenta_id = c.id)) end);
end $$;

-- Agrega las líneas de una ronda; el precio lo pone el servidor, nunca el teléfono.
create function agregar_lineas(p_pedido uuid, p_lineas jsonb) returns void language plpgsql security definer as $$
declare l jsonb; pr productos; v_precio numeric;
begin
  for l in select * from jsonb_array_elements(p_lineas) loop
    select * into pr from productos where id = l->>'producto_id';
    if pr.id is null or not pr.disponible then raise exception 'Agotado: %', l->>'producto_id'; end if;
    v_precio := coalesce((select (v->>'price')::numeric from jsonb_array_elements(pr.variantes) v
                          where v->>'label' = l->>'variante'), pr.precio_usd);
    insert into pedido_lineas(pedido_id, producto_id, nombre, variante, cantidad, precio_unit_usd, extras, nota, estacion)
    values (p_pedido, pr.id, pr.nombre, l->>'variante', (l->>'cantidad')::int, v_precio, l->'extras', l->>'nota',
            (select estacion from categorias where id = pr.categoria_id));
  end loop;
end $$;
revoke execute on function agregar_lineas(uuid, jsonb) from public, anon;

-- Envía una ronda. Si la mesa no tiene cuenta abierta, la abre (cuando exijamos que el mesonero
-- la abra primero, se cambia esto por un error).
create function cliente_pedir(p_token text, p_lineas jsonb) returns uuid language plpgsql security definer as $$
declare m mesas; v_cuenta uuid; v_pedido uuid;
begin
  m := mesa_por_token(p_token);
  if m.id is null then raise exception 'Mesa no válida'; end if;
  select id into v_cuenta from cuentas where mesa_id = m.id and estado = 'abierta';
  if v_cuenta is null then insert into cuentas(mesa_id, zona_id, mesonero_id) values (m.id, m.zona_id, m.mesonero_id) returning id into v_cuenta; end if;
  insert into pedidos(cuenta_id) values (v_cuenta) returning id into v_pedido;
  perform agregar_lineas(v_pedido, p_lineas);
  return v_pedido;
end $$;

create function cliente_llamar(p_token text, p_motivo motivo_llamada default 'mesonero', p_detalle text default null) returns void
language plpgsql security definer as $$
declare m mesas;
begin
  m := mesa_por_token(p_token);
  if m.id is null then raise exception 'Mesa no válida'; end if;
  if exists (select 1 from llamadas where mesa_id = m.id and estado = 'pendiente'
             and motivo = p_motivo and creada_en > now() - interval '1 minute') then
    -- segundo toque: no duplica, solo completa el detalle si ahora lo dijo
    update llamadas set detalle = coalesce(p_detalle, detalle)
     where mesa_id = m.id and estado = 'pendiente' and motivo = p_motivo;
    return;
  end if;
  insert into llamadas(mesa_id, cuenta_id, motivo, detalle)
  values (m.id, (select id from cuentas where mesa_id = m.id and estado <> 'cerrada'), p_motivo, p_detalle);
end $$;

-- Pago Móvil: el cliente reporta la referencia; la caja lo confirma en su vista.
create function cliente_reportar_pago_movil(p_token text, p_monto_usd numeric, p_referencia text,
  p_banco text, p_telefono text, p_propina_usd numeric default 0, p_captura_path text default null) returns uuid
language plpgsql security definer as $$
declare m mesas; v_cuenta uuid; v_tasa numeric; v_pago uuid;
begin
  m := mesa_por_token(p_token);
  if m.id is null then raise exception 'Mesa no válida'; end if;
  select id into v_cuenta from cuentas where mesa_id = m.id and estado <> 'cerrada';
  if v_cuenta is null then raise exception 'La mesa no tiene cuenta abierta'; end if;
  select bs_por_usd into v_tasa from tasas order by fecha desc limit 1;
  insert into pagos(cuenta_id, medio, monto_usd, monto_bs, tasa, referencia, banco_origen, telefono_origen, propina_usd, captura_path)
  values (v_cuenta, 'pago_movil', p_monto_usd, round((p_monto_usd + p_propina_usd) * v_tasa, 2), v_tasa,
          p_referencia, p_banco, p_telefono, p_propina_usd, p_captura_path)
  returning id into v_pago;
  update cuentas set estado = 'por_pagar' where id = v_cuenta;
  return v_pago;
end $$;

-- ---------- RPC del personal ----------
-- Abre una cuenta suelta (sin mesa) o la cuenta de una mesa.
create function personal_abrir_cuenta(p_nombre text default null, p_zona_id int default null, p_mesa_numero int default null)
returns uuid language plpgsql security definer as $$
declare v_mesa int; v_cuenta uuid;
begin
  if not es_personal() then raise exception 'Solo personal'; end if;
  if p_mesa_numero is not null then select id into v_mesa from mesas where numero = p_mesa_numero; end if;
  insert into cuentas(mesa_id, nombre, zona_id, abierta_por, mesonero_id)
  values (v_mesa, nullif(trim(p_nombre), ''), coalesce(p_zona_id, (select zona_id from mesas where id = v_mesa)), auth.uid(),
          coalesce((select mesonero_id from mesas where id = v_mesa), case when mi_rol() = 'mesonero' then auth.uid() end))
  returning id into v_cuenta;
  return v_cuenta;
end $$;

-- El mesonero anota una ronda en cualquier cuenta (con o sin mesa).
create function personal_pedir(p_cuenta uuid, p_lineas jsonb) returns uuid language plpgsql security definer as $$
declare v_pedido uuid;
begin
  if not es_personal() then raise exception 'Solo personal'; end if;
  if not exists (select 1 from cuentas where id = p_cuenta and estado = 'abierta') then raise exception 'Cuenta no abierta'; end if;
  insert into pedidos(cuenta_id) values (p_cuenta) returning id into v_pedido;
  perform agregar_lineas(v_pedido, p_lineas);
  return v_pedido;
end $$;

-- Pasa una cuenta suelta a una mesa cuando el grupo consigue sitio.
create function personal_asignar_mesa(p_cuenta uuid, p_mesa_numero int) returns void language plpgsql security definer as $$
begin
  if not es_personal() then raise exception 'Solo personal'; end if;
  update cuentas set mesa_id = (select id from mesas where numero = p_mesa_numero),
         zona_id = (select zona_id from mesas where numero = p_mesa_numero)
   where id = p_cuenta and estado <> 'cerrada';
end $$;

-- Tiempo real para los paneles del personal
alter publication supabase_realtime add table pedidos, pedido_lineas, llamadas, pagos, cuentas, productos, tareas, mesas;
