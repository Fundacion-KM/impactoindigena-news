-- Fuentes · TANDA A, desactivar 17 feeds muertos. Una sola transacción con guardas.
--
-- TANDA A: 17 feeds muertos, probados por dos lecturas independientes (el respaldo del 28-nov y la
-- sonda del 2-dic desde otro equipo) o por una regla del código (robots.txt de UFRO, que
-- prohíbe `/noticias/` al rastreador). No requieren decisión de nadie: no cambian lo que el
-- lector ve. Cada uno con su motivo en `.plans/2026-12-02_auditoria-fuentes.csv`.
--
-- Lo corre el director en AWS (receta de reference-base-produccion-aws; no imprimir la URL):
--   psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" \
--        -v ON_ERROR_STOP=1 -f 2026-12-02_fuentes-aplicar-a.sql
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

-- Guarda 1: las 17 filas existen (un id mal pegado no puede pasar desapercibido).
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3');
  IF n <> 17 THEN
    RAISE EXCEPTION 'Se esperaban 17 feeds y hay %. Revisar antes de seguir.', n;
  END IF;
END $$;

-- Guarda 2: ninguno publicó nada en los últimos 90 días (medido en la base de AWS, hoy).
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM stories
   WHERE feed_id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3')
     AND status = 'published' AND created_at >= now() - interval '90 days';
  IF n > 0 THEN
    RAISE EXCEPTION 'Estos feeds publicaron % notas en 90 días: no se desactivan sin mirarlos.', n;
  END IF;
END $$;

-- Antes
SELECT btrim(title) AS fuente, active FROM feeds WHERE id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3') ORDER BY title;

UPDATE feeds SET active = false, updated_at = now()
 WHERE active AND id IN (
  '87fc5c51-c6a5-48b3-a49f-f35cb55e3546', -- Al Jazeera – Indigenous,
  '548e5df7-b8df-4eda-b4be-7981ab1635dd', -- DOCIP Weekly News,
  'cfcf103a-8420-45be-8a3c-089a6cafb81a', -- Americas Quarterly,
  'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', -- CIDRAP,
  '332721a2-ea7e-460e-8656-730beca8889c', -- Canal Abierto · feed de búsqueda "mapuche",
  '650c4c42-2e7d-400c-b392-d7b482ce32db', -- First Peoples Worldwide,
  '09d87142-9da7-4d85-a406-be79d7860fca', -- Front Line Defenders,
  'ba53e4dd-7d13-40df-968b-8e08043f4d6f', -- La Angostura Digital · feed de búsqueda "mapuche",
  'f813fd10-66e5-4792-b557-fe798f4033c7', -- Municipalidad de Angol · prensa municipal,
  '248d9abb-c88b-417f-85f6-7d59aebc7a9d', -- Municipalidad de Gorbea,
  'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', -- Naciones Unidas,
  'b10bb911-7116-4fb4-a760-05e4431c312f', -- Sernatur,
  '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', -- Servindi,
  'd15ee76f-d0e4-41d7-947f-dd611a79c09f', -- Servindi,
  'acf74cb9-09fe-4692-90f7-cb4184a32089', -- The Daily Star,
  '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', -- UNEP,
  'ac836ed4-2a1c-4625-a933-e601ac09c4f3'  -- Universidad de La Frontera · noticias
 );

-- Guarda 3: el UPDATE tocó TODAS. Si quedó alguna activa (por ejemplo un id que no coincidió),
-- se deshace todo en vez de dejar la limpieza a medias sin que se note.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE active AND id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3');
  IF n <> 0 THEN
    RAISE EXCEPTION 'Quedaron % feeds activos tras el UPDATE; se deshace la transacción.', n;
  END IF;
END $$;

-- Después (esperado: activas = 0).
SELECT count(*) FILTER (WHERE active) AS activas, count(*) AS total
  FROM feeds WHERE id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3');

COMMIT;

-- REVERSIÓN (si hay que volver atrás; usar la marca impresa arriba):
--   UPDATE feeds SET active = true
--    WHERE id IN ('87fc5c51-c6a5-48b3-a49f-f35cb55e3546', '548e5df7-b8df-4eda-b4be-7981ab1635dd', 'cfcf103a-8420-45be-8a3c-089a6cafb81a', 'af23ab26-5a8e-4f51-9f90-a8f4e04e5f33', '332721a2-ea7e-460e-8656-730beca8889c', '650c4c42-2e7d-400c-b392-d7b482ce32db', '09d87142-9da7-4d85-a406-be79d7860fca', 'ba53e4dd-7d13-40df-968b-8e08043f4d6f', 'f813fd10-66e5-4792-b557-fe798f4033c7', '248d9abb-c88b-417f-85f6-7d59aebc7a9d', 'aec8acdc-8ae0-4ce4-bb47-479d20e6e1a6', 'b10bb911-7116-4fb4-a760-05e4431c312f', '1e4c2bc9-c594-45eb-97fb-e63c5f73c087', 'd15ee76f-d0e4-41d7-947f-dd611a79c09f', 'acf74cb9-09fe-4692-90f7-cb4184a32089', '86914a34-a1a2-4ad3-957a-8a0e204ff7f1', 'ac836ed4-2a1c-4625-a933-e601ac09c4f3')
--      AND updated_at >= '<marca_de_esta_limpieza>';
