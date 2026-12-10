-- Sample catalog for local development, loaded only by the dev profile (application-dev.yml).
-- Repeatable migration: Flyway re-runs it whenever its checksum changes, so it must be idempotent.
-- Rows are matched by slug: re-running updates them instead of duplicating them.
-- Removing a row from this file does not delete it from the database.

INSERT INTO category (name, slug)
VALUES ('Libros', 'libros'),
       ('Hogar y cocina', 'hogar-y-cocina'),
       ('Papelería', 'papeleria'),
       ('Electrónica', 'electronica'),
       ('Deportes', 'deportes')
ON CONFLICT (slug) DO UPDATE
    SET name = EXCLUDED.name;

-- The scalar subquery yields NULL for a mistyped category slug, which the NOT NULL column rejects:
-- the migration fails loudly instead of silently skipping the product, as a JOIN would.
INSERT INTO product (name, slug, description, price, image_url, category_id)
SELECT p.name,
       p.slug,
       p.description,
       p.price,
       NULL,
       (SELECT c.id FROM category c WHERE c.slug = p.category_slug)
FROM (VALUES
    ('Introducción a los algoritmos', 'introduccion-a-los-algoritmos', 'Manual de referencia sobre estructuras de datos y análisis de algoritmos.', 54.90, 'libros'),
    ('El arte de programar en Java', 'el-arte-de-programar-en-java', 'Guía práctica de programación orientada a objetos con Java moderno.', 39.50, 'libros'),
    ('Diseño de bases de datos relacionales', 'diseno-de-bases-de-datos-relacionales', 'Modelado, normalización y SQL aplicado a casos reales.', 32.00, 'libros'),
    ('Historia breve del pensamiento', 'historia-breve-del-pensamiento', 'Recorrido divulgativo por las grandes ideas de la filosofía.', 18.75, 'libros'),
    ('Cocina mediterránea en casa', 'cocina-mediterranea-en-casa', 'Cien recetas sencillas con ingredientes de temporada.', 24.90, 'libros'),
    ('Atlas ilustrado del mundo', 'atlas-ilustrado-del-mundo', 'Mapas físicos y políticos con datos actualizados de cada país.', 29.99, 'libros'),
    ('Sartén antiadherente 28 cm', 'sarten-antiadherente-28-cm', 'Sartén de aluminio forjado apta para todo tipo de cocinas.', 27.50, 'hogar-y-cocina'),
    ('Juego de cuchillos de cocina', 'juego-de-cuchillos-de-cocina', 'Set de cinco cuchillos de acero inoxidable con soporte de madera.', 45.00, 'hogar-y-cocina'),
    ('Cafetera italiana 6 tazas', 'cafetera-italiana-6-tazas', 'Cafetera de aluminio para café espresso en el fuego.', 19.90, 'hogar-y-cocina'),
    ('Tabla de cortar de bambú', 'tabla-de-cortar-de-bambu', 'Tabla resistente con canal para recoger líquidos.', 14.25, 'hogar-y-cocina'),
    ('Juego de toallas de algodón', 'juego-de-toallas-de-algodon', 'Tres toallas de algodón peinado de distintos tamaños.', 32.90, 'hogar-y-cocina'),
    ('Lámpara de mesa regulable', 'lampara-de-mesa-regulable', 'Lámpara LED con tres intensidades y brazo flexible.', 36.00, 'hogar-y-cocina'),
    ('Cuaderno de tapa dura A5', 'cuaderno-de-tapa-dura-a5', 'Cuaderno de 192 páginas con hojas punteadas.', 9.95, 'papeleria'),
    ('Set de bolígrafos de gel', 'set-de-boligrafos-de-gel', 'Doce bolígrafos de gel de colores con punta fina.', 7.50, 'papeleria'),
    ('Agenda semanal', 'agenda-semanal', 'Agenda con vista semanal, calendario anual y notas.', 15.00, 'papeleria'),
    ('Rotuladores fluorescentes', 'rotuladores-fluorescentes', 'Paquete de seis rotuladores de colores para subrayar.', 5.80, 'papeleria'),
    ('Carpeta clasificadora', 'carpeta-clasificadora', 'Carpeta de doce separadores con cierre de goma.', 8.40, 'papeleria'),
    ('Calculadora científica', 'calculadora-cientifica', 'Calculadora con 240 funciones y pantalla de dos líneas.', 21.90, 'papeleria'),
    ('Auriculares inalámbricos', 'auriculares-inalambricos', 'Auriculares con cancelación de ruido y 30 horas de batería.', 89.00, 'electronica'),
    ('Teclado mecánico compacto', 'teclado-mecanico-compacto', 'Teclado de 87 teclas con interruptores táctiles.', 64.90, 'electronica'),
    ('Ratón ergonómico', 'raton-ergonomico', 'Ratón vertical inalámbrico para reducir la tensión de la muñeca.', 34.50, 'electronica'),
    ('Cargador USB-C 65 W', 'cargador-usb-c-65-w', 'Cargador rápido compatible con portátiles y móviles.', 29.00, 'electronica'),
    ('Altavoz portátil', 'altavoz-portatil', 'Altavoz resistente al agua con sonido estéreo.', 49.90, 'electronica'),
    ('Disco SSD externo 1 TB', 'disco-ssd-externo-1-tb', 'Unidad de estado sólido portátil con conexión USB 3.2.', 99.00, 'electronica'),
    ('Esterilla de yoga', 'esterilla-de-yoga', 'Esterilla antideslizante de 6 mm con correa de transporte.', 22.00, 'deportes'),
    ('Mancuernas ajustables', 'mancuernas-ajustables', 'Par de mancuernas regulables de 2 a 10 kg.', 59.90, 'deportes'),
    ('Botella térmica 750 ml', 'botella-termica-750-ml', 'Botella de acero que mantiene la temperatura 12 horas.', 17.50, 'deportes'),
    ('Comba de velocidad', 'comba-de-velocidad', 'Cuerda para saltar con rodamientos y longitud ajustable.', 9.90, 'deportes'),
    ('Balón de fútbol talla 5', 'balon-de-futbol-talla-5', 'Balón cosido a máquina para césped natural y artificial.', 25.00, 'deportes'),
    ('Mochila deportiva 30 L', 'mochila-deportiva-30-l', 'Mochila ligera con compartimento para calzado.', 38.00, 'deportes')
) AS p (name, slug, description, price, category_slug)
ON CONFLICT (slug) DO UPDATE
    SET name        = EXCLUDED.name,
        description = EXCLUDED.description,
        price       = EXCLUDED.price,
        image_url   = EXCLUDED.image_url,
        category_id = EXCLUDED.category_id;
