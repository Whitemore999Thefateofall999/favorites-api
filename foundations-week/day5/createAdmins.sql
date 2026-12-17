-- createAdmins.sql
-- Task (SQL #5): create a new table admins with name, email and created_at columns.
CREATE TABLE admins (
  id SERIAL PRIMARY KEY,                  -- unique id, filled in automatically
  name VARCHAR(100) NOT NULL,             -- required text, up to 100 characters
  email VARCHAR(150) UNIQUE NOT NULL,     -- required, and no two admins may share an email
  created_at TIMESTAMP DEFAULT NOW()      -- set to the current time when a row is added
);

-- To check it works (run once):
-- INSERT INTO admins (name, email) VALUES ('George', 'george@test.com');
-- SELECT * FROM admins;