# Scripts rescatados · 6-dic-2026

Estos 10 archivos vivían solo en carpetas temporales (`/private/tmp/…/scratchpad`) de dos chats que se cerraron al integrar el trabajo en [`../2026-12-06_plan-consolidado-por-tandas.md`](../2026-12-06_plan-consolidado-por-tandas.md). Se copiaron tal cual y se compararon byte a byte con el original (`cmp`). **No se modificó ninguno.** No traen secretos: ninguno lee variables de entorno ni contiene claves.

Todos son de **solo lectura**: consultan, no escriben en producción.

## `auditoria-fuentes/` · chat «Auditoría de fuentes» (2-dic)

Respaldan el informe [`../2026-12-02_auditoria-fuentes.md`](../2026-12-02_auditoria-fuentes.md) y los tres SQL de `server/prisma/limpieza/2026-12-02_fuentes-*.sql`.

| Archivo | Qué hace | Qué necesita |
|---|---|---|
| `probe.py` | Sonda de feeds: GET con el user-agent del rastreador, lee RSS/Atom/sitemap, mide frescura y volumen | `python3 -I probe.py entrada.csv salida.json`; el CSV lleva las columnas `id,title,rss`. La fecha de referencia (`NOW`) está fija en 2-dic-2026: cámbiala para una corrida nueva |
| `probe2.py` | Sonda de **candidatos nuevos**: prueba URLs supuestas, autodescubre el feed desde la portada, revisa `robots.txt` con el token `VocesIndigenasCrawler` | `python3 -I probe2.py salida.json`; importa `probe.py`, deben quedar en la misma carpeta |
| `probe3.py` | Segunda pasada de candidatos con URLs de etiquetas (La Tercera, The Hindu, Guardian, etc.) | Importa `probe2.py` |
| `decidir.py` | Tabla de decisión por feed: reglas explícitas más excepciones nombradas con su motivo (tandas A y B) | **Lee `res_by_id2.json` y `feeds_audit.csv`, que no se rescataron**: son salidas, no código. `res_by_id2.json` lo produce `probe.py`; `feeds_audit.csv` lo produce `auditoria.sql`. La versión final del resultado está en `../2026-12-02_auditoria-fuentes.csv` |
| `auditoria.sql`, `auditoria2.sql` | Conteos por feed (total, publicadas, rechazadas, últimos 30 días). La primera usa `\copy` y la segunda `copy`, según se corriera con `psql` desde el servidor o por stdin | Base de producción; **la corre el director** (regla del repo) |
| `gate.sql`, `gate2.sql`, `gate_total.sql` | Simulación de un **filtro léxico** sobre los 30 feeds generalistas: cuántas notas habría dejado pasar sobre el título o sobre el cuerpo, y cuántas de las publicadas habría perdido | Base de producción; **la corre el director**. Son la evidencia detrás de la decisión «no se aplica filtro léxico» (plan consolidado, §5, punto 5) |

**Para el ítem 6A10 (los 24 «REVISAR»):** `decidir.py` se rehace con el CSV de `…-fuentes-comprobar.sql` (que ya trae `fallos_seguidos`), no con `feeds_audit.csv`.

## `analitica-a6/` · chat «Mejoras de PageSpeed mobile» (28-nov a 4-dic)

| Archivo | Qué hace | Qué necesita |
|---|---|---|
| `analizar.ts` | Aplica a cada fila del CSV el **mismo puntaje que el panel** (`puntuar()` de `server/src/lib/puntajeLector.ts`) y arma el cuadro del «antes y después» en tres períodos, excluyendo el 23, 24 y 26-nov | `npx tsx analizar.ts <csv>` con el CSV que produce `docs/antes-despues-analitica-consulta.sql` (en disco, **no versionado**: `docs/` está en `.gitignore`). **Importa `puntajeLector.ts` con ruta absoluta** (`/Users/venancio/Claude Repo/vocesindigenas/…`): si el repo se mueve de carpeta, hay que cambiarla |

El CSV que necesita (`~/Downloads/analitica-aws-2026-12-04.csv`) existe con **0 bytes**: la sentada SSH falló y no guardó el error. Se regenera en el ítem 6C2-b del plan consolidado.

## No se copiaron

`neg1.sql` y `neg2.sql` del chat de la auditoría. Verificado con `diff` el 6-dic: son copias de `2026-12-02_fuentes-aplicar-b.sql` y `…-aplicar-a.sql` con **un solo id cambiado a propósito** (en A, el de Al Jazeera – Indigenous pasa de `87fc5c51-…` a `25a186c4-…`; en B, el primero de la lista pasa de `08586d6c-…` a `00000000-…`). Eran **pruebas negativas de las guardas**: con un id que no coincide, la transacción debe abortar sin cambiar nada. Se derivan de los SQL versionados cambiando ese id, así que no se guardaron; si se quiere repetir la prueba, se vuelve a derivar.
