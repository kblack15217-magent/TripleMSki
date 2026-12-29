-- A free-text note on each ski day, edited separately from the rest of the day.
ALTER TABLE ski_days ADD COLUMN notes text CHECK (char_length(notes) <= 500);
