-- Fase 1: lo que la vista del cliente necesita ver de su mesa, y el bucket de comprobantes.

-- Estado de la mesa para el cliente: ahora incluye zona, mesonero, pagos y tasa del día.
create or replace function cliente_estado(p_token text) returns jsonb language plpgsql stable security definer as $$
declare m mesas; c cuentas;
begin
  m := mesa_por_token(p_token);
  if m.id is null then raise exception 'Mesa no válida'; end if;
  select * into c from cuentas where mesa_id = m.id and estado <> 'cerrada';
  return jsonb_build_object(
    'mesa', m.numero,
    'zona', (select nombre from zonas where id = m.zona_id),
    'mesonero', (select nombre from personal where user_id = coalesce(c.mesonero_id, m.mesonero_id)),
    'tasa', (select bs_por_usd from tasas order by fecha desc limit 1),
    'cuenta', case when c.id is null then null else jsonb_build_object(
      'id', c.id, 'estado', c.estado,
      'totales', (select to_jsonb(t) from cuentas_totales t where t.cuenta_id = c.id),
      'pagos', (select coalesce(jsonb_agg(to_jsonb(pg) - 'telefono_origen' - 'banco_origen' order by pg.creado_en), '[]') from pagos pg where pg.cuenta_id = c.id),
      'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'numero', p.numero, 'estado', p.estado, 'creado_en', p.creado_en,
                    'lineas', (select jsonb_agg(to_jsonb(l)) from pedido_lineas l where l.pedido_id = p.id))
                    order by p.creado_en), '[]') from pedidos p where p.cuenta_id = c.id)) end);
end $$;

-- Pago en la mesa (débito con el punto o dólares): lo registra el personal y queda por verificar.
create function personal_registrar_pago(p_cuenta uuid, p_medio medio_pago, p_monto_usd numeric) returns uuid
language plpgsql security definer as $$
declare v_tasa numeric; v_pago uuid;
begin
  if not es_personal() then raise exception 'Solo personal'; end if;
  select bs_por_usd into v_tasa from tasas order by fecha desc limit 1;
  insert into pagos(cuenta_id, medio, monto_usd, monto_bs, tasa)
  values (p_cuenta, p_medio, p_monto_usd, case when p_medio = 'debito' then round(p_monto_usd * v_tasa, 2) end, v_tasa)
  returning id into v_pago;
  update cuentas set estado = 'por_pagar' where id = p_cuenta;
  return v_pago;
end $$;

-- Comprobantes de Pago Móvil: el cliente (anónimo) solo puede subir; solo el personal puede verlos.
insert into storage.buckets (id, name, public) values ('comprobantes', 'comprobantes', false) on conflict do nothing;
create policy comprobantes_subir on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprobantes');
create policy comprobantes_ver on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and es_personal());
