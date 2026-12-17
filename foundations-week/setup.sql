-- setup.sql
-- Run this first in a practice database (not your real project database).
-- It rebuilds the tables that the SQL exercises read from.
DROP TABLE IF EXISTS reviews, properties, users, admins CASCADE;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  score INT DEFAULT 0
);

CREATE TABLE properties (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL
);

CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id),
  property_id INT REFERENCES properties(id),
  text TEXT NOT NULL
);

INSERT INTO users (name, email, score) VALUES
  ('Ada', 'ada@test.com', 92),
  ('Bola', 'bola@test.com', 75),
  ('Chike', 'chike@test.com', 88),
  ('Dayo', 'dayo@test.com', 60),
  ('Efe', 'efe@test.com', 97),
  ('Femi', 'femi@test.com', 81);

INSERT INTO properties (title) VALUES
  ('Lekki Duplex'),
  ('Ikeja Flat'),
  ('Yaba Studio');

INSERT INTO reviews (user_id, property_id, text) VALUES
  (1, 1, 'Spacious and bright'),
  (2, 1, 'Great location'),
  (3, 2, 'A bit noisy'),
  (1, 3, 'Perfect for students'),
  (5, 1, 'Worth the price'),
  (4, 2, 'Needs repairs');