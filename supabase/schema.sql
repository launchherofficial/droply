-- ============================================================
-- Droply — Complete Database Schema
-- Run this ONE file in Supabase SQL Editor. Safe to re-run —
-- every statement either creates-if-missing or updates in place.
-- ============================================================

create table if not exists shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  slug text unique not null,
  shop_name text not null,
  logo_url text,
  profile_image_url text,
  hero_headline text default 'Fresh bakes, made to order.',
  hero_subheadline text default 'Browse this week''s menu, place your preorder, and pick up your treats during the selected pickup window.',
  button_text text default 'Order now',
  secondary_button_enabled boolean default false,
  secondary_button_text text default 'Next drop',
  primary_color text default '#F65B83',
  font_heading text default 'Playfair Display',
  font_body text default 'Inter',
  pickup_day text,
  pickup_window_start time,
  pickup_window_end time,
  pickup_address text,
  pickup_instructions text,
  parking_note text,
  allow_pickup_time_choice boolean default true,
  offers_pickup boolean not null default true,
  offers_delivery boolean not null default false,
  delivery_notes text,
  delivery_fee_cents integer default 0,
  etransfer_email text,
  venmo_handle text,
  cashapp_handle text,
  paypal_handle text,
  other_payment_notes text,
  faqs jsonb default '[]'::jsonb,
  confirmation_email_subject text default 'Order confirmed with {shop_name}',
  confirmation_email_message text default 'Hi {customer_name}, your order has been sent. Total: {total}. Please send payment via: {payment_instructions}. Your order is not confirmed as paid until the baker marks it paid.',
  closed_message text default 'This drop is currently closed for orders. Check back soon!',
  is_published boolean not null default false,
  plan text default 'starter',
  subscription_status text default 'trialing',
  trial_ends_at timestamptz default now() + interval '2 days',
  stripe_customer_id text,
  stripe_subscription_id text,
  canceled_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table shops add column if not exists offers_pickup boolean not null default true;
alter table shops add column if not exists offers_delivery boolean not null default false;
alter table shops add column if not exists delivery_notes text;
alter table shops add column if not exists delivery_fee_cents integer default 0;
alter table shops add column if not exists confirmation_email_subject text default 'Order confirmed with {shop_name}';
alter table shops add column if not exists confirmation_email_message text default 'Hi {customer_name}, your order has been sent. Total: {total}. Please send payment via: {payment_instructions}. Your order is not confirmed as paid until the baker marks it paid.';
alter table shops add column if not exists closed_message text default 'This drop is currently closed for orders. Check back soon!';
alter table shops add column if not exists is_published boolean not null default false;
alter table shops add column if not exists canceled_at timestamptz;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  name text not null,
  description text,
  price_cents integer not null,
  image_url text,
  category text,
  quantity_limit integer,
  quantity_sold integer not null default 0,
  is_active boolean default true,
  display_order integer default 0,
  is_box boolean not null default false,
  box_slot_count integer,
  is_inquiry boolean not null default false,
  created_at timestamptz default now()
);
alter table products add column if not exists quantity_sold integer not null default 0;
alter table products add column if not exists is_box boolean not null default false;
alter table products add column if not exists box_slot_count integer;
alter table products add column if not exists is_inquiry boolean not null default false;

create table if not exists box_options (
  id uuid primary key default gen_random_uuid(),
  box_product_id uuid references products(id) on delete cascade not null,
  included_product_id uuid references products(id) on delete cascade not null,
  max_quantity integer not null default 1,
  created_at timestamptz default now()
);

create table if not exists drops (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  name text not null,
  status text default 'draft',
  preorder_opens_at timestamptz,
  preorder_closes_at timestamptz,
  pickup_date date,
  pickup_start_time time,
  pickup_end_time time,
  max_orders integer,
  order_count integer default 0,
  waitlist_enabled boolean default false,
  uses_multiple_slots boolean not null default false,
  created_at timestamptz default now()
);
alter table drops add column if not exists uses_multiple_slots boolean not null default false;

