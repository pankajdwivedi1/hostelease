-- Additive, non-destructive migration for Phase 2 (512-D ArcFace MobileFaceNet embeddings).
-- Safe to run multiple times. Does NOT alter or clear existing 128-D face_descriptor data.
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS face_descriptor_512 DOUBLE PRECISION[] NOT NULL DEFAULT '{}'::DOUBLE PRECISION[];
