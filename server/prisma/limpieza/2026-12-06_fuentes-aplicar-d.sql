-- Fuentes · TANDA D, desactivar Inside Climate News y Austerra. Una sola transacción con guardas.
--
-- DECISIÓN DEL DIRECTOR (6-dic-2026: «sí, apágalas»). Son las dos de los 24 «REVISAR» que el
-- SQL C dejó fuera porque publicaron en los últimos 90 días (6 y 5 notas). Pero esas notas son
-- anteriores a su último rastreo bueno (13-oct y 9-oct): desde entonces responden HTTP 403 en
-- cada rastreo, desde Azure y desde AWS, y no entra nada nuevo (fuentes-aws-2026-12-03.csv).
-- Hoy ya no producen. La fuente bloquea al rastreador y no se evade (regla del plan, §5.4). Si
-- se quiere recuperarlas, el camino es pedirle a la fuente que permita el rastreador.
--
-- Lo corre el director en AWS (receta de reference-base-produccion-aws; no imprimir la URL):
--   psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" \
--        -v ON_ERROR_STOP=1 -f 2026-12-06_fuentes-aplicar-d.sql
-- Si una guarda falla, la transacción entera se deshace y no cambia nada. Imprime
-- `marca_de_esta_limpieza`: guardarla, permite revertir con exactitud (ver REVERSIÓN).
--
-- DESACTIVAR NO ES BORRAR. Solo se pone `active = false`: el rastreo las salta. Sus notas ya
-- publicadas siguen en el sitio, porque desactivar un feed no despublica sus historias.
--
-- GUARDAS (cada una aborta todo si falla):
--   1. Los 2 ids existen.
--   2. No entró ninguna historia suya desde el 14-oct-2026 (en ningún estado). Es la prueba de
--      que «ya no producen»: si entró algo, la premisa es falsa y no se apagan. A diferencia de
--      los SQL A, B y C, aquí NO se exige 0 publicadas en 90 días, porque sí las hay y son viejas.
--   3. Ninguna es medio local (`is_local`).
--   4. Las dos siguen fallando: su último rastreo termina en «Feed error…».
--   5. Tras el UPDATE no queda ninguna activa.

BEGIN;

SELECT now() AS marca_de_esta_limpieza;

CREATE TEMP TABLE d_feeds (id text PRIMARY KEY, nombre text NOT NULL) ON COMMIT DROP;
INSERT INTO d_feeds (id, nombre) VALUES
  ('63e76cd6-8e5b-4108-be04-a03103053e10', 'Inside Climate News'),
  ('1ab59ab5-52a2-4627-af27-2d2ae214cc95', 'Austerra');

-- Guarda 1: las 2 filas existen.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id::text IN (SELECT id FROM d_feeds);
  IF n <> 2 THEN
    RAISE EXCEPTION 'Se esperaban 2 feeds y hay %. Revisar antes de seguir.', n;
  END IF;
END $$;

-- Guarda 2: no entró ninguna historia suya desde el 14-oct-2026.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM stories
   WHERE feed_id::text IN (SELECT id FROM d_feeds)
     AND created_at >= timestamp '2026-10-14 00:00';
  IF n > 0 THEN
    RAISE EXCEPTION 'Entraron % historias de estos feeds desde el 14-oct: siguen produciendo, no se apagan sin mirarlos.', n;
  END IF;
END $$;

-- Guarda 3: ninguna es medio local.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE id::text IN (SELECT id FROM d_feeds) AND is_local;
  IF n > 0 THEN
    RAISE EXCEPTION '% de estos feeds figuran como medio local: no se desactivan sin decidirlo aparte.', n;
  END IF;
END $$;

-- Guarda 4: las dos siguen fallando en su último rastreo.
DO $$
DECLARE recuperados text;
BEGIN
  SELECT string_agg(d.nombre || ' (' || coalesce(f.last_crawl_result, 'sin resultado') || ')', ', ') INTO recuperados
    FROM feeds f JOIN d_feeds d ON d.id = f.id::text
   WHERE NOT coalesce(f.last_crawl_result, '') ILIKE 'Feed error%';
  IF recuperados IS NOT NULL THEN
    RAISE EXCEPTION 'Ya no fallan en su último rastreo: %. Quitarlos de la lista y volver a correr.', recuperados;
  END IF;
END $$;

-- Antes
SELECT btrim(f.title) AS fuente, f.active, f.last_crawl_result AS ultimo_resultado
  FROM feeds f WHERE f.id::text IN (SELECT id FROM d_feeds) ORDER BY f.title;

UPDATE feeds SET active = false, updated_at = now()
 WHERE active AND id::text IN (SELECT id FROM d_feeds);

-- Guarda 5: el UPDATE tocó las dos.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM feeds WHERE active AND id::text IN (SELECT id FROM d_feeds);
  IF n <> 0 THEN
    RAISE EXCEPTION 'Quedaron % feeds activos tras el UPDATE; se deshace la transacción.', n;
  END IF;
END $$;

-- Después (esperado: activas = 0, total = 2).
SELECT count(*) FILTER (WHERE active) AS activas, count(*) AS total
  FROM feeds WHERE id::text IN (SELECT id FROM d_feeds);

COMMIT;

-- REVERSIÓN (si hay que volver atrás; usar la marca impresa arriba):
--   UPDATE feeds SET active = true
--    WHERE id IN ('63e76cd6-8e5b-4108-be04-a03103053e10', '1ab59ab5-52a2-4627-af27-2d2ae214cc95')
--      AND updated_at >= '<marca_de_esta_limpieza>';
