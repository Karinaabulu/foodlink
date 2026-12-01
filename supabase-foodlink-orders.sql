-- FoodLink runner/order workflow (Supabase SQL Editor)
-- Run once in your FoodLink project's Supabase SQL Editor.

create table if not exists public.foodlink_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null default 'Customer',
  order_type text not null check (order_type in ('individual','group')),
  group_id uuid null,
  restaurant_name text not null,
  pickup_location text not null,
  delivery_address text not null,
  items jsonb not null default '[]'::jsonb,
  food_subtotal numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  delivery_total numeric(12,2) not null default 0,
  status text not null default 'placed'
    check (status in ('placed','accepted','going_to_pickup','picked_up','on_the_way','arrived','delivered','cancelled')),
  runner_id uuid null references auth.users(id) on delete set null,
  runner_name text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.foodlink_runners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'FoodLink Runner',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.foodlink_runners enable row level security;

drop policy if exists "runners read their own profile" on public.foodlink_runners;
create policy "runners read their own profile"
  on public.foodlink_runners for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "users register themselves as runners" on public.foodlink_runners;
create policy "users register themselves as runners"
  on public.foodlink_runners for insert to authenticated
  with check (user_id = auth.uid());

create index if not exists foodlink_orders_customer_idx
  on public.foodlink_orders(customer_id, created_at desc);
create index if not exists foodlink_orders_runner_idx
  on public.foodlink_orders(runner_id, status);
create index if not exists foodlink_orders_available_idx
  on public.foodlink_orders(status, created_at)
  where runner_id is null and status = 'placed';

alter table public.foodlink_orders enable row level security;

grant select, insert, update on public.foodlink_orders to authenticated;
grant select, insert on public.foodlink_runners to authenticated;

drop policy if exists "customers create their own foodlink orders" on public.foodlink_orders;
create policy "customers create their own foodlink orders"
  on public.foodlink_orders for insert to authenticated
  with check (customer_id = auth.uid() and runner_id is null and status = 'placed');

drop policy if exists "customers and runners read relevant foodlink orders" on public.foodlink_orders;
create policy "customers and runners read relevant foodlink orders"
  on public.foodlink_orders for select to authenticated
  using (
    customer_id = auth.uid()
    or (
      runner_id is null and status = 'placed'
      and exists (
        select 1 from public.foodlink_runners r
        where r.user_id = auth.uid() and r.is_active = true
      )
    )
    or runner_id = auth.uid()
  );

drop policy if exists "runners accept and update assigned foodlink orders" on public.foodlink_orders;
create policy "runners accept and update assigned foodlink orders"
  on public.foodlink_orders for update to authenticated
  using (
    (
      runner_id is null and status = 'placed'
      and exists (
        select 1 from public.foodlink_runners r
        where r.user_id = auth.uid() and r.is_active = true
      )
    )
    or (
      runner_id = auth.uid()
      and exists (
        select 1 from public.foodlink_runners r
        where r.user_id = auth.uid() and r.is_active = true
      )
    )
  )
  with check (
    runner_id = auth.uid()
    and exists (
      select 1 from public.foodlink_runners r
      where r.user_id = auth.uid() and r.is_active = true
    )
  );

-- Enable realtime updates for customer tracking and runner request lists.
do $$
begin
  alter publication supabase_realtime add table public.foodlink_orders;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
