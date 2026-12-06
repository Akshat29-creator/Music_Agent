CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.track_embeddings (
  track_id text PRIMARY KEY,
  yt_id text NOT NULL,
  embedding vector(768) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_track_embeddings_ivfflat
  ON public.track_embeddings USING hnsw (embedding vector_cosine_ops);
