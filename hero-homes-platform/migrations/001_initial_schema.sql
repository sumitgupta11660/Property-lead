CREATE TABLE IF NOT EXISTS site_content (
  id smallint PRIMARY KEY CHECK (id = 1),
  content jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY,
  name varchar(100) NOT NULL,
  phone varchar(30) NOT NULL,
  email varchar(160),
  intent varchar(120) NOT NULL,
  message varchar(1000),
  status varchar(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  source varchar(500)
);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_status_created_at_idx ON leads (status, created_at DESC);

CREATE TABLE IF NOT EXISTS team_users (
  id uuid PRIMARY KEY,
  email varchar(160) NOT NULL UNIQUE,
  name varchar(100) NOT NULL,
  role varchar(20) NOT NULL CHECK (role IN ('admin', 'editor')),
  password_salt varchar(64) NOT NULL,
  password_hash varchar(128) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
