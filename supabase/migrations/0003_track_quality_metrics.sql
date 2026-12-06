-- Add YouTube Music popularity & review quality columns for smarter mood-matched selection
alter table public.tracks
  add column if not exists view_count bigint,
  add column if not exists like_count bigint,
  add column if not exists comment_count int,
  add column if not exists quality_score numeric default 50,
  add column if not exists mood_review text;

create index if not exists idx_tracks_quality_score on public.tracks (quality_score desc);
