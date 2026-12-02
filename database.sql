BEGIN;
CREATE TABLE IF NOT EXISTS customers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  stock integer NOT NULL CHECK (stock >= 0)
);
CREATE TABLE IF NOT EXISTS orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  request_id uuid NOT NULL,
  blends jsonb NOT NULL,
  total integer NOT NULL CHECK (total > 0),
  delivery_address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, request_id)
);
INSERT INTO products VALUES
  ('doodh','Doodh Patti',850,60), ('masala','Masala Chai',950,60),
  ('kahwa','Kashmiri Kahwa',1050,45), ('green','Green Tea',800,50)
ON CONFLICT (id) DO NOTHING;
COMMIT;
