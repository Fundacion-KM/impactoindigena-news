-- Historial por corrida de job: tokens, costo y profundidad de cola
-- (6B2 y 6B3 del plan consolidado del 6-dic-2026; la migración es 6C17).
--
-- Por qué: la cola de pre-evaluación llegó a 8.882 historias y el costo del
-- modelo pasó de 1,35 a 35,6 USD/día (octubre de 2026) sin que sonara nada.
-- `job_runs` tiene una sola fila por job y no guarda historia, así que no sirve
-- para comparar una corrida con las anteriores. Esta tabla guarda una fila por
-- corrida.
--
--   job_run_events   la escribe `runJob` (jobs/scheduler.ts) al terminar cada
--                    corrida. Los tokens los recoge `lib/llmUsageHandler.ts`.
--                    Sin texto de error a propósito: un historial de mensajes
--                    de error podría juntar, sin plazo, datos de personas que
--                    algún job meta en su mensaje.
--
--   job_runs         una fila nueva: `measure_queue_depth`, diario a las 6:45
--                    (hora de Chile), mide la cola y alerta si pasa del umbral
--                    o si creció tres días seguidos sobre 260.
--
-- Es una TABLA NUEVA, no una columna: el orden con el despliegue no importa.
-- El código tolera que la tabla no exista (solo se pierde la métrica), y sin la
-- fila de `job_runs` el job nuevo simplemente no corre.
--
-- Seguro de correr varias veces (IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- La aplica el director con psql en el servidor. Después:
--   1. Reiniciar el backend (o guardar el job en /admin/jobs): el scheduler
--      solo lee `job_runs` al arrancar.
--   2. En el servidor y con su entorno (el `.env` local nombra una base que ya
--      no existe):
--      cd ~/apps/news && set -a; . ~/apps/news.env; set +a; npm run db:migrate:resolve --prefix server -- --applied 20261206000000_job_run_events

-- Verificación ANTES (esperado la primera vez: tabla = 0, job = 0).
SELECT count(*) AS tabla FROM information_schema.tables WHERE table_name = 'job_run_events';
SELECT count(*) AS job FROM "job_runs" WHERE "job_name" = 'measure_queue_depth';

CREATE TABLE IF NOT EXISTS "job_run_events" (
  "id"                    TEXT NOT NULL,
  "job_name"              TEXT NOT NULL,
  "started_at"            TIMESTAMP(3) NOT NULL,
  "finished_at"           TIMESTAMP(3) NOT NULL,
  "ok"                    BOOLEAN NOT NULL,
  "llm_calls"             INTEGER NOT NULL DEFAULT 0,
  "input_tokens"          INTEGER NOT NULL DEFAULT 0,   -- toda la entrada, incluida la de caché
  "cache_read_tokens"     INTEGER NOT NULL DEFAULT 0,
  "cache_creation_tokens" INTEGER NOT NULL DEFAULT 0,
  "output_tokens"         INTEGER NOT NULL DEFAULT 0,
  "usage_by_model"        JSONB,
  "cost_usd"              DOUBLE PRECISION,             -- null si falta un precio verificado o hubo caché
  "queue_depth"           INTEGER,                      -- `fetched` en la ventana de pre-evaluación
  "stories"               INTEGER,                      -- historias distintas enviadas al modelo: divisor del costo por historia (6B4)
  "created_at"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_run_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "job_run_events_job_name_started_at_idx"
  ON "job_run_events" ("job_name", "started_at");

-- `gen_random_uuid()::text` porque `job_runs.id` es TEXT y no tiene default.
INSERT INTO "job_runs" ("id", "job_name", "cron_expression", "enabled", "created_at", "updated_at")
VALUES
  (gen_random_uuid()::text, 'measure_queue_depth', '45 6 * * *', true, NOW(), NOW())
ON CONFLICT ("job_name") DO NOTHING;

-- Verificación DESPUÉS (esperado: tabla = 1, indice = 1, filas = 0;
-- job = measure_queue_depth | 45 6 * * * | true).
SELECT count(*) AS tabla FROM information_schema.tables WHERE table_name = 'job_run_events';
SELECT count(*) AS indice FROM pg_indexes WHERE indexname = 'job_run_events_job_name_started_at_idx';
SELECT count(*) AS filas FROM "job_run_events";
SELECT "job_name", "cron_expression", "enabled" FROM "job_runs" WHERE "job_name" = 'measure_queue_depth';
