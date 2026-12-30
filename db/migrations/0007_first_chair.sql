-- Whether the skier rode the very first chairlift of the day.
ALTER TABLE ski_days ADD COLUMN first_chair boolean NOT NULL DEFAULT false;
