-- Fuentes · TANDA C, desactivar 12 feeds que fallan desde Azure y desde AWS y no publicaron nada en 90 días.
-- Una sola transacción con guardas.
--
-- DECISIÓN DEL DIRECTOR (6-dic-2026, ítem 6C26 del plan consolidado: «Sí, los 12»). Sale de los
-- 24 «REVISAR» de la auditoría del 2-dic, medidos con los datos de AWS el 5 y 6-dic
-- (fuentes-aws-2026-12-03.csv, resultados en el Anexo C.2 del plan). Los 12:
--   · HTTP 403 desde las dos IP (6): Diálogo Chino LatAm, IPBES, IPCC y las municipalidades de
--     Curarrehue, Freire y Perquenco.
--   · Tiempo agotado (4): Corparaucanía, Ministerio de Agricultura (búsqueda), Municipalidad de
--     Villarrica y SOFO.
--   · HTTP 520 (1): IPRI.  · Extracción (1): Municipalidad de Los Sauces (sitemap).
-- La fuente bloquea al rastreador o no responde, y no se evade (regla del plan, §5.4).
--
-- NO ENTRAN Inside Climate News (63e76cd6-8e5b-4108-be04-a03103053e10) ni Austerra
-- (1ab59ab5-52a2-4627-af27-2d2ae214cc95): también fallan con 403, pero publicaron 6 y 5 notas en
-- los últimos 90 días y apagarlas pierde producción. Eso lo decide el director aparte.
--
-- Lo corre el director en AWS (receta de reference-base-produccion-aws; no imprimir la URL):
--   psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" \
--        -v ON_ERROR_STOP=1 -f 2026-12-06_fuentes-aplicar-c.sql
-- Si una guarda falla, la transacción entera se deshace y no cambia nada. Imprime
-- `marca_de_esta_limpieza`: guardarla, permite revertir con exactitud (ver REVERSIÓN).
-- Se puede correr después de los SQL A y B o antes: no comparten ningún feed.
--
-- DESACTIVAR NO ES BORRAR. Aquí solo se pone `active = false`: el rastreo los salta y el sitio no
-- cambia, porque ninguno tiene una nota publicada en los últimos 90 días (guarda 2). Un 403 o un
-- tiempo agotado pueden ser transitorios: el 27-dic se vuelve a medir con
-- 2026-12-02_fuentes-comprobar.sql y se reactivan los que respondan.
--
-- GUARDAS (cada una aborta todo si falla):
--   1. Los 12 ids existen (un id mal pegado no pasa desapercibido).
--   2. Ninguno publicó en los últimos 90 días (medido en la base viva, al correrlo).
--   3. Ninguno es medio local (`is_local`): la decisión del 26-nov es no castigar a los medios
--      locales, y esta limpieza no debe tocarlos por una vía lateral.
--   4. Todos siguen fallando: su último rastreo termina en «Feed error…» o en «…failed
--      extraction». Si alguno ya se recuperó desde la lectura del 6-dic, no se apaga.
--   5. Tras el UPDATE no queda ninguno activo.

BEGIN;

SELECT now() AS marca_de_esta_limpieza;

-- Lista única de ids: las guardas y el UPDATE la leen de aquí, así no hay seis copias que puedan diferir.
CREATE TEMP TABLE c_feeds (id text PRIMARY KEY, nombre text NOT NULL) ON COMMIT DROP;
INSERT INTO c_feeds (id, nombre) VALUES
  ('178bc918-9c1a-4f38-a95c-228f6b1b297b', 'Diálogo Chino LatAm'),
  ('104cac33-00b6-49fd-93cb-23a14df5795b', 'IPBES'),
  ('b3c60895-6194-4948-a298-4aaa553e0401', 'IPCC'),
  ('fdbaac0a-cd7f-453e-a771-065009266b0a', 'Municipalidad de Curarrehue'),
  ('4375e955-ffcf-45ca-9e6c-c040403c31a3', 'Municipalidad de Freire'),
  ('678db727-e463-4d89-a3bc-624738f564c9', 'Municipalidad de Perquenco'),
  ('ce0aad9c-b2d8-45eb-a993-50650529e91b', 'Corparaucanía'),
  ('791c4bdc-f475-44f0-86a5-90fe9c422668', 'Ministerio de Agricultura (búsqueda Araucanía)'),
  ('0ea7fa24-1a68-4bf7-abf5-6fe44e470a37', 'Municipalidad de Villarrica'),
  ('b76d7788-37fd-40e7-91eb-a72b3424092a', 'SOFO (Sociedad de Fomento Agrícola de Temuco)'),
  ('41277bbb-81a7-4474-bc9a-c4a0e7811134', 'IPRI'),
  ('a3a658ca-3ac2-430c-96f2-55b77c749f49', 'Municipalidad de Los Sauces (sitemap)');

