-- Korak 1: Kreiraj tipove za Glavni Portal (ako ne postoje)
INSERT INTO TipNekretnine (firmaId, naziv)
SELECT f.id, v.naziv
FROM Firma f
CROSS JOIN (
  SELECT 'Stan'  AS naziv UNION ALL
  SELECT 'Kuća'  UNION ALL
  SELECT 'Lokal' UNION ALL
  SELECT 'Plac'
) v
WHERE f.isCentral = 1
  AND NOT EXISTS (SELECT 1 FROM TipNekretnine WHERE firmaId = f.id LIMIT 1);

-- Korak 2: Kreiraj oblasti za Glavni Portal (ako ne postoje)
INSERT INTO Oblast (firmaId, naziv)
SELECT f.id, v.naziv
FROM Firma f
CROSS JOIN (
  SELECT 'Vračar'      AS naziv UNION ALL
  SELECT 'Novi Beograd' UNION ALL
  SELECT 'Zvezdara'     UNION ALL
  SELECT 'Voždovac'     UNION ALL
  SELECT 'Stari Grad'
) v
WHERE f.isCentral = 1
  AND NOT EXISTS (SELECT 1 FROM Oblast WHERE firmaId = f.id LIMIT 1);

-- Korak 3: Poveži SUPER_ADMIN korisnika sa Glavni Portal firmom
UPDATE Korisnik k
INNER JOIN Firma f ON f.isCentral = 1
SET k.firmaId = f.id
WHERE k.role = 'SUPER_ADMIN'
  AND k.firmaId IS NULL;
