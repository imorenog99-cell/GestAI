begin;
create table public.g_members (
 user_id uuid primary key references auth.users on delete cascade,
 shop uuid not null, can_edit boolean not null default false
);
create table public.g_items (
 id uuid primary key default gen_random_uuid(), shop uuid not null,
 product text not null, color text not null, size text not null,
 stock integer not null check(stock between 0 and 999999),
 price integer not null check(price between 0 and 99999900),
 cost integer not null check(cost between 0 and 99999900),
 version bigint not null default 1,
 check(length(trim(product)) between 1 and 60 and length(trim(color)) between 1 and 24 and length(trim(size)) between 1 and 10)
);
create unique index g_variant on public.g_items(shop,lower(product),lower(color),lower(size));
create table public.g_orders (
 id uuid primary key, shop uuid not null, name text not null,
 customer text not null check(length(customer)<=100),
 quantity integer not null check(quantity between 1 and 999999),
 price bigint not null, cost bigint not null, created_at timestamptz not null default now(),
 status text not null default 'Pendiente' check(status in ('Pendiente','Enviado','Entregado'))
);
alter table public.g_members enable row level security;
alter table public.g_items enable row level security;
alter table public.g_orders enable row level security;
revoke all on public.g_members,public.g_items,public.g_orders from public,anon,authenticated;
grant select on public.g_members,public.g_items,public.g_orders to authenticated;
create policy own_membership on public.g_members for select to authenticated using(user_id=auth.uid());
create policy own_stock on public.g_items for select to authenticated using(shop=(select m.shop from public.g_members m where user_id=auth.uid()));
create policy own_orders on public.g_orders for select to authenticated using(shop=(select m.shop from public.g_members m where user_id=auth.uid()));

create function public.g_write(op text, payload jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 m public.g_members;
 r public.g_items;
 q integer;
 target uuid := (payload->>'id')::uuid;
begin
 select * into strict m from public.g_members where user_id=auth.uid() for share;
 if op='item' and m.can_edit then
   if target is null then
     insert into public.g_items(shop,product,color,size,stock,price,cost)
     values(m.shop,trim(payload->>'product'),trim(payload->>'color'),trim(payload->>'size'),(payload->>'stock')::int,(payload->>'price')::int,(payload->>'cost')::int);
   else
     update public.g_items set product=trim(payload->>'product'),color=trim(payload->>'color'),size=trim(payload->>'size'),
       stock=(payload->>'stock')::int,price=(payload->>'price')::int,cost=(payload->>'cost')::int,version=version+1
     where id=target and shop=m.shop and version=(payload->>'version')::bigint;
     if not found then raise exception 'Conflicto'; end if;
   end if;
 elsif op='sell' then
   q:=(payload->>'quantity')::int;
   update public.g_items set stock=stock-q,version=version+1
   where id=target and shop=m.shop and q>0 and stock>=q and version=(payload->>'version')::bigint returning * into strict r;
   insert into public.g_orders(id,shop,name,customer,quantity,price,cost)
   values((payload->>'request')::uuid,m.shop,r.product||' · '||r.color||' · '||r.size,trim(payload->>'customer'),q,r.price::bigint*q,r.cost::bigint*q);
 elsif op='advance' then
   update public.g_orders set status=case status when 'Pendiente' then 'Enviado' else 'Entregado' end
   where shop=m.shop and id=target and status=payload->>'status' and status<>'Entregado';
   if not found then raise exception 'Conflicto'; end if;
 else raise exception 'Operación no permitida';
 end if;
end $$;
revoke all on function public.g_write(text,jsonb) from public,anon;
grant execute on function public.g_write(text,jsonb) to authenticated;
commit;
