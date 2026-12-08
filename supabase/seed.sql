-- Zonas y mesas iniciales. Cantidades de ejemplo: se editan después desde el panel admin
-- (o cambiando los rangos aquí antes de cargar).
insert into zonas (nombre) values
  ('Discoteca'),          -- 1: salón interior
  ('Terraza'),            -- 2: segundo piso, abierta
  ('Pasillo'),            -- 3: al lado de la discoteca
  ('Frente');             -- 4: afuera, frente a la discoteca

-- Mesas 1-10 Discoteca, 11-20 Terraza, 21-24 Pasillo, 25-28 Frente (por confirmar)
insert into mesas (numero, zona_id) select n, 1 from generate_series(1, 10) n;
insert into mesas (numero, zona_id) select n, 2 from generate_series(11, 20) n;
insert into mesas (numero, zona_id) select n, 3 from generate_series(21, 24) n;
insert into mesas (numero, zona_id) select n, 4 from generate_series(25, 28) n;
