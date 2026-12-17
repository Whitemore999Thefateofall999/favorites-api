-- userReviews.sql
-- Task (SQL #4): join the users and reviews tables to list user names with their review text.
SELECT u.name, r.text                  -- u and r are short aliases for the table names
FROM users u
JOIN reviews r ON r.user_id = u.id;    -- match each review to the user who wrote it