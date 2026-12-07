-- Client Websites — lets Qp Digital clients who already have a website built
-- by Qp Digital log in and control it from their dashboard: business details,
-- opening hours, announcement banner, product/service catalogue, images and
-- enquiries. Not a Stripe product — Qp Digital staff (ADMIN_EMAILS) create a
-- site and assign it to the client's account by email.
--
-- The client's website itself (static HTML or any stack) reads its live
-- content from the public endpoint /api/sites/<slug>/content via the drop-in
-- script public/qp-site.js, and posts enquiries to /api/sites/<slug>/enquiries.
-- Run after 0004_profiles_email.sql (assignment looks accounts up by email).

create table if not exists public.client_sites (
  id uuid primary key default gen_random_uuid(),

  -- Who can log in and edit it. Null until Qp Digital assigns an account.
  -- A client can own several sites.
  owner_id uuid references auth.users (id) on delete set null,

  -- Public identifier used in /api/sites/<slug>/... Unique platform-wide.
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),

  name text not null,
  -- The client's live domain, for reference/display (e.g. "mobixpert.co.uk").
  domain text,
  status text not null default 'active'
    check (status in ('active', 'paused')),

  -- Live, editable text fields as a flat { key: value } object. Standard keys
  -- are defined in lib/website/fields.ts; anything extra is declared per-site
  -- in field_defs below.
  content jsonb not null default '{}'::jsonb,

  -- Extra editable fields Qp Digital adds for this particular site:
  -- [{ "key": "hero_title", "label": "Homepage headline", "type": "text" }]
  field_defs jsonb not null default '[]'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists client_sites_owner_idx on public.client_sites (owner_id);

alter table public.client_sites enable row level security;

-- Owners can see their own site. All writes go through server actions that
-- check ownership/admin status and use the service-role client, so owners
-- cannot change slug, owner or field definitions by calling PostgREST directly.
create policy "Owner can view own sites"
  on public.client_sites for select
  using (auth.uid() = owner_id);

drop trigger if exists set_updated_at on public.client_sites;
create trigger set_updated_at before update on public.client_sites
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products / services / catalogue items shown on the site. Live immediately.
create table if not exists public.site_products (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.client_sites (id) on delete cascade,
  name text not null,
  description text,
  category text,
  price numeric(10, 2),
  price_label text, -- free-text override, e.g. "From £25" or "POA"
  image_url text,
  availability text not null default 'in_stock'
    check (availability in ('in_stock', 'low_stock', 'out_of_stock')),
  featured boolean not null default false,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_products_site_idx on public.site_products (site_id, sort_order);

alter table public.site_products enable row level security;

create policy "Owner can view own site products"
  on public.site_products for select
  using (exists (
    select 1 from public.client_sites s
    where s.id = site_id and s.owner_id = auth.uid()
  ));

drop trigger if exists set_updated_at on public.site_products;
create trigger set_updated_at before update on public.site_products
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Enquiries / orders submitted from the live website's forms. Inserted by the
-- public endpoint via the service-role client (visitors are unauthenticated).
create table if not exists public.site_enquiries (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.client_sites (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  message text,
  subject text, -- e.g. the product they asked about
  status text not null default 'new'
    check (status in ('new', 'in_progress', 'done')),
  created_at timestamptz not null default now()
);

create index if not exists site_enquiries_site_idx on public.site_enquiries (site_id, created_at desc);

alter table public.site_enquiries enable row level security;

create policy "Owner can view own site enquiries"
  on public.site_enquiries for select
  using (exists (
    select 1 from public.client_sites s
    where s.id = site_id and s.owner_id = auth.uid()
  ));

-- ---------------------------------------------------------------------------
-- Uploaded images (logos, product photos, gallery). Stored in a public bucket
-- so the live website can load them directly; uploads/deletes are performed
-- server-side after an ownership check, under the path <site_id>/<file>.
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do nothing;

create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.client_sites (id) on delete cascade,
  path text not null,       -- storage object path inside the site-media bucket
  url text not null,        -- public URL
  filename text not null,
  size_bytes integer,
  created_at timestamptz not null default now()
);

create index if not exists site_media_site_idx on public.site_media (site_id, created_at desc);

alter table public.site_media enable row level security;

create policy "Owner can view own site media"
  on public.site_media for select
  using (exists (
    select 1 from public.client_sites s
    where s.id = site_id and s.owner_id = auth.uid()
  ));

-- ---------------------------------------------------------------------------
-- Access codes: Qp Digital staff generate a code per site and hand it to the
-- client, who enters it at /access to sign straight in to their site's
-- controls (no password). Only a SHA-256 hash is stored; the code itself is
-- shown once at creation. Redeemed server-side via the service-role client.
create table if not exists public.site_access_codes (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.client_sites (id) on delete cascade,
  code_hash text not null unique,
  code_hint text not null,          -- last 4 characters, for the admin list
  label text,
  revoked boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists site_access_codes_site_idx on public.site_access_codes (site_id);

-- No policies: RLS on with no policy = nobody but the service role can read it.
alter table public.site_access_codes enable row level security;
