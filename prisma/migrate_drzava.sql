-- Korak 1: Unesi Srbiju i Grčku
INSERT INTO Drzava (naziv, kod, centarLat, centarLng, zoomNivo) VALUES
  ('Srbija', 'RS', 44.0165, 21.0059, 7),
  ('Grčka',  'GR', 39.0742, 21.8243, 7);

-- Korak 2: Sve postojeće oblasti su srpske lokacije → poveži sa Srbijom
UPDATE Oblast o
INNER JOIN Drzava d ON d.kod = 'RS'
SET o.drzavaId = d.id;

-- Korak 3: Sve postojeće nekretnine su u Srbiji → poveži sa Srbijom
UPDATE Nekretnina n
INNER JOIN Drzava d ON d.kod = 'RS'
SET n.drzavaId = d.id;
