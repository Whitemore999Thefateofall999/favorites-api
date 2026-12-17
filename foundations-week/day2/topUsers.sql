-- topUsers.sql
-- Task (SQL #2): get the top 5 users by score from the users table.
SELECT *
FROM users
ORDER BY score DESC   -- DESC = highest score first
LIMIT 5;              -- keep only the first 5 rows