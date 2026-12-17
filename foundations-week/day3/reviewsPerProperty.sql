-- reviewsPerProperty.sql
-- Task (SQL #3): count how many reviews exist per property.
SELECT p.title, COUNT(r.id) AS review_count   -- COUNT counts the review rows in each group
FROM properties p
LEFT JOIN reviews r ON r.property_id = p.id   -- LEFT JOIN keeps properties that have 0 reviews
GROUP BY p.id, p.title                        -- one result row per property
ORDER BY review_count DESC;                   -- most reviewed first