create table if not exists pickup_slots (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references drops(id) on delete cascade not null,
  pickup_date date,
  start_time time,
  end_time time,
  max_orders integer,
  order_count integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  drop_id uuid references drops(id) on delete set null,
  pickup_slot_id uuid references pickup_slots(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  fulfillment_type text not null default 'pickup',
  delivery_address text,
  pickup_time text,
  notes text,
  allergen_notes text,
  total_cents integer not null,
  payment_status text default 'unpaid',
  fulfillment_status text default 'pending',
  payment_method text default 'manual',
  selected_payment_method text,
  created_at timestamptz default now()
);
alter table orders add column if not exists pickup_slot_id uuid references pickup_slots(id) on delete set null;
alter table orders add column if not exists selected_payment_method text;
alter table orders add column if not exists fulfillment_type text not null default 'pickup';
alter table orders add column if not exists delivery_address text;

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade not null,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  quantity integer not null,
  unit_price_cents integer not null,
  created_at timestamptz default now()
);

create table if not exists order_item_box_selections (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid references order_items(id) on delete cascade not null,
  included_product_id uuid references products(id) on delete set null,
  product_name text not null,
  quantity integer not null
);

create table if not exists waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  drop_id uuid references drops(id) on delete cascade,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  created_at timestamptz default now()
);

create table if not exists cancellation_feedback (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  reason text not null,
  accepted_retention_offer boolean default false,
  created_at timestamptz default now()
);

