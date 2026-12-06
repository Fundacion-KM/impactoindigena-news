# Tasa real de fallos de `assess_stories` en producción · 6-dic-2026 (ítem 6A8)
#
# SOLO LECTURA. No escribe en la base ni en el servidor. Lo corre el director desde el Mac:
#   ssh … 'bash -s' < este-archivo > ~/Downloads/assess-medir.txt 2>&1; echo "código de salida: $?"
#
# Para qué: el job tiene desde el 4-dic un piso de salud (`MIN_HEALTHY_RATIO` = 0,5 en
# `jobs/assessStories.ts`): si menos de la mitad de las evaluaciones de una corrida salen bien,
# termina con error y suena la alerta. Antes de confiar en ese piso hay que saber cuántas
# corridas reales quedan debajo; si son muchas, el primer día ya alerta. `job_runs` no sirve:
# guarda una fila por job, solo el último error. Se lee de dos fuentes:
#   1. El registro de la API: cada corrida deja «assessment job finished» con completed,
#      errors y total; cada historia fallida deja «story assessment failed».
#   2. La base: una evaluación fallida deja la historia en `pre_analyzed` y se reintenta en la
#      corrida siguiente. Las que califican y llevan más de un día ahí fallaron al menos una vez.
#
# No imprime secretos: ni la URL de la base ni ninguna clave. De los errores imprime solo el
# primer tramo del mensaje (p. ej. «429 rate limit»), que viene del proveedor del modelo.

ENV="$HOME/apps/news.env"
set -a; . "$ENV"; set +a
DIAS=30

echo "== dónde están los registros (documentado en la mudanza, no verificado: se mira aquí)"
echo "LOG_DIR=${LOG_DIR:-(no definido: logs/ relativo al directorio de la API)}"
ARCHIVOS=""
if [ -n "${LOG_DIR:-}" ] && ls "$LOG_DIR"/server.*.log >/dev/null 2>&1; then
  ARCHIVOS=$(find "$LOG_DIR" -maxdepth 1 -name 'server.*.log' -mtime -"$DIAS" | sort)
  echo "archivos rotativos de los últimos $DIAS días: $(echo "$ARCHIVOS" | grep -c .)"
else
  echo "sin archivos rotativos en LOG_DIR: se usa el diario de systemd (journalctl -u fkm-news)"
fi

leer_registro() {
  if [ -n "$ARCHIVOS" ]; then
    # shellcheck disable=SC2086
    cat $ARCHIVOS
  else
    journalctl -u fkm-news --since "$DIAS days ago" -o cat --no-pager 2>&1
  fi
}

echo
echo "== corridas de assess_stories en los últimos $DIAS días (del registro)"
leer_registro | python3 -c '
import json, sys, collections
corridas, fallos_por_dia, motivos, otras = [], collections.Counter(), collections.Counter(), 0
for linea in sys.stdin:
    linea = linea.strip()
    if not linea.startswith("{"):
        otras += 1
        continue
    try:
        r = json.loads(linea)
    except ValueError:
        continue
    msg = r.get("msg")
    # «assessment job finished» lo escribe el job (módulo assess_stories); «story
    # assessment failed», el servicio (módulo analysis). Se filtra por los dos.
    if msg == "assessment job finished" and r.get("module") == "assess_stories":
        corridas.append((r.get("time", "?"), r.get("completed", 0), r.get("errors", 0), r.get("total", 0)))
    elif msg == "story assessment failed" and r.get("module") == "analysis":
        fallos_por_dia[str(r.get("time", "?"))[:10]] += 1
        err = r.get("err") or {}
        texto = err.get("message") if isinstance(err, dict) else str(err)
        motivos[(texto or "?").splitlines()[0][:90]] += 1
print("hora (UTC)                 completadas  fallidas  total  % bien  ¿alerta con el piso del 50 %?")
alertan = 0
for hora, c, e, t in corridas:
    intentadas = c + e
    pct = 100.0 * c / intentadas if intentadas else None
    alerta = e > 0 and intentadas > 0 and c / intentadas < 0.5
    alertan += alerta
    pct_txt = "-" if pct is None else "%.1f" % pct
    alerta_txt = "SÍ" if alerta else "no"
    print("%-26s %11d  %8d  %5d  %6s  %s" % (str(hora)[:25], c, e, t, pct_txt, alerta_txt))
tc = sum(c for _, c, _, _ in corridas); te = sum(e for _, _, e, _ in corridas)
print()
print(f"corridas leídas: {len(corridas)} · alertarían: {alertan} · evaluaciones bien: {tc} · fallidas: {te}" + (f" · tasa de fallo global: {100.0*te/(tc+te):.1f} %" if tc + te else ""))
if not corridas:
    print("(ninguna línea «assessment job finished»: el registro no está donde se buscó, o el job no corrió)")
print()
print("fallos por día (líneas «story assessment failed»):")
for dia in sorted(fallos_por_dia):
    print(f"  {dia}  {fallos_por_dia[dia]}")
print()
print("motivos más frecuentes (primer tramo del mensaje):")
for m, n in motivos.most_common(8):
    print(f"  {n:>5}  {m}")
if otras:
    print(f"\n(líneas que no son JSON, ignoradas: {otras})")
'

echo
echo "== la base: el job y las historias que esperan evaluación"
psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" -X -q -v ON_ERROR_STOP=1 <<'SQL'
SELECT job_name, enabled, cron_expression, last_started_at, last_completed_at,
       left(coalesce(last_error, ''), 160) AS ultimo_error
FROM job_runs WHERE job_name = 'assess_stories';

-- Califican para evaluarse (relevance_pre >= umbral del tema, o 5 si no tiene; 5 es
-- `config.assess.fullAssessmentThreshold`) y siguen en pre_analyzed, por antigüedad.
-- Más de un día ahí = falló al menos una corrida (el job corre dos veces al día según
-- `seed-jobs.ts`; la fila de arriba dice cuándo corre de verdad).
SELECT CASE
         WHEN s.date_crawled >= now() - interval '1 day'  THEN '1 · menos de 1 día'
         WHEN s.date_crawled >= now() - interval '3 days' THEN '2 · de 1 a 3 días'
         WHEN s.date_crawled >= now() - interval '7 days' THEN '3 · de 3 a 7 días'
         ELSE '4 · más de 7 días'
       END AS antiguedad,
       count(*) AS historias
FROM stories s
LEFT JOIN issues i ON i.id = s.issue_id
WHERE s.status = 'pre_analyzed'
  AND s.relevance_pre >= coalesce(i.min_pre_rating, 5)
GROUP BY 1 ORDER BY 1;

-- Lo que salió de evaluarse por día en el período (analyzed y lo que vino después),
-- para tener el volumen contra el que se miden los fallos.
SELECT date_trunc('day', s.updated_at)::date AS dia, count(*) AS evaluadas_o_despues
FROM stories s
WHERE s.status IN ('analyzed', 'selected', 'published')
  AND s.updated_at >= now() - interval '30 days'
GROUP BY 1 ORDER BY 1;
SQL
echo
echo "== fin"
