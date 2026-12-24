-- BORRADOR SIN DESPLEGAR. Antes de conectar la app falta completar y validar
-- proveedores, clientes y fechas de cambio de estado de pedidos como registros
-- independientes. Las vistas provisionales sobre JSON ya exponen parte de los datos.
-- Contrato de backend.cjs: g_members autoriza, g_workspace guarda el estado y
-- g_messages registra mensajes. Solo g_save(expected,payload) modifica el estado.
-- Sustituye a g_write. El inventario reside en state.items, sin tabla g_items.
-- g_orders, g_customers y g_suppliers son vistas limitadas por las políticas de la tienda.
-- Instalación nueva. Ejecutar una vez en un proyecto de pruebas vacío.
begin;
create table public.g_members(
 user_id uuid primary key references auth.users on delete cascade,
 shop uuid not null, can_edit boolean not null default false
);
create table public.g_workspace(
 shop uuid primary key default gen_random_uuid(), name text not null,
 revision bigint not null default 0,
 state jsonb not null default '{"items":[],"sales":[],"suppliers":[],"lastOrder":0}',
 check(jsonb_typeof(state)='object' and state ?& array['items','sales','suppliers','lastOrder']
 and jsonb_typeof(state->'items')='array' and jsonb_typeof(state->'sales')='array'
 and jsonb_typeof(state->'suppliers')='array')
);
alter table public.g_members add foreign key(shop) references public.g_workspace(shop);
alter table public.g_members enable row level security;
alter table public.g_workspace enable row level security;
revoke all on public.g_members,public.g_workspace from public, anon, authenticated;
grant select on public.g_members,public.g_workspace to authenticated;
create policy own_member on public.g_members for select to authenticated using(user_id=(select auth.uid()));
create policy own_shop on public.g_workspace for select to authenticated using(shop in (select m.shop from public.g_members m where user_id=(select auth.uid())));
-- La revisión evita sobrescribir otra sesión. Requiere permiso de edición en la tienda.
create function public.g_save(expected bigint, payload jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare result bigint;
begin
 if payload is null or expected is null then raise exception 'Missing payload or revision'; end if;
 if exists(select from jsonb_array_elements(payload->'items') r where (r->>'stock')::int<0)
 or exists(select from jsonb_array_elements(payload->'sales') r group by r->>'number' having count(*)>1)
 then raise exception 'Invalid inventory or order'; end if;
 update public.g_workspace w set state=payload,revision=revision+1
 where revision=expected and exists(select from public.g_members m where m.user_id=auth.uid() and m.shop=w.shop and m.can_edit)
 and (payload->>'lastOrder')::bigint >= (state->>'lastOrder')::bigint
 returning revision into strict result;
 return result;
end $$;
revoke all on function public.g_save(bigint,jsonb) from public,anon;
grant execute on function public.g_save(bigint,jsonb) to authenticated;
create view public.g_suppliers with(security_invoker=true) as
 select shop,s->>'name' as name,s->>'email' as email from public.g_workspace cross join lateral jsonb_array_elements(state->'suppliers') s;
create view public.g_customers with(security_invoker=true) as
 select shop,s->>'customerId' as customer_id,s->>'customer' as name,count(*) as orders from public.g_workspace cross join lateral jsonb_array_elements(state->'sales') s
 where nullif(s->>'customerId','') is not null group by 1,2,3;
create view public.g_orders with(security_invoker=true) as
 select shop,(s->>'number')::bigint as number,s->>'customerId' as customer_id,s->>'customer' as customer,s->'lines' as lines,s->>'status' as status,
 to_timestamp((s->>'date')::double precision/1000) as created_at,
 to_timestamp((s->'events'->>'Enviado')::double precision/1000) as shipped_at,
 to_timestamp((s->'events'->>'Entregado')::double precision/1000) as delivered_at,
 (s->>'price')::bigint as total_cents, s->>'payment' as payment from public.g_workspace cross join lateral jsonb_array_elements(state->'sales') s;
revoke all on public.g_suppliers,public.g_customers,public.g_orders from public,anon;
grant select on public.g_suppliers,public.g_customers,public.g_orders to authenticated;
create table public.g_messages(
 shop uuid references public.g_workspace not null, ch int not null check(ch in(1,2)),
 peer text not null, mid text not null, body text not null, ts bigint not null, mine boolean not null,
 primary key(shop,ch,mid)
);
alter table public.g_messages enable row level security;
revoke all on public.g_messages from public,anon,authenticated;
grant select on public.g_messages to authenticated;
grant select,insert on public.g_messages to service_role;
create policy own_messages on public.g_messages for select to authenticated using(shop in (select shop from public.g_members where user_id=auth.uid()));
commit;
