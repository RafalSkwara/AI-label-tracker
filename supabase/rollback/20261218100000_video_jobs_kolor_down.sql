-- Rollback of 20261218100000_video_jobs_kolor.sql. Kolor jobs are archived first (no row is removed);
-- the constraint is then restored with 'kolor' still allowed for archived rows, so nothing breaks.
-- The Kolor Records project stays (archive it in the app if unwanted).

update public.video_jobs set archived_at = coalesce(archived_at, now()) where brand = 'kolor';
