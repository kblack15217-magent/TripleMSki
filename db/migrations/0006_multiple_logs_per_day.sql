-- A skier can log the same day more than once, even at the same mountain
-- (morning, a break, then night skiing). An optional label tells the logs apart.
ALTER TABLE ski_days DROP CONSTRAINT ski_days_kid_id_day_resort_slug_key;
ALTER TABLE ski_days ADD COLUMN label text CHECK (char_length(label) BETWEEN 1 AND 30);
