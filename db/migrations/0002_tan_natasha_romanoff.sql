CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
--> statement-breakpoint
CREATE TABLE "content_embeddings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_id" text NOT NULL,
	"content_type" text NOT NULL,
	"chunk_index" integer NOT NULL,
	"chunk_content" text NOT NULL,
	"embedding" extensions.vector(384) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "embeddings_content_id_idx" ON "content_embeddings" USING btree ("content_id");
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.match_embeddings(
  query_embedding extensions.vector(384),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  content_id text,
  content_type text,
  chunk_index int,
  chunk_content text,
  similarity float
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ce.id,
    ce.content_id,
    ce.content_type,
    ce.chunk_index,
    ce.chunk_content,
    1 - (ce.embedding OPERATOR(extensions.<=>) query_embedding) AS similarity
  FROM public.content_embeddings ce
  WHERE 1 - (ce.embedding OPERATOR(extensions.<=>) query_embedding) > match_threshold
  ORDER BY ce.embedding OPERATOR(extensions.<=>) query_embedding
  LIMIT match_count;
END;
$$;
