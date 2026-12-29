-- A family groups parents (Google accounts) and their kids.
CREATE TABLE families (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  kid_code    text NOT NULL UNIQUE,   -- kids type this once per device
  invite_code text NOT NULL UNIQUE,   -- a second parent uses this to join
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE family_parents (
  user_id   text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now()
);

-- Kid profiles: nickname + avatar only. No emails, no real names required.
CREATE TABLE kids (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id       uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  nickname        text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 24),
  avatar          text NOT NULL,
  pin_hash        text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (family_id, nickname)
);

-- Kid login sessions. Only a hash of the token is stored.
CREATE TABLE kid_sessions (
  token_hash text PRIMARY KEY,
  kid_id     uuid NOT NULL REFERENCES kids(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX kid_sessions_kid_id_idx ON kid_sessions(kid_id);

-- One row per kid, per day, per resort.
CREATE TABLE ski_days (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kid_id         uuid NOT NULL REFERENCES kids(id) ON DELETE CASCADE,
  day            date NOT NULL,
  resort_slug    text NOT NULL,
  runs           integer NOT NULL CHECK (runs BETWEEN 0 AND 300),
  favorite_trail text CHECK (char_length(favorite_trail) <= 60),
  mood           text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kid_id, day, resort_slug)
);
CREATE INDEX ski_days_kid_day_idx ON ski_days(kid_id, day DESC);
