UPDATE academies
SET hero_image = '/assets/heroes/academy-' || id || '.jpg'
WHERE id BETWEEN 1 AND 8;
