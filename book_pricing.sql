-- The Book · editable pricing (Adventure Fuel project cjixvpcoivfipmgmvomi, where the admin login lives).
-- Public can read active rows; only admins (profiles.role = 'admin') can change them. Adds one table; changes nothing else.
create table if not exists public.book_pricing (
  key text primary key check (key ~ '^[a-z_]{2,30}$'),
  tier text not null check (tier in ('Free','Spotlight','Sponsor','Service')),
  name text not null check (length(name) between 1 and 60),
  price_cents integer check (price_cents is null or price_cents between 0 and 10000000),
  billing text not null check (billing in ('forever','month','one_time','custom')),
  blurb text check (length(blurb) <= 300),
  features text[] not null default '{}' check (array_length(features,1) is null or array_length(features,1) <= 8),
  is_addon boolean not null default false,
  sort integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.book_pricing enable row level security;
drop policy if exists book_pricing_read on public.book_pricing;
create policy book_pricing_read on public.book_pricing for select to anon, authenticated using (active or public.is_admin());
drop policy if exists book_pricing_admin on public.book_pricing;
create policy book_pricing_admin on public.book_pricing for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.book_pricing from anon, authenticated;
grant select on public.book_pricing to anon, authenticated;
grant insert, update on public.book_pricing to authenticated;

create or replace function public.book_pricing_stamp() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists book_pricing_stamp on public.book_pricing;
create trigger book_pricing_stamp before insert or update on public.book_pricing for each row execute function public.book_pricing_stamp();

-- Locked by the owners Dec 6, 2026. Prices change from the admin page, not here.
insert into public.book_pricing (key, tier, name, price_cents, billing, blurb, features, is_addon, sort) values
 ('free','Free','Free Listing',0,'forever','Every business gets a free listing. Claim it to control your info.',
   array['Your listing in The Book','Photos on your listing','Post deals and events','Control your hours, phone and links'],false,10),
 ('spotlight','Spotlight','Video Spotlight',4000,'month','Move from photos to video. The upgrade is the guarantee.',
   array['A ~30-second video profile in the feed (free listings show photos only)','Gold Spotlight treatment','Pinned above free listings','Your real, live viewer numbers'],false,20),
 ('interview','Spotlight','On-Site Interview + Virtual Tour',5000,'one_time','One-time add-on to the Video Spotlight.',
   array['Our team comes out and interviews you in your space','The interview and a virtual tour are added to your profile'],true,30),
 ('tour_video','Service','Virtual Tour Video',22500,'one_time','We create a virtual tour video of your business.',
   array['We film your space','A finished virtual tour video you can use anywhere'],false,40),
 ('sponsor','Sponsor','Sponsors & Big Dogs',null,'custom','Presenting sponsorships, section and city takeovers.',
   array['Presenting sponsorships','Section and city takeovers','Packages built around you'],false,50)
on conflict (key) do nothing;

select key, tier, name, price_cents, billing, is_addon from public.book_pricing order by sort;
