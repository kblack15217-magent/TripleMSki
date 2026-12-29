-- Parents can log their own ski days. A parent's skier profile lives in the
-- same table as kids (so ski_days, stats, and badges work unchanged), linked
-- to their Google account instead of a PIN.
ALTER TABLE kids ADD COLUMN parent_user_id text UNIQUE REFERENCES "user"(id) ON DELETE CASCADE;
ALTER TABLE kids ALTER COLUMN pin_hash DROP NOT NULL;
ALTER TABLE kids ADD CONSTRAINT kids_pin_or_parent
  CHECK (parent_user_id IS NOT NULL OR pin_hash IS NOT NULL);
