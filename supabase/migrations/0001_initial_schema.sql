-- ============================================================================
-- Crowdfunding App Schema, Triggers, Views, Storage & RLS Migration
-- ============================================================================

-- Enable UUID extension if not already enabled
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE & AUTH TRIGGER
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  email text not null check (length(trim(email)) > 0),
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles
  for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row for both Email/Password and OAuth users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
  derived_avatar text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Creator'
  );

  derived_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  insert into public.profiles (id, name, email, avatar_url)
  values (
    new.id,
    derived_name,
    coalesce(new.email, new.id::text || '@users.noreply'),
    derived_avatar
  )
  on conflict (id) do update
    set
      name = coalesce(nullif(public.profiles.name, ''), excluded.name),
      email = coalesce(nullif(public.profiles.email, ''), excluded.email),
      avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. CAMPAIGNS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (length(trim(title)) > 0 and length(title) <= 120),
  description text not null check (length(trim(description)) > 0 and length(description) <= 300),
  story text not null check (length(trim(story)) >= 30 and length(story) <= 10000),
  category text not null check (category in ('Design', 'Technology', 'Art', 'Food', 'Community', 'Music')),
  location text not null default 'India',
  tone text not null default 'teal' check (tone in ('teal', 'pink', 'periwinkle', 'yellow', 'orange')),
  goal numeric(12, 2) not null check (goal > 0),
  end_date timestamptz not null,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  cover_image text,
  rewards jsonb not null default '[]'::jsonb,
  updates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists campaigns_user_id_idx on public.campaigns (user_id);
create index if not exists campaigns_created_at_idx on public.campaigns (created_at desc);

alter table public.campaigns enable row level security;

create policy "Campaigns are publicly readable"
  on public.campaigns
  for select
  using (true);

create policy "Logged-in users can create campaigns"
  on public.campaigns
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners can update their campaigns"
  on public.campaigns
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owners can delete their campaigns"
  on public.campaigns
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. CAMPAIGN MEDIA TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.campaign_media (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null check (length(trim(url)) > 0),
  type text not null check (type in ('image', 'video')),
  created_at timestamptz not null default now()
);

create index if not exists campaign_media_campaign_id_idx on public.campaign_media (campaign_id);

alter table public.campaign_media enable row level security;

create policy "Campaign media is publicly readable"
  on public.campaign_media
  for select
  using (true);

create policy "Campaign owners can insert media"
  on public.campaign_media
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.campaigns c
      where c.id = campaign_id
        and c.user_id = auth.uid()
    )
  );

create policy "Owners can update their campaign media"
  on public.campaign_media
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owners can delete their campaign media"
  on public.campaign_media
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. CONTRIBUTIONS TABLE (Service Role inserts only!)
-- ----------------------------------------------------------------------------
create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  razorpay_order_id text not null check (length(trim(razorpay_order_id)) > 0),
  razorpay_payment_id text not null unique check (length(trim(razorpay_payment_id)) > 0),
  status text not null default 'success' check (status in ('pending', 'success', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists contributions_user_id_idx on public.contributions (user_id);
create index if not exists contributions_campaign_id_idx on public.contributions (campaign_id);

alter table public.contributions enable row level security;

-- Users can read ONLY their own contributions.
-- No INSERT/UPDATE/DELETE policies exist for anon/authenticated:
-- only the verify-payment Edge Function (service_role) can insert rows.
create policy "Users can read only their own contributions"
  on public.contributions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. AGGREGATED CAMPAIGN STATS VIEW (Successful contributions only)
-- ----------------------------------------------------------------------------
create or replace view public.campaign_stats as
select
  c.id as campaign_id,
  coalesce(sum(co.amount) filter (where co.status = 'success'), 0)::numeric(12, 2) as amount_raised,
  count(co.id) filter (where co.status = 'success')::integer as backers_count
from public.campaigns c
left join public.contributions co on co.campaign_id = c.id
group by c.id;

grant select on public.campaign_stats to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. COMMENTS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (length(trim(content)) > 0 and length(content) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists comments_campaign_id_idx on public.comments (campaign_id, created_at desc);

alter table public.comments enable row level security;

create policy "Comments are publicly readable"
  on public.comments
  for select
  using (true);

create policy "Logged-in users can post comments"
  on public.comments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Authors can update their own comments"
  on public.comments
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authors can delete their own comments"
  on public.comments
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKET ('campaign-media') & RLS POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'campaign-media',
  'campaign-media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
  set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public read access for campaign-media"
  on storage.objects
  for select
  using (bucket_id = 'campaign-media');

create policy "Authenticated users can upload to campaign-media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'campaign-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners can update their campaign-media objects"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'campaign-media'
    and auth.uid() = owner
  );

create policy "Owners can delete their campaign-media objects"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'campaign-media'
    and auth.uid() = owner
  );
