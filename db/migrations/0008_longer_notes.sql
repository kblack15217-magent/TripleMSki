-- Notes on a ski day can be up to 5000 characters (was 500).
ALTER TABLE ski_days DROP CONSTRAINT ski_days_notes_check;
ALTER TABLE ski_days ADD CONSTRAINT ski_days_notes_check CHECK (char_length(notes) <= 5000);