create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops(id) on delete cascade not null,
  product_id uuid references products(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table shops enable row level security;
alter table products enable row level security;
alter table box_options enable row level security;
alter table drops enable row level security;
alter table pickup_slots enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_item_box_selections enable row level security;
alter table waitlist_entries enable row level security;
alter table cancellation_feedback enable row level security;
alter table inquiries enable row level security;

drop policy if exists "Public can view active shops" on shops;
create policy "Public can view active shops" on shops for select using (true);
drop policy if exists "Owner can manage own shop" on shops;
create policy "Owner can manage own shop" on shops for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Public can view active products" on products;
create policy "Public can view active products" on products for select using (
  exists (select 1 from shops where shops.id = products.shop_id)
);
drop policy if exists "Owner can manage own products" on products;
create policy "Owner can manage own products" on products for all using (
  exists (select 1 from shops where shops.id = products.shop_id and shops.user_id = auth.uid())
) with check (
  exists (select 1 from shops where shops.id = products.shop_id and shops.user_id = auth.uid())
);

drop policy if exists "Public can view box options" on box_options;
create policy "Public can view box options" on box_options for select using (true);
drop policy if exists "Owner can manage own box options" on box_options;
create policy "Owner can manage own box options" on box_options for all using (
  exists (select 1 from products join shops on shops.id = products.shop_id
          where products.id = box_options.box_product_id and shops.user_id = auth.uid())
) with check (
  exists (select 1 from products join shops on shops.id = products.shop_id
          where products.id = box_options.box_product_id and shops.user_id = auth.uid())
);

drop policy if exists "Public can view open drops" on drops;
create policy "Public can view open drops" on drops for select using (true);
drop policy if exists "Owner can manage own drops" on drops;
create policy "Owner can manage own drops" on drops for all using (
  exists (select 1 from shops where shops.id = drops.shop_id and shops.user_id = auth.uid())
) with check (
  exists (select 1 from shops where shops.id = drops.shop_id and shops.user_id = auth.uid())
);

drop policy if exists "Public can view pickup slots" on pickup_slots;
create policy "Public can view pickup slots" on pickup_slots for select using (true);
drop policy if exists "Owner can manage own pickup slots" on pickup_slots;
create policy "Owner can manage own pickup slots" on pickup_slots for all using (
  exists (select 1 from drops join shops on shops.id = drops.shop_id
          where drops.id = pickup_slots.drop_id and shops.user_id = auth.uid())
) with check (
  exists (select 1 from drops join shops on shops.id = drops.shop_id
          where drops.id = pickup_slots.drop_id and shops.user_id = auth.uid())
);

drop policy if exists "Anyone can create an order" on orders;
create policy "Anyone can create an order" on orders for insert with check (true);
drop policy if exists "Owner can view own shop orders" on orders;
create policy "Owner can view own shop orders" on orders for select using (
  exists (select 1 from shops where shops.id = orders.shop_id and shops.user_id = auth.uid())
);
drop policy if exists "Owner can update own shop orders" on orders;
create policy "Owner can update own shop orders" on orders for update using (
  exists (select 1 from shops where shops.id = orders.shop_id and shops.user_id = auth.uid())
);

drop policy if exists "Anyone can create order items" on order_items;
create policy "Anyone can create order items" on order_items for insert with check (true);
drop policy if exists "Owner can view own order items" on order_items;
create policy "Owner can view own order items" on order_items for select using (
  exists (select 1 from orders join shops on shops.id = orders.shop_id
          where orders.id = order_items.order_id and shops.user_id = auth.uid())
);

drop policy if exists "Anyone can create box selections" on order_item_box_selections;
create policy "Anyone can create box selections" on order_item_box_selections for insert with check (true);
drop policy if exists "Owner can view own box selections" on order_item_box_selections;
create policy "Owner can view own box selections" on order_item_box_selections for select using (
  exists (select 1 from order_items join orders on orders.id = order_items.order_id
          join shops on shops.id = orders.shop_id
          where order_items.id = order_item_box_selections.order_item_id and shops.user_id = auth.uid())
);

drop policy if exists "Anyone can join a waitlist" on waitlist_entries;
create policy "Anyone can join a waitlist" on waitlist_entries for insert with check (true);
drop policy if exists "Owner can view own waitlist" on waitlist_entries;
create policy "Owner can view own waitlist" on waitlist_entries for select using (
  exists (select 1 from shops where shops.id = waitlist_entries.shop_id and shops.user_id = auth.uid())
);

drop policy if exists "Owner can log own cancellation feedback" on cancellation_feedback;
create policy "Owner can log own cancellation feedback" on cancellation_feedback for insert with check (
  exists (select 1 from shops where shops.id = cancellation_feedback.shop_id and shops.user_id = auth.uid())
);

drop policy if exists "Anyone can submit an inquiry" on inquiries;
create policy "Anyone can submit an inquiry" on inquiries for insert with check (true);
drop policy if exists "Owner can view own inquiries" on inquiries;
create policy "Owner can view own inquiries" on inquiries for select using (
  exists (select 1 from shops where shops.id = inquiries.shop_id and shops.user_id = auth.uid())
);
drop policy if exists "Owner can update own inquiries" on inquiries;
create policy "Owner can update own inquiries" on inquiries for update using (
  exists (select 1 from shops where shops.id = inquiries.shop_id and shops.user_id = auth.uid())
);

-- ============================================================
-- GRANTS — RLS alone isn't enough, Postgres also needs these
-- ============================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.shops to authenticated;
grant select on public.shops to anon;
grant select, insert, update, delete on public.products to authenticated;
grant select on public.products to anon;
grant select, insert, update, delete on public.box_options to authenticated;
grant select on public.box_options to anon;
grant select, insert, update, delete on public.drops to authenticated;
grant select on public.drops to anon;
grant select, insert, update, delete on public.pickup_slots to authenticated;
grant select on public.pickup_slots to anon;
grant select, insert, update, delete on public.orders to authenticated;
grant insert on public.orders to anon;
grant select, insert, update, delete on public.order_items to authenticated;
grant insert on public.order_items to anon;
grant select, insert, update, delete on public.order_item_box_selections to authenticated;
grant insert on public.order_item_box_selections to anon;
grant select, insert on public.waitlist_entries to authenticated;
grant insert on public.waitlist_entries to anon;
grant select, insert on public.cancellation_feedback to authenticated;
grant select, insert, update on public.inquiries to authenticated;
grant insert on public.inquiries to anon;

-- ============================================================
-- STORAGE — bucket for product/profile/logo images
-- ============================================================
insert into storage.buckets (id, name, public) values ('images', 'images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view images" on storage.objects;
create policy "Public can view images" on storage.objects for select using (bucket_id = 'images');
drop policy if exists "Authenticated users can upload images" on storage.objects;
create policy "Authenticated users can upload images" on storage.objects for insert with check (bucket_id = 'images' and auth.role() = 'authenticated');
drop policy if exists "Users can update own images" on storage.objects;
create policy "Users can update own images" on storage.objects for update using (bucket_id = 'images' and auth.uid() = owner);
drop policy if exists "Users can delete own images" on storage.objects;
create policy "Users can delete own images" on storage.objects for delete using (bucket_id = 'images' and auth.uid() = owner);

create index if not exists idx_products_shop_id on products(shop_id);
create index if not exists idx_box_options_box_product_id on box_options(box_product_id);
create index if not exists idx_drops_shop_id on drops(shop_id);
create index if not exists idx_pickup_slots_drop_id on pickup_slots(drop_id);
create index if not exists idx_orders_shop_id on orders(shop_id);
create index if not exists idx_inquiries_shop_id on inquiries(shop_id);

notify pgrst, 'reload schema';
