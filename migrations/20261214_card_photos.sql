CREATE TABLE IF NOT EXISTS public.card_photos (
  id uuid PRIMARY KEY,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content bytea NOT NULL
);
CREATE INDEX IF NOT EXISTS card_photos_profile_idx ON public.card_photos(profile_id);
