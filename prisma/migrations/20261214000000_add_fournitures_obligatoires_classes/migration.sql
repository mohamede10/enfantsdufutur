-- Add per-class toggle for mandatory supplies (fournitures obligatoires)
-- Default TRUE preserves existing behavior (mandatory supplies auto-added).
ALTER TABLE "classes"
ADD COLUMN IF NOT EXISTS "fournitures_obligatoires" BOOLEAN NOT NULL DEFAULT TRUE;
