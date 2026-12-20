-- Sample properties for testing the Favorites API.
-- Database: favorites_db
-- Prevent duplicate properties when executed again.

INSERT INTO properties (title, location, price)
SELECT v.title, v.location, v.price
FROM (VALUES
  ('Lekki Duplex', 'Lekki, Lagos', 85000000),
  ('Ikeja Flat', 'Ikeja, Lagos', 32000000),
  ('Yaba Studio', 'Yaba, Lagos', 18000000),
  ('Victoria Island Penthouse', 'Victoria Island, Lagos', 250000000),
  ('Surulere Bungalow', 'Surulere, Lagos', 45000000),
  ('Ajah Terrace', 'Ajah, Lagos', 38000000),
  ('Maitama Villa', 'Maitama, Abuja', 190000000),
  ('GRA Apartment', 'GRA, Port Harcourt', 27000000)
) AS v(title, location, price)
WHERE NOT EXISTS (
  SELECT 1 FROM properties p WHERE p.title = v.title
);

-- Display all available properties.
SELECT id, title, location, price
FROM properties
ORDER BY title;
