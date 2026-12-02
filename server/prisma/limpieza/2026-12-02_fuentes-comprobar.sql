-- Fuentes · lectura de AWS (solo SELECT, no cambia nada).
--
-- POR QUÉ EXISTE. La auditoría del 2-dic-2026 se hizo con el respaldo del 28-nov, que es
-- la base de Azure congelada al corte del 26-nov (último `last_crawled_at`: 26-nov 11:08).
-- Los errores 403, 415 y ECONNABORTED de ese respaldo vienen de la IP de Azure; el 415 NO
-- se reproduce desde otra IP con las mismas cabeceras. Esta lectura trae el mismo cuadro
-- desde la base de AWS, ya con el servidor de São Paulo, y permite decidir los 24 feeds que
-- el informe deja en «REVISAR CON DATOS DE AWS». El agente no puede leer esa base.
--
-- CÓMO (receta de reference-base-produccion-aws; la URL de conexión no se imprime ni se pega):
--   ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@<ip de fkm-app-sp>
--   set -a; . ~/apps/news.env; set +a
--   psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" \
--        -v ON_ERROR_STOP=1 -f 2026-12-02_fuentes-comprobar.sql > fuentes-aws-2026-12-02.csv
-- y traer el CSV al Mac (scp) o pegarlo. Es CSV: la primera línea son los encabezados.
--
-- Las ventanas son relativas a `now()`: sirve para repetirla el 27-dic.

\set QUIET on
\pset format csv
\pset footer off

WITH s AS (
  SELECT feed_id,
         count(*)                                                                      AS total,
         count(*) FILTER (WHERE status = 'published')                                  AS publicadas_total,
         count(*) FILTER (WHERE created_at >= now() - interval '90 days')              AS evaluadas_90d,
         count(*) FILTER (WHERE status = 'published'
                            AND created_at >= now() - interval '90 days')              AS publicadas_90d,
         count(*) FILTER (WHERE created_at >= timestamp '2026-11-26 12:00')            AS historias_desde_el_corte,
         count(*) FILTER (WHERE status = 'published'
                            AND created_at >= timestamp '2026-11-26 12:00')            AS publicadas_desde_el_corte
    FROM stories GROUP BY feed_id)
SELECT f.id,
       btrim(f.title)                                   AS fuente,
       f.active                                         AS activa,
       f.is_local                                       AS medio_local,
       i.name                                           AS tema,
       f.created_at::date                               AS creada,
       f.last_crawled_at                                AS ultimo_rastreo,
       f.last_successful_crawl_at                       AS ultimo_rastreo_bueno,
       f.consecutive_failed_crawls                      AS fallos_seguidos,
       f.consecutive_empty_crawls                       AS vacios_seguidos,
       f.last_crawl_result                              AS ultimo_resultado,
       regexp_replace(left(coalesce(f.last_crawl_error, ''), 120), E'[\\r\\n]+', ' ', 'g') AS ultimo_error,
       coalesce(s.total, 0)                             AS total,
       coalesce(s.publicadas_total, 0)                  AS publicadas_total,
       coalesce(s.evaluadas_90d, 0)                     AS evaluadas_90d,
       coalesce(s.publicadas_90d, 0)                    AS publicadas_90d,
       coalesce(s.historias_desde_el_corte, 0)          AS historias_desde_el_corte,
       coalesce(s.publicadas_desde_el_corte, 0)         AS publicadas_desde_el_corte,
       btrim(f.rss_url)                                 AS rss
  FROM feeds f
  LEFT JOIN s ON s.feed_id = f.id
  LEFT JOIN issues i ON i.id = f.issue_id
 ORDER BY f.active DESC, coalesce(s.publicadas_90d, 0) DESC, f.title;
