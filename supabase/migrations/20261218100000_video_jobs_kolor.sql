-- Kolor Records: third channel in "Wideo" (Polish pop label, several fictional artists). Jobs use brand 'kolor';
-- the pipeline renders them like CMV songs (Polish lyrics alignment) and uploads with YT_KOLOR_REFRESH_TOKEN.
-- Also adds the channel as a project (owner = owner of Contents May Vary) so published videos show up in the tracker.
-- Additive. Rollback: supabase/rollback/20261218100000_video_jobs_kolor_down.sql

alter table public.video_jobs drop constraint video_jobs_brand_check;
alter table public.video_jobs add constraint video_jobs_brand_check check (brand in ('cmv', 'kolor', 'slowfall'));

insert into public.projects (slug, name, niche, kind, status, owner_id)
select 'kolor-records', 'Kolor Records', 'Polski pop, różni wykonawcy (wytwórnia)', 'yt_channel', 'aktywny', owner_id
from public.projects where slug = 'contents-may-vary'
on conflict (slug) do nothing;