-- Guarda 1: las 12 filas existen.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id::text IN (SELECT id FROM c_feeds);
  IF n <> 12 THEN
    RAISE EXCEPTION 'Se esperaban 12 feeds y hay %. Revisar antes de seguir.', n;
  END IF;
END $$;

-- Guarda 2: ninguno publicó nada en los últimos 90 días.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM stories
   WHERE feed_id::text IN (SELECT id FROM c_feeds)
     AND status = 'published' AND created_at >= now() - interval '90 days';
  IF n > 0 THEN
    RAISE EXCEPTION 'Estos feeds publicaron % notas en 90 días: no se desactivan sin mirarlos.', n;
  END IF;
END $$;

-- Guarda 3: ninguno es medio local.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id::text IN (SELECT id FROM c_feeds) AND is_local;
  IF n > 0 THEN
    RAISE EXCEPTION '% de estos feeds figuran como medio local: no se desactivan sin decidirlo aparte.', n;
  END IF;
END $$;

-- Guarda 4: todos siguen fallando en su último rastreo.
DO $$
DECLARE recuperados text;
BEGIN
  SELECT string_agg(c.nombre || ' (' || coalesce(f.last_crawl_result, 'sin resultado') || ')', ', ') INTO recuperados
    FROM feeds f JOIN c_feeds c ON c.id = f.id::text
   WHERE NOT (coalesce(f.last_crawl_result, '') ILIKE 'Feed error%'
           OR coalesce(f.last_crawl_result, '') ILIKE '%failed extraction%');
  IF recuperados IS NOT NULL THEN
    RAISE EXCEPTION 'Ya no fallan en su último rastreo: %. Quitarlos de la lista y volver a correr.', recuperados;
  END IF;
END $$;

-- Antes
SELECT btrim(f.title) AS fuente, f.active, f.last_crawl_result AS ultimo_resultado
  FROM feeds f WHERE f.id::text IN (SELECT id FROM c_feeds) ORDER BY f.title;

UPDATE feeds SET active = false, updated_at = now()
 WHERE active AND id::text IN (SELECT id FROM c_feeds);

-- Guarda 5: el UPDATE tocó TODAS. Si quedó alguna activa, se deshace todo en vez de dejar la
-- limpieza a medias sin que se note.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE active AND id::text IN (SELECT id FROM c_feeds);
  IF n <> 0 THEN
    RAISE EXCEPTION 'Quedaron % feeds activos tras el UPDATE; se deshace la transacción.', n;
  END IF;
END $$;

-- Después (esperado: activas = 0, total = 12).
SELECT count(*) FILTER (WHERE active) AS activas, count(*) AS total
  FROM feeds WHERE id::text IN (SELECT id FROM c_feeds);

COMMIT;

-- REVERSIÓN (si hay que volver atrás; usar la marca impresa arriba):
--   UPDATE feeds SET active = true
--    WHERE id IN (
--      '178bc918-9c1a-4f38-a95c-228f6b1b297b',
--      '104cac33-00b6-49fd-93cb-23a14df5795b',
--      'b3c60895-6194-4948-a298-4aaa553e0401',
--      'fdbaac0a-cd7f-453e-a771-065009266b0a',
--      '4375e955-ffcf-45ca-9e6c-c040403c31a3',
--      '678db727-e463-4d89-a3bc-624738f564c9',
--      'ce0aad9c-b2d8-45eb-a993-50650529e91b',
--      '791c4bdc-f475-44f0-86a5-90fe9c422668',
--      '0ea7fa24-1a68-4bf7-abf5-6fe44e470a37',
--      'b76d7788-37fd-40e7-91eb-a72b3424092a',
--      '41277bbb-81a7-4474-bc9a-c4a0e7811134',
--      'a3a658ca-3ac2-430c-96f2-55b77c749f49'
--    ) AND updated_at >= '<marca_de_esta_limpieza>';
