-- Fuentes · TANDA B, desactivar 6 feeds sin retorno y reactivar 1. Una sola transacción con guardas.
--
-- TANDA B: 6 feeds con 0 notas publicadas en 90 días y 100 o más evaluaciones del modelo en ese
-- tiempo (1.855 en total), más la reactivación de Indigenous Environmental Network. Es
-- decisión técnica con fundamento, no necesita criterio editorial del director: ninguna es
-- voz comunitaria ni del lote local de la Araucanía (el criterio de agosto era podar
-- organismos y medios generales antes que voces comunitarias). Las seis siguen siendo
-- rastreables: se pueden reencender el día que haya una consulta temática útil.
--
-- Lo corre el director en AWS (receta de reference-base-produccion-aws; no imprimir la URL):
--   psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" \
--        -v ON_ERROR_STOP=1 -f 2026-12-02_fuentes-aplicar-b.sql
-- Si una guarda falla, la transacción entera se deshace y no cambia nada. Imprime
-- `marca_de_esta_limpieza`: guardarla, permite revertir con exactitud (ver REVERSIÓN).
--
-- DESACTIVAR NO ES BORRAR. Borrar un feed arrastra por clave foránea todas sus historias
-- (así se habrían perdido las 493 de Diario Constitucional, ver project-limpieza-feeds) y
-- no tiene vuelta. Aquí solo se pone `active = false`: el rastreo lo salta y el sitio no
-- cambia, porque ninguno de estos feeds tiene una nota publicada en los últimos 90 días
-- (la segunda guarda lo comprueba contra la base viva).

BEGIN;

SELECT now() AS marca_de_esta_limpieza;

-- Guarda 1: las 6 filas existen (un id mal pegado no puede pasar desapercibido).
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4');
  IF n <> 6 THEN
    RAISE EXCEPTION 'Se esperaban 6 feeds y hay %. Revisar antes de seguir.', n;
  END IF;
END $$;

-- Guarda 2: ninguno publicó nada en los últimos 90 días (medido en la base de AWS, hoy).
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM stories
   WHERE feed_id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4')
     AND status = 'published' AND created_at >= now() - interval '90 days';
  IF n > 0 THEN
    RAISE EXCEPTION 'Estos feeds publicaron % notas en 90 días: no se desactivan sin mirarlos.', n;
  END IF;
END $$;

-- Antes
SELECT btrim(title) AS fuente, active FROM feeds WHERE id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4') ORDER BY title;

UPDATE feeds SET active = false, updated_at = now()
 WHERE active AND id IN (
  '08586d6c-6930-4ce0-a268-e473c1ef3657', -- Lowy Interpreter,
  '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', -- CIPER Chile,
  '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', -- Minería y Desarrollo,
  'acc59e0b-9561-4b76-b703-20389b53e69c', -- Página 12,
  '9779f24f-6325-452d-accb-1969064593b1', -- Canary Media,
  '91b563ac-5f84-4037-aef0-dd7f7e9517e4'  -- Pew Research Center
 );

-- Guarda 3: el UPDATE tocó TODAS. Si quedó alguna activa (por ejemplo un id que no coincidió),
-- se deshace todo en vez de dejar la limpieza a medias sin que se note.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE active AND id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4');
  IF n <> 0 THEN
    RAISE EXCEPTION 'Quedaron % feeds activos tras el UPDATE; se deshace la transacción.', n;
  END IF;
END $$;

-- Después (esperado: activas = 0).
SELECT count(*) FILTER (WHERE active) AS activas, count(*) AS total
  FROM feeds WHERE id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4');

-- Reactivación: Indigenous Environmental Network. Hoy responde, ítem más nuevo de hoy; rindió 4 notas publicadas de 10
-- (40 %) mientras estuvo encendida, el mejor rendimiento entre los apagados.
UPDATE feeds SET active = true, updated_at = now() WHERE id = '3d23fd4c-909e-4fd5-91fc-b431bcf67e53' AND NOT active;
SELECT btrim(title) AS fuente, active FROM feeds WHERE id = '3d23fd4c-909e-4fd5-91fc-b431bcf67e53';

COMMIT;

-- REVERSIÓN (si hay que volver atrás; usar la marca impresa arriba):
--   UPDATE feeds SET active = true
--    WHERE id IN ('08586d6c-6930-4ce0-a268-e473c1ef3657', '0c2289aa-f9e2-4b94-9ecc-7832bd6ae544', '24bdef18-8671-4338-9a36-d0ed0b7ef5f1', 'acc59e0b-9561-4b76-b703-20389b53e69c', '9779f24f-6325-452d-accb-1969064593b1', '91b563ac-5f84-4037-aef0-dd7f7e9517e4')
--      AND updated_at >= '<marca_de_esta_limpieza>';
