-- Each skier's own equipment. Skis first; add more kinds to the check later.
CREATE TABLE gear (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kid_id      uuid NOT NULL REFERENCES kids(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('ski')),
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  archived_at timestamptz,  -- removed by the skier, but kept so old ski days still show it
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX gear_active_name_idx ON gear(kid_id, kind, lower(name)) WHERE archived_at IS NULL;

ALTER TABLE kids ADD COLUMN default_ski_id uuid REFERENCES gear(id) ON DELETE SET NULL;
ALTER TABLE ski_days ADD COLUMN ski_id uuid REFERENCES gear(id) ON DELETE SET NULL;
CREATE INDEX ski_days_ski_id_idx ON ski_days(ski_id);
