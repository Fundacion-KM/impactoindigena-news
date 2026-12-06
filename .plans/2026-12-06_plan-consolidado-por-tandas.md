# Plan consolidado por tandas · Impacto Indígena News · 6-dic-2026

**Qué es.** Integración de los cinco chats que había abiertos sobre este repo, leídos completos y contrastados con la memoria vigente y con el estado vivo medido el 6-dic ~10:15Z. Reemplaza al «punto de retorno del 4-dic» como entrada. La lista base del 23-nov (`project-pendientes-2026-11-23`, tandas C/A/B) sigue vigente para todo lo que aquí no se toca; el Anexo B dice qué ids tocaron estos chats.

**Numeración.** Los ítems de este plan se llaman `6A1…`, `6B1…`, `6C1…` («6 de dic») para no chocar con los `A1`, `B1`, `C1` de la lista del 23-nov ni con los del informe de fuentes.

> **ACTUALIZACIÓN · 6-dic ~11:00Z (misma sesión, después de escribir lo de abajo).** El puerto 22 quedó abierto: cuando se miró, la regla SSH del firewall decía `<IP errónea de la regla>/32`, que no era la IP del Mac (`<IP actual del Mac>`, confirmada por `checkip.amazonaws.com` desde la Terminal); se corrigió y `conexión ok` respondió. Se corrieron **6C2-a y 6C2-b** (código 0, archivos de error vacíos). Se hicieron **6A9 y 6A10**: resultados en el **Anexo C**. Nuevos: **6C25 y 6C26**. Corregidos más abajo: la causa de HALLÉ 1, HALLÉ 4 y el ítem 6B5. El resto del documento describe el estado de las ~10:15Z. **Las IP concretas se reemplazaron por marcadores antes de versionar este documento: el repositorio es público y la IP de una persona y la lista de quién puede entrar por SSH no se publican.**

> **ACTUALIZACIÓN · 6-dic ~14:30Z.** Cerrado después de lo anterior, todo por decisión del director: **6C4** (SQL A y B) y **6C26** (SQL C con 12 feeds y SQL D con Inside Climate News y Austerra), aplicados en AWS; con eso son **37 feeds apagados y 1 reactivado, 146 → 110 activas (calculado desde el CSV, no medido)**. **6C25** (tope por idioma, `15f6c0c`) y los SQL C (`1fcfdde`) y D (`9df7474`) están en `main`. **6C3** quedó decidido como «solo Bluesky» y el paso 1 lo postergó el director. Línea base provisional para 6B5: 11 de 112 activas con «Feed error» (9,8 %), calculada y no medida. Las filas 6A9, 6A10, 6C4, 6C25 y 6C26 se corrigieron en el texto; el TE TOCA y el HALLÉ de abajo describen el estado de las ~10:15Z.

**Chats integrados** (todos con cwd en este repo; los otros 30 chats de la app (3 de ellos archivados) son de otros repositorios y no se tocaron):

| # | Título del chat | Período | Qué dejó |
|---|---|---|---|
| 1 | Pendientes del repo | 29-nov a 4-dic | Revisión de las redes del medio; **en pausa por orden del director** |
| 2 | Azure credits overspend analysis | 1 a 4-dic | Post de Skool, diseño de defensas contra gasto silencioso, `251da26` y `6c5e142` empujados |
| 3 | Auditoría de fuentes | 2 a 4-dic | Informe de las 207 fuentes, 3 SQL sin aplicar, `/compare` corregido (`f53cd25`, `f730948`, `e6ea1ad`) |
| 4 | Correo contacto@impactoindigena.news | 30-nov a 5-dic | DKIM, SPF y DMARC del `.news` cerrados, DKIM del `.com` arreglado, 7 residuos de DNS borrados |
| 5 | Mejoras de PageSpeed mobile | 27-nov a 4-dic | LCP 6,8 → 4,6 s, CORS de R2, Azure retirado del repo (`1a2f25e`), consulta del «antes y después» de la analítica |

---

# RESUMEN EJECUTIVO

## TE TOCA (3)

1. **Abrir el puerto 22 de `fkm-app-sp` a tu IP actual.** Es lo único que traba nueve cosas de cuatro chats distintos (ver HALLÉ 1).
   - Opciones: (a) regla SSH de Lightsail a la IP de hoy `<IP actual del Mac>/32` · (b) usar el SSH del navegador de Lightsail, que no pasa por el firewall · (c) dejarlo.
   - **Recomiendo (a).** Es un minuto en la consola de Lightsail y no abre nada a terceros. Volverá a pasar si tu proveedor cambia la IP; (b) queda de reserva.
2. **Redes del medio: ¿se retoman?** Pediste dejarlas pendientes el 29-nov porque Instagram no te dejaba hacer el cambio «hasta unos días después». Ya pasaron siete.
   - Opciones: retomar Bluesky ahora (el arreglo no depende de Instagram) · retomar todo · seguir en pausa.
   - **Recomiendo retomar solo Bluesky** cuando el puerto 22 esté abierto, porque es lo único roto: no publica desde el 5-abr-2026.
3. **Visto bueno a los dos SQL de apagado de fuentes (A y B).** A apaga 17 feeds muertos; B apaga 6 sin retorno y reactiva 1. Ninguno publicó una nota en 90 días y se revierten con una línea.
   - Opciones: A y B · solo A.
   - **Recomiendo ambos**, y correrlos en la misma sentada SSH que el CSV.

## HECHO

1. **Leí completas las 5 transcripciones** (texto de ustedes y del asistente; resultados de herramientas omitidos; las plantillas de skills que se expanden dentro de algunos mensajes —`/plan-eng-review`, `/verify`, ghost-writer— no se leyeron: no son contenido del trabajo).
2. **Contrasté con lo vivo, hoy** (tabla en el desarrollo §1): `main` = `origin/main` = `6c5e142`, CI y vigilancia verdes, secretos de GitHub, salud de la API, frontend publicado, SPF y DMARC del `.news`, último post de Bluesky, IP y puerto 22.
3. **Cerré un «no verificado» del chat 2:** el CI y el despliegue de `6c5e142`. CI verde 4-dic 20:07Z; vigilancia verde 4-dic 20:31Z y 5-dic 20:07Z.
4. **Rescaté lo que solo vivía en los chats o en carpetas temporales**, que borrar los chats habría destruido:
   - El **post de Skool**, que solo existía en el chat 2 → Anexo A, literal.
   - **10 scripts** de `/private/tmp` → [`.plans/2026-12-06_scripts-rescatados/`](.plans/2026-12-06_scripts-rescatados/) (el análisis del «antes y después» y `decidir.py` con las sondas de la auditoría), comparados byte a byte con el original.
5. **Actualicé la memoria**: punto de retorno del 6-dic al inicio de `project-pendientes-2026-11-23` y su línea en el índice (respaldo previo hecho).

## HALLÉ

1. **Una sola causa traba nueve cosas.** El firewall de `fkm-app-sp` solo admite el puerto 22 desde `<IP anterior de la regla>/32` (MUDANZA línea 168). Tu IP de hoy es `<IP actual del Mac>`, y el puerto 22 no responde desde este Mac. Por eso el CSV de la analítica quedó en `~/Downloads` con **0 bytes** (la redirección crea el archivo aunque `ssh` falle, y ese comando no guardaba el error) y el CSV de fuentes nunca apareció. Lo que depende de esa puerta: 6C2 a–f, 6A9, 6A10, 6A8 y 6B5. **Corrección (6-dic ~11:00Z):** el firewall no tenía la IP vieja, tenía `<IP errónea de la regla>/32`, otra distinta de la real; se corrigió a `<IP actual del Mac>/32`. Queda un riesgo: si tu proveedor cambia la IP, volverá a pasar.
2. **Tres «no sé» de los chats ya estaban respondidos en la documentación de la mudanza** (`impactoindigena/docs/MUDANZA_AWS_SAO_PAULO_2026-11-25.md`), aunque ninguno está leído en el servidor vivo:
   - Chat 1 no sabía cómo se llama el servicio de la API: es **`fkm-news`**, un servicio de systemd (líneas 203 y 261).
   - Chat 5 no sabía adónde van los logs: `LOG_DIR` pasa a **`/var/log/fkm-news`** (línea 216).
   - Chat 2 no sabía si `ALERT_EMAIL` quedó en el servidor: la línea 426 dice que está en `apps/news.env` y que ahí llegan las alertas del `.news`.
3. **La idea del chat 2 de guardar tokens y costo por corrida «en `job_runs`» no cabe.** `job_runs` tiene una sola fila por job (`jobName` es único) con `lastError`, sin historial ([schema.prisma:364](server/prisma/schema.prisma)). Hace falta una tabla nueva, o sea una migración que corres tú. La misma tabla sirve para la profundidad de cola (6B2 y 6B3). Y por la misma razón la «tasa real de fallos de `assess`» no se puede leer de ahí.
4. **La medición que el chat 2 pidió para el guard de `crawl_feeds` ya la trae el CSV del chat 3.** `…-fuentes-comprobar.sql` incluye `fallos_seguidos` por feed: una primera foto de la tasa normal de feeds con error, sin escribir otro SQL. **Corrección:** `fallos_seguidos` no sirve para eso. El contador se reinicia a 0 al llegar a 3 (`feed.ts:152-155`), así que nunca pasa de 2 y un feed que falla siempre se ve en 0, 1 o 2 por turnos. Lo que sí mide la salud es `ultimo_resultado` (Anexo C.3).
5. **«— Voces Indígenas» no era solo la pestaña de `/compare`.** Cuatro títulos públicos conservan la marca vieja como sufijo: [ComparePage.tsx:13](client/src/pages/ComparePage.tsx), [MethodologyPage.tsx:14](client/src/pages/MethodologyPage.tsx), [FreeApiPage.tsx:31](client/src/pages/FreeApiPage.tsx) y [NoAdsNoTrackingPage.tsx:9](client/src/pages/NoAdsNoTrackingPage.tsx). Los de `VocesIndigenasDetail` y los del admin son la columna y no se tocan.
6. **La memoria vigente estaba desfasada en dos puntos.** Llamaba «ajenos» a 4 archivos sin commitear: eran la tanda A del chat 2, hoy `251da26` y `6c5e142`, ya empujados. Y listaba el DKIM/SPF/DMARC como pendiente en dos lugares donde ya está cerrado.
7. **Los archivos de la analítica no están en git.** `docs/` está en `.gitignore`, así que `docs/antes-despues-analitica-consulta.sql` y `docs/propuesta-analytics-bots*` solo existen en este disco.
8. **Estado vivo que no cambió:** los tres secretos de Azure siguen en GitHub y siguen faltando `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`; Bluesky sigue sin publicar desde el 5-abr-2026.

## SIGO CON

1. **Tanda 6A-I (ítems 6A3 a 6A8)**, que no espera nada de nadie. Cada cambio con `git commit --only` y las rutas nombradas, sin empujar: un push a `main` despliega solo.
2. **Tanda 6A-II (6A9 a 6A13)** apenas exista el insumo que le falta a cada una (el CSV, el 27-dic, tu permiso para la descarga DB-IP).
3. Después la tanda B, cerrando una tanda antes de abrir la siguiente.

---

# DESARROLLO COMPLETO

## 1 · Estado verificado hoy (6-dic-2026 ~10:15Z)

| Dato | Valor | Cómo se midió |
|---|---|---|
| Rama | `main` = `origin/main` = `6c5e142`, árbol e índice limpios | `git fetch`, `rev-list` y `git status` |
| CI y vigilancia de `6c5e142` | CI verde 4-dic 20:07Z; vigilancia verde 4-dic 20:31Z y 5-dic 20:07Z | `gh run list` |
| API | `status: ok`, base conectada, uptime 136.850 s ≈ 38 h → arrancó ~4-dic 20:10Z, la hora del push de `6c5e142` (no hubo reinicio nuevo) | `curl /api/health` |
| Frontend publicado | `assets/index-B27CNVz5.js` (el del 3-dic, Pages `ffc7ce66`) | `curl` de la portada |
| Secretos de GitHub (solo nombres) | `ALERTA_CORREO`, `AZURE_STATIC_WEB_APPS_API_TOKEN`, `AZURE_WEBAPP_PUBLISH_PROFILE`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `DATABASE_URL`, `PRERENDER_BYPASS_TOKEN`. **Sin `CLOUDFLARE_*`** | `gh secret list` |
| SPF del `.news` | `v=spf1 include:spf.protection.outlook.com -all` | `dig` a 1.1.1.1 |
| DMARC del `.news` | `p=quarantine`, informes a Cloudflare | `dig` a 1.1.1.1 |
| Residuos de DonDominio | `mail`, `webmail`, `ftp`, `imap`, `pop`, `pop3`, `smtp`: ninguno resuelve | `dig CNAME` a 1.1.1.1 |
| Bluesky `@impactoindigena.news` | último post **2026-04-05T12:00Z** | API pública de Bluesky |
| IP pública de este Mac | `<IP actual del Mac>` (la regla del firewall admite `<IP anterior de la regla>/32`) | `curl api.ipify.org` y MUDANZA línea 168 |
| Puerto 22 de `fkm-app-sp` | **no responde** desde este Mac | `nc -z` (solo conexión TCP, sin login) |
| CSV de la analítica | `~/Downloads/analitica-aws-2026-12-04.csv` existe con **0 bytes** | `wc` |
| CSV de fuentes | `~/Downloads/fuentes-aws-2026-12-03.csv` **no existe** | `find` |

**No verificado hoy:** que DKIM siga `Valid` en Defender (lo leyó el chat 4 el 30-nov y 4-dic); que `ALERT_EMAIL` esté en el servidor (solo documentado); que los logs estén en `/var/log/fkm-news` (solo documentado); que la IP de `fkm-app-sp` sea la misma (la documenta MUDANZA línea 167 y el SSH del chat 1 entró a `ubuntu@` esa IP).

## 2 · Lo que hizo cada chat, y lo que dejó abierto

### Chat 1 · Pendientes del repo (redes del medio)

- **Pidió el director:** «Sí, redes» (29-nov). Después: «deja pendiente... no me permite corregir instagram hasta unos dias despues», y dos veces «guarda en la memoria».
- **Qué se hizo:** solo lectura y memoria. Sin cambios de código.
- **Verificado entonces y hoy:** Bluesky `@impactoindigena.news` tiene el perfil completo, **0 seguidores** y 33 publicaciones; el último post es del 5-abr-2026. `BLUESKY_HANDLE` en el servidor probablemente sigue con el handle viejo `impactoindigena.bsky.social`, que ya no existe; el chat no pudo leer el valor.
- **Abierto:** 6C3 (retomar o no). Si se retoma, el orden que dejó el chat está en 6C2-e y en §4.
- **Encontrado y todavía sin dueño:**
  - Pie del sitio y del boletín: enlazan Instagram `@impactoindigena.news`, pero **X y YouTube siguen apuntando a `@impactoindigena`**, cuentas del grupo. Bluesky no aparece ([PublicLayout.tsx:19-21](client/src/layouts/PublicLayout.tsx), [newsletter.ts:774-775](server/src/services/newsletter.ts)).
  - El pie del boletín dice «Voces Indígenas • un programa de la Fundación KM».
  - Mastodon: `@impactoindigenanews` y `@ImpactoIndNews` estaban libres en mastodon.social el 29-nov.
  - Para después y suyo: sacar X y YouTube del pie del medio (recomendación del chat: sacarlos) y crear `@impactoindigena` en Instagram para el grupo.

### Chat 2 · Azure credits overspend analysis (gasto y fallos silenciosos)

- **Pidió el director:** un post para la comunidad CAR de Skool («Viernes de Cagarla y Aprender», semana 49) sobre el crédito de Azure; después, `/plan-eng-review`: «¿qué otras buenas prácticas para no cometer el mismo error?» y «¿algo que avise de presupuesto diario restante de AWS?»; «Sí, hazla aquí»; «Arreglar notify.ts»; «Empujar a main».
- **Medido (Cost API, 1-dic):** IA en Azure sep + oct = **US$807,00** (412,48 + 394,52); `gpt-4.1-mini` US$772,34 (95,7 %); imágenes `gpt-image-2` US$24,86 (3,1 %). Mecanismo: `narrativeFrame="calm"` hundía el lote entero en Zod, la cola llegó a 8.882 y cada corrida reenviaba todo cinco veces.
- **Hecho y en producción:**
  - `251da26` · `assess_stories` falla en rojo si menos de la mitad de las evaluaciones sale bien (`MIN_HEALTHY_RATIO = 0.5`, piso inclusivo; 4 tests; contraprueba hecha).
  - `6c5e142` · `notify.ts` ya no se silencia solo: el cupo de alerta se reserva antes de esperar a Brevo y se devuelve si el envío falla (3 tests, 2 rojos antes).
  - Suite del servidor: 223 archivos y 2.813 tests en verde con Node 20. Empujados el 4-dic (`e6ea1ad..6c5e142`, fast-forward).
- **Corregido en el camino por el propio chat:** «unos 18 meses» de los US$1.000 de AWS era solo la división; el vencimiento del 29-feb-2028 lo deja en unos 15 meses, con ~US$185 sin usar.
- **Abierto:** 6C8 (post), 6C15 y 6C16 (AWS), 6A6, 6A7, 6A8, 6B1 a 6B5, 6C17.
- **Hechos de AWS verificados en la documentación:** AWS Budgets diario solo alerta si el gasto de *ayer* superó el umbral, sin pronóstico, con el dato actualizado tres veces al día; no existe un «presupuesto restante» en vivo. Cost Anomaly Detection es gratis. Las *budget actions* cubren IAM, SCP, EC2 y RDS, **no Lightsail**. Cost Explorer API cobra US$0,01 por consulta.
- **Créditos:** Azure Sponsored US$2.000 (4-may-2026 a 4-may-2027); AWS TechSoup US$1.000, canjeado, vence el 29-feb-2028 (próxima solicitud desde el 1-jul-2027, tarifa US$95); AWS Activate US$1.000 en la cuenta matriz, para el `.ai`; créditos de API de Claude (el director dice US$200 al mes, sin verificar en la consola).
- **Costo previsto ≈ US$70 al mes** (previsto, sin primera factura): AWS São Paulo US$54 (Lightsail app US$24 + base US$30) + IA en Claude ~US$15 (medido el 26-nov) + Azure residual (centavos, sin re-medir: la Cost API dio 429 el 1-dic).

### Chat 3 · Auditoría de fuentes

- **Pidió el director:** «puedes revisar las fuentes que tenemos? auditarlas, ver cuales actualizar, borrar o añadir nuevas?». Después: «Sí, ocultarla» (`/compare`), «Solo el push», «Sí, publicar», «Sí, corregirlo», «Push y publicar», «Lectura de AWS».
- **Método:** clon desechable del respaldo del 28-nov (ya borrado), API viva, sonda en vivo y 55 candidatos nuevos. Sin tocar producción.
- **Hecho y en producción:**
  - `f53cd25` · `/compare` sin la sección «indígena vs. internacional», que atribuía a «BBC, DW, Le Monde» lo que medían municipalidades y hospitales de la Araucanía.
  - `f730948` · informe [`.plans/2026-12-02_auditoria-fuentes.md`](.plans/2026-12-02_auditoria-fuentes.md), su CSV de 207 filas y tres SQL de limpieza **sin aplicar**.
  - `e6ea1ad` · «Más de 100 fuentes en español e inglés» en lugar de «82 en cinco idiomas» (la API da 146 fuentes: 82 en español, 64 en inglés), más una prueba que fija el texto.
  - Frontend publicado a mano: Pages `9952e45d` y `ffc7ce66`; vuelta atrás `9952e45d`.
- **Hallazgos centrales:** la búsqueda de Google News es el 48 % de todo lo publicado y el **60 % de los últimos 90 días** (1.498 de 2.484); 62 feeds activos publicaron cero en 90 días; los 11 generalistas de mayor volumen gastaron 33.729 evaluaciones para 185 notas (0,5 %); el lote local se midió bajo el castigo «local» que el director retiró el 26-nov (259 de 328 rechazos lo llevan entre los antifactores; no prueba causalidad); los errores 403/415 del respaldo dependen de la IP de salida.
- **Error propio corregido:** UNPFII/DISD parecía muerto y no lo está; su scraper funciona.
- **Abierto:** 6A3, 6A4, 6A9 a 6A11, 6B5, 6C2-a y 6C2-f, 6C4 a 6C7.
- **Criterios fijados antes de ver el CSV de AWS**, para los 24 «REVISAR»:
  - (a) Rastreo bueno desde el 27-nov y `fallos_seguidos` = 0 → era la IP de Azure; pasa a MANTENER.
  - (b) `fallos_seguidos` ≥ 3 con el mismo 403 o 415 desde AWS → la fuente bloquea al rastreador; DESACTIVAR, porque no se evade la protección.
  - (c) Último rastreo anterior al 27-nov → el programador no corre ese feed; investigar eso antes de decidir nada sobre la fuente.

### Chat 4 · Correo contacto@impactoindigena.news

- **Pidió el director:** «cree el correo contacto@impactoindigena.news». Al mirar el recurso, **ya existía**. Después: «Sí, DKIM y DMARC», «Sí, arréglalo» (DKIM del `.com`), «Sí, pruébalo», «Ahora no» (acceso delegado), «Sí, ábrelos» (informes DMARC), «Sí, ciérralo» (SPF), «Sí, súbelo» (DMARC), «Sí, bórralos», «Sí, los cuatro».
- **Resultado, con la lectura vigente de hoy donde aplica:**
  - Buzón con licencia Microsoft 365 Empresa Básico; recibe (`Entregado` en el seguimiento de mensajes, 30-nov).
  - DKIM `Valid` en el `.news` y en el `.com`. El del `.com` publicaba desde hacía tiempo una clave de **otro** tenant: el DNS «se veía bien» y quien delataba el problema era Defender.
  - SPF `-all` solo con Outlook y DMARC `p=quarantine`: **confirmados hoy con `dig`**.
  - Los **siete** residuos del registrador anterior, borrados uno por uno: **confirmado hoy** que ninguno resuelve. El método correcto fue filtrar por «dondominio» en el buscador del panel; el primer intento, que adivinaba nombres con `dig`, encontró 3 de 7.
  - Cero informes DMARC en 4 días, y no van a llegar: el dominio recibe y no emite.
- **Regla aprendida (en la memoria):** «El registro CNAME no existe» casi nunca es propagación. Son dos relojes: la caché negativa del `SOA` (1800 s) cuando el nombre no existía, y el TTL del registro (300 s) cuando existía con otro valor. No recrear los registros.
- **Abierto:** 6C9, 6C18, 6C19, 6C21.
- **Decisión del director que no se re-litiga:** «Ahora no» a dar acceso delegado al buzón (30-nov). Nadie lo atiende hoy: que no se vuelva a proponer por iniciativa propia.

### Chat 5 · Mejoras de PageSpeed mobile

- **Pidió el director:** «revisa y aplica las mejoras» del informe de PageSpeed; «Sí, empuja y publica»; «Ya lo corrí» (el CORS de R2); «pendientes?»; «Sí, hazlo» (retirar Azure del repo); «Sí, empuja»; «haz el antes y después de la analítica».
- **Resultado medido (Lighthouse 13.6.0 móvil, tres corridas tras el CORS):** rendimiento 75 → **82, 83 y 84**; LCP 6,8 s → **4,6 s** estable; accesibilidad 96 → 100; render delay del LCP de ~1,9 s a 8-28 ms. La causa del LCP era el CORS del bucket R2 (el `.news` no recibía la cabecera), no el código.
- **Hecho y en producción:** `dc69b97` (de otra sesión) publicado a mano; CORS de R2 con los cuatro orígenes (lo corrió el director; verificado en el bucket y en vivo); `1a2f25e` retira los workflows de Azure y deja README, `CLAUDE.md` y nueve archivos de `.context/` describiendo Cloudflare Pages + AWS.
- **Abierto:** 6C12 a 6C14, 6A5, 6A9, 6A12, 6A13, 6C10 y 6C2-d.
- **Hallazgos sin dueño que siguen:**
  - El default de `CLIENT_IP_FROM_RIGHT` en el código es 3 y producción lo fija en 2 por variable: si la variable se pierde, todos los lectores vuelven a compartir un solo cupo (→ 6C10).
  - `server/.env` local apunta a la base de Azure borrada: inofensivo, el candado contra migraciones sigue en pie.
  - HSTS de la zona: `max-age=15552000` (6 meses) sin `includeSubDomains`, pisa a `_headers`.
  - Imagen principal ≈ 640 ms del LCP restante; el escalón siguiente sería un dominio propio para el bucket (`media.impactoindigena.news`). Sin urgencia.
- **Preparado para el «antes y después» (A6):** consulta de solo lectura (`docs/antes-despues-analitica-consulta.sql`, probada en una base desechable) y script de análisis que recalcula el puntaje con la misma función del panel (`puntuar()` de `server/src/lib/puntajeLector.ts`). Hay que **excluir tres días completos**: 23-nov, 24-nov y 26-nov. El «antes» no se puede puntuar igual que el «después» (antes del 21-nov no se guardaban señales), así que la comparación es contra la estimación del 19-20-nov: ~6 % de lectores probables, ~10 al día, rango 4,9 % a 15 % (`docs/propuesta-analytics-bots.md`, §2.6).

## 3 · Las tandas

**Criterio de agrupación: por quién desbloquea.**

| Tanda | Quién desbloquea |
|---|---|
| **6A** | Se arregla sin decisión de nadie. Es mía. La parte 6A-I no espera nada; la 6A-II espera un insumo o una fecha |
| **6B** | Decisión técnica mía, con su fundamento escrito |
| **6C** | Necesita que decidas tú o que actúes tú en una consola |

**Orden:** 6A-I → 6B, cerrando una tanda antes de abrir la siguiente. 6A-II entra conforme lleguen sus insumos. 6C corre en paralelo porque es tuya, y **6C1 va primero**.

### Tanda 6A · sin decisión de nadie

**6A-I · Sin esperar nada**

| # | Ítem | Origen |
|---|---|---|
| 6A1 | ✅ **HECHO hoy.** Rescatar a `.plans/2026-12-06_scripts-rescatados/` los 10 archivos que solo vivían en `/private/tmp` | Chats 3 y 5 |
| 6A2 | ✅ **HECHO hoy.** Memoria: punto de retorno del 6-dic y línea del índice | Los cinco |
| 6A3 | ✅ **Hecho el 6-dic, local y sin publicar (espera 6C11).** Además de los cuatro títulos, las mismas páginas nombraban al medio como «Voces Indígenas» en la descripción, el JSON-LD y la tabla de `/free-api`: 10 cambios en total, con una prueba en `marca-dominio.test.ts` que lee las dos formas (las páginas escriben `\u00ed`, por eso el grep no las veía). Prerender verificado en `/compare`, `/methodology` y `/free-api`; `/no-ads-no-tracking` no se prerenderiza (ya era así). **Quitar la marca vieja de cuatro títulos públicos** (`ComparePage.tsx:13`, `MethodologyPage.tsx:14`, `FreeApiPage.tsx:31`, `NoAdsNoTrackingPage.tsx:9`): «— Voces Indígenas» → «— Impacto Indígena News». Antes, revisar si algún test fija esos títulos. Es cliente: **necesita push y publicación manual** (6C11) | Chat 3, informe A2 |
| 6A4 | ✅ **Hecho el 6-dic.** **Corregir la cabecera del informe de auditoría**, que dice «Nada se commiteó» y ya no es cierto (`f730948` lo versiona) | Chat 3 |
| 6A5 | ✅ **Hecho el 6-dic** (sección «Production on AWS» en `.context/logging.md`, marcada como no verificada en el servidor). **`.context/logging.md`:** anotar el servicio `fkm-news`, `LOG_DIR=/var/log/fkm-news` y `systemctl`, **marcado como documentado en MUDANZA y no verificado en vivo** (hoy el archivo dice «not documented yet»). Solo `.md`: el servidor no recompila por esto | Chats 1 y 5 |
| 6A6 | ✅ **Hecho el 6-dic.** Los dos llamadores son tareas masivas del panel, no jobs: no necesitan piso, pero un lote caído se contaba como 1 fallida (ahora cuenta todas sus historias). `fetchSection` sí se tragaba los fallos, y **sus cinco hermanos también** (El Mostrador, BioBío, CONADI, DISD y El Desconcierto devolvían cero noticias sin error, y el rastreador lo anotaba como fuente tranquila): ahora devuelven `error` y quedan como «Feed error». Austral queda fuera (su vacío puede ser legítimo). **Leer lo que la auditoría de `Promise.allSettled` dejó sin leer:** los otros dos llamadores de `runBatchClassification` (`analysis.ts:314` y `:344`) y `fetchSection` de `elDesconciertoScraper.ts`. Si tragan fallos, aplicarles el patrón del piso de salud | Chat 2 |
| 6A7 | ✅ **Hecho el 6-dic: sí entrega tokens (`usage_metadata`, con el detalle de caché), pero `withStructuredOutput` los descarta salvo con `includeRaw`.** Camino recomendado para 6B2: un callback en `createLLM`. Detalle en `.context/llm-analysis.md`. **Confirmar en el código que el SDK de Claude entrega tokens por llamada.** Es la precondición de 6B2 | Chat 2 |
| 6A8 | ✅ **Preparado el 6-dic:** `server/prisma/limpieza/2026-12-06_assess-medir-fallos.sh` (solo lectura; registro + base). Probado con registros inventados y en un Postgres desechable. **Falta que lo corras tú.** **Preparar la lectura que mide la tasa real de fallos de `assess` en producción**, sabiendo que `job_runs` no sirve (hallazgo 3): usar los logs del servidor y el estado de las historias. Dice si el piso del 50 % dispara una alerta el primer día. Se corre en 6C2 | Chat 2 |

**6A-II · Mías, esperan un insumo o una fecha**

| # | Ítem | Espera |
|---|---|---|
| 6A9 | ✅ **Corrido el 6-dic: resultados en el Anexo C.4; la decisión de 6C25 ya está tomada y aplicada: commit `15f6c0c`, empujado a `main` el 6-dic con CI verde.** **«Antes y después» de la analítica (A6):** correr el análisis, entregar el cuadro (visitantes en bruto contra lectores probables, por país, dispositivo, origen y red, en tres períodos: Azure solo, Cloudflare con Azure, Cloudflare con AWS), revisar si el puntaje clasifica mal a algún grupo real y proponer pesos **antes** de tocar código. Guardar en la memoria | CSV no vacío (6C1, 6C2-b) |
| 6A10 | ✅ **Corrido el 6-dic: propuesta en el Anexo C.2; decidida y aplicada en 6C26 (SQL C y D).** **Cerrar los 24 «REVISAR»** con los criterios (a), (b) y (c) ya fijados: rehacer `decidir.py` con el CSV de AWS | CSV de fuentes (6C2-a) |
| 6A11 | **27-dic: reevaluar el lote local** (15 feeds) volviendo a correr `…-fuentes-comprobar.sql`, porque sus ventanas son relativas a `now()`. La decisión definitiva es con 30 días de datos bajo el prompt sin castigo | Fecha, y que tú corras el SQL |
| 6A12 | **Lista DB-IP (A7):** vencida desde el 1-dic. Pedirte permiso antes de la descarga | Tu permiso |
| 6A13 | ✅ **Medido el 6-dic con la Cost API:** la suscripción FKM (la del medio) gastó **US$0,001 del 30-nov al 5-dic** (solo los embeddings), contra ~US$1,6/día antes del corte; la FEI sigue en **US$4,52/día** (otros proyectos: fei-plataforma, pv-chile, sello; incluida la prueba de disponibilidad de pv-chile, US$0,72/día). El gasto en Claude no se lee desde aquí (consola de Anthropic). **Medir el Azure residual y el gasto de IA tras pasar a Claude** (A9 de la lista del 23-nov) con la Cost API, reintentando con pausa si da 429 | Que `az` esté autenticado |

### Tanda 6B · decisión técnica mía, con fundamento

| # | Ítem | Fundamento |
|---|---|---|
| 6B1 | ✅ **Hecho el 6-dic, local, sin empujar:** tope de 1.000 (provisional; corridas normales de 80 a 260 el 13-oct). Si la cola lo supera, toma las 1.000 más recientes, los reintentos quedan dentro de esa selección y la corrida termina en error diciendo cuántas quedan. Un tope inválido también falla. **Tope de historias por corrida** (`PREASSESS_MAX_STORIES_PER_RUN`, en `server/src/config.ts`): si la cola lo supera, procesa hasta el tope y alerta, en vez de reenviar todo cinco veces | `preassess` solo tiene `MAX_PASSES = 5` y el umbral del 50 % del primer pase. Con la cola en 8.882 el único freno era que el job «fallara», y no fallaba. Costo: un atraso legítimo drena más lento, y la alerta lo dice |
| 6B2 | ✅ **Hecho en código el 6-dic, local:** un callback en `createLLM` suma los tokens de cada llamada en el contexto de la corrida y `runJob` deja una fila en `job_run_events`. Alerta cuando una corrida correcta pasa de 2 veces la mediana de 7 días del mismo job, con 5 corridas o más para comparar. Costo en USD solo con precio verificado (`claude-haiku-5-5`) y sin caché; si no, queda nulo. **Sin la migración de 6C17 no escribe nada** (lo tolera y avisa en el log). **Tokens y costo por corrida**, con alerta si una corrida pasa de 2 veces la mediana de 7 días | Funciona con cualquier proveedor (Claude, Azure o Bedrock). Requiere la tabla nueva de 6C17 y el resultado de 6A7 |
| 6B3 | ✅ **Hecho en código el 6-dic, local:** job `measure_queue_depth`, diario a las 6:45 (antes de la pre-evaluación de las 7:00). Alerta sobre 1.000 historias (el tope de 6B1) o con 3 días de crecimiento sobre 260. La migración de 6C17 crea su fila en `job_runs`: sin ella el job no corre. **Profundidad de cola como métrica diaria**, con alerta si supera un umbral o crece tres días seguidos. Tiene que correr en el scheduler del servidor: la base es privada y GitHub Actions no la alcanza | La cola llegó a 8.882 sin sonar. Usa la misma tabla que 6B2 |
| 6B4 | ✅ **Método hecho el 6-dic** (`.context/llm-analysis.md`, «Cost Line Before Adding Volume») **y volumen medido de las 12 altas:** suman 21,07 historias por día, un 3,8 % de las 561,8 por día de la auditoría; tres feeds hacen el 86 %. **Falta el monto en USD:** necesita una semana de `job_run_events` y el tope diario que fijes con el proveedor. **Línea de costo en todo cambio que multiplica volumen**: antes de agregar fuentes, historias por día × tokens × precio comparado con el tope diario. Documentarlo en `.context/` y **aplicarlo a las 12 altas de 6C7** | El salto del 3-sep coincidió con las ocho categorías y los 96 feeds |
| 6B5 | ✅ **Hecho el 6-dic, local:** `crawl_feeds` termina en error cuando más del 50 % de las fuentes activas cerró su último rastreo en «Feed error» (foto de `last_crawl_result`, no los fallos de la corrida). Arreglado de paso el `catch` de `crawlAllDueFeeds`, que dejaba `last_crawl_result` nulo y sumaba un rastreo vacío a un feed roto. El umbral definitivo, después de medir el 27-dic. **Guard de `crawl_feeds`** (`jobs/crawlFeeds.ts` solo loguea totales y nunca falla; `crawler.ts:227` es el mismo hueco): que falle bajo un piso de salud, con el umbral fijado **desde la foto de `fallos_seguidos`** del CSV de 6C2-a | No se inventa un umbral: el chat 2 pidió medir antes, y el CSV lo mide **Corrección 6-dic:** el umbral se fija desde `ultimo_resultado`, no desde `fallos_seguidos` (que se reinicia). Hoy 30 de 146 activas (20,5 %) terminan su último rastreo con error de descarga; ver Anexo C.3 |

### Tanda 6C · decide o actúa el director

**6C-I · Una puerta, una sentada**

| # | Qué | Opciones y recomendación |
|---|---|---|
| 6C1 | ✅ **Hecho el 6-dic ~11:00Z.** **Abrir el puerto 22 de `fkm-app-sp` a tu IP actual** (Lightsail → `fkm-app-sp` → Redes → regla SSH) | Ver TE TOCA 1. **Recomiendo `<IP actual del Mac>/32`.** Probar después con el comando de §4, paso 0 |
| 6C2 | (a) y (b) ✅ **hechos el 6-dic**; (c), (d), (e) y (f) siguen pendientes. **La sentada SSH**, con todo junto una vez que 6C1 esté hecho: (a) CSV de fuentes · (b) CSV de la analítica, esta vez guardando el error · (c) contar si `ALERT_EMAIL` está en el servidor · (d) `migrate resolve` del paso 5 de medios locales · (e) `BLUESKY_HANDLE` y reinicio, **solo si 6C3 = retomar** · (f) los SQL A y B de fuentes, **solo si 6C4 = sí** | Comandos exactos en §4. Mi recomendación es hacer a, b, c y d; e y f según tus respuestas |

**6C-II · Decisiones, cada una con mi recomendación**

| # | Qué decides | Recomendación |
|---|---|---|
| 6C3 | **Redes del medio:** ¿Instagram ya te deja el cambio? ¿Se retoma? Si sí: `BLUESKY_HANDLE=impactoindigena.news`, reinicio, prueba desde `/admin/bluesky` y luego `/admin/instagram` (las pruebas las haces tú, necesitan tu sesión). Después yo agrego el enlace de Bluesky al pie del sitio y del boletín y corrijo «Voces Indígenas • un programa de la Fundación KM» (un commit, sin push). Aparte: ¿X y YouTube del grupo salen del pie del medio? ¿Se crea `@impactoindigena` en Instagram? | Retomar solo Bluesky; sacar X y YouTube del pie; lo de Instagram para después |
| 6C4 | ✅ **Aplicados en AWS el 6-dic por el director** (A: marca `12:44:41Z`, `UPDATE 17`; B: marca `12:44:47Z`, `UPDATE 6` y `UPDATE 1` que reactivó IEN; los dos con `COMMIT`). **SQL A (17) y B (6 + reactivar Indigenous Environmental Network)** | Ambos. Si no quieres apagar Minería y Desarrollo ni CIPER, se quitan del SQL B sin afectar el resto |
| 6C5 | **¿Qué medios llevan «medio local» (+1)?** Hoy solo Canal Paipote. Claros: Radio Kurruf, Araucanía Noticias, Las Noticias de Malleco, La Voz de Pucón, Angol Noticias, Malleco Noticias, El Informador de Nueva Imperial, UFRO Medios, Desierto FM, LU20 Radio Chubut, Diario Río Negro, moeVarua Rapa Nui. **A confirmar por ti:** Tiempo21, Mapuche Diario, Mapuexpress, El Puelche, Fütawillimapu | Medios, no instituciones (tu decisión del 26-nov habla de medios), y confirmas tú los cinco dudosos |
| 6C6 | **Tres voces comunitarias abandonadas:** Comunicadoras y Realizadoras Indígenas (3.060 días sin publicar), Comunidad de Historia Mapuche (1.174) y Temucuicui (914). Se mantienen Escuela Wayuu (398) y Wallmapu Futa Trawun (200) | Apagarlas: ya es abandono, no «bajo volumen» |
| 6C7 | **Línea de costo (6B4) hecha en volumen, 6-dic:** +21 historias por día (3,8 %). Falta el monto en USD. **12 altas verificadas** (feed vivo, `robots.txt` permitido, artículo legible): The Guardian pueblos indígenas, The Guardian indígenas de Australia, Native News Online, Prensa Comunitaria, AIDESEP, Waatea News, IndigenousX, First Nations Major Projects Coalition (la única económica), Agencia Tierra Viva, Endémico, Observatorio Ciudadano, Intercontinental Cry (la más débil: 33 días). Los feeds exactos están en el informe | Las 12, **después de 6B4**. La reactivación de IEN ya va en el SQL B |
| 6C8 | **Post de Skool:** confirmar «menos de US$45» (mis fuentes dan US$42,99 el 20-nov y US$32,63 el 26-nov; tu cifra de US$44 no la encontré) y «TechSoup» en lugar de «Donatec» (la ficha es `techsoup.cl`). Lo publicas tú. Texto en el Anexo A | «Menos de US$45» y «TechSoup» |
| 6C9 | **¿El medio vuelve a mostrar `contacto@impactoindigena.news`?** Hoy todo apunta a `contacto@fundacionkm.org` ([newsletter.ts:763](server/src/services/newsletter.ts), [config.ts:711](server/src/config.ts), `TermsPage`, `CookiesPage`, `ImprintPage`, `AlertsPage`, `OpenDataPage`). Es decisión de marca | **No, mientras nadie atienda el buzón.** Tú dijiste «Ahora no» al acceso delegado: mostrarlo en el medio mandaría lectores a una bandeja que nadie lee |
| 6C10 | **Alinear el default de `CLIENT_IP_FROM_RIGHT` del código a 2** (producción ya lo fija en 2). Es un cambio de comportamiento, por eso pido el sí | Sí, con una prueba |
| 6C11 | **Orden de push y de publicación manual** de lo que salga de 6A3. Un push a `main` despliega el backend solo; el frontend se publica a mano mientras falten las claves de 6C12 | Cuando 6A3 esté listo, con tu orden en cada paso |

**6C-III · Sentadas de panel**

| # | Qué | Detalle |
|---|---|---|
| 6C12 | **GitHub, unos 5 minutos según el chat 5:** borrar los 3 secretos de Azure y poner `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. Medido hoy: los tres siguen y faltan los dos | Sin las claves, cada cambio de `client/` se publica a mano. Las claves las ingresas tú |
| 6C13 | **Dependabot y proteger `main`** (auditoría CSO 2) | Dependabot primero |
| 6C14 | **Panel de Cloudflare:** apagar el script de detección de bots y el beacon (error de CSP en la consola; deja «Prácticas recomendadas» en 92); decidir AI Labyrinth; opcional, HSTS de la zona a un año; y **decidir el WAF o proxy para la política de IA, cuya fecha de decisión (~5-dic, con 2 a 4 semanas de datos) ya llegó** | Apagar el script y el beacon |
| 6C15 | **Consola de AWS, unos 15 minutos según el chat 2:** presupuesto diario de ~US$3 **sobre el gasto antes de créditos** (con créditos aplicados la factura es US$0 y un presupuesto sobre lo facturado nunca suena) + monitor de Cost Anomaly Detection (umbral ~US$5) + destinatarios: **tu correo atendido más uno de respaldo**, no `contacto@` | Lo haces tú: son tres pantallas y no toco tu cuenta de AWS sin sesión abierta. Los US$3 salen del plan (US$54 al mes ≈ US$1,8 al día), no de una factura: ajustarlos con la primera semana de datos |
| 6C22 | **Cargar la lista de clientes en `/admin/aviso-clientes`** (regla 2 de independencia editorial: el aviso es genérico por decisión tuya del 26-nov y la migración ya está aplicada en AWS; falta solo la lista, que solo tú tienes) | Lo haces tú, en el panel. Tomado de la memoria `project-aviso-clientes-regla2` y del chat 5 |
| 6C23 | **Marcar la casilla «medio local» en `/admin/feeds`** para los medios que resuelvas en 6C5. Depende de que el paso `migrate resolve` (6C2-d) esté hecho | Después de 6C5 y 6C2-d. Tomado del chat 5 y de `project-medios-locales-bono` |
| 6C24 | **Dos avisos de seguridad de Lightsail sobre `fkm-app-sp`**, vistos el 6-dic en la consola: actualización de PHP (CVE-2026-109618 y CVE-2026-109619) y actualización de Linux (CVE-2026-98432). **No verifiqué si el servidor tiene PHP instalado** (el backend es Node). Revisar en la próxima sentada SSH qué paquetes están pendientes y decidir cuándo aplicarlos | Informativo hasta que la sentada SSH funcione. Visto en la captura que mandaste del firewall |
| 6C25 | ✅ **DECIDIDO («Sí, aplicarlo») Y APLICADO el 6-dic: commit `15f6c0c`, empujado a `main` el 6-dic ~12:02Z con CI verde (el despliegue del backend no se miró en el panel).** Un visitante con idioma de navegador ajeno al sitio no pasa de 69 puntos («dudoso»), por fuerte que sea su comportamiento. **Efecto medido antes de aplicar:** quitaba 425 de los 619 «lectores» del período (69 %), todos de China, y arrastraba a solo 7 más. **Verificado después con los 1.342 datos reales:** China queda con 0 «lectores» (1.277 en bruto: 988 dudosos, 283 bots) y los lectores por día pasan a 14,5 · 18,0 · 14,0 en los tres períodos; contraprueba con el código de HEAD: el perfil de China daba `70 lector`, el nuevo da `69 dudoso`. **Cambios:** `server/src/lib/puntajeLector.ts` (una regla antes del tope 0-100 y nota en la cabecera), `puntajeLector.test.ts` (5 casos) y `services/lectoresProbables.test.ts` (2 casos); el panel cuenta el tope entre los «motivos en contra». Suite del servidor: 223 archivos y 2.820 pruebas en verde; `tsc` sin errores en los archivos tocados. **Costo conocido:** un lector real con navegador en chino o alemán también queda en «dudoso» (7 en el período). **No se tocó** el −5 «sin interacción» (Anexo C.4). **Sigue sin probarse** que esos visitantes de China no sean personas: eso lo decide el panel de Cloudflare (seguridad → eventos, puntaje de bots) y qué fichas leen. |
| 6C26 | ✅ **Aplicado en AWS el 6-dic por el director:** los 12 con el SQL C (`2026-12-06_fuentes-aplicar-c.sql`, marca `12:21:26Z`, `1fcfdde`) e Inside Climate News y Austerra con el SQL D (`2026-12-06_fuentes-aplicar-d.sql`, marca `13:06:36Z`, `9df7474`), por su decisión «sí, apágalas»: desde su último rastreo bueno (13 y 9-oct) dan 403 y no entra nada suyo. Los dos SQL están en `main`. **Visto bueno a desactivar 14 feeds más** (propuesta del Anexo C.2), además de los 17 del SQL A y los 6 del B. Los 12 sin producción reciente son decisión limpia; **Inside Climate News y Austerra son las únicas dos con notas publicadas en 90 días** (6 y 5), con último éxito el 13 y el 9 de octubre | **Sí a los 12; para esas dos, decides tú** (apagarlas pierde su producción; la alternativa que no evade es pedir a la fuente que permita el rastreador). Yo redacto el SQL con las guardas habituales cuando digas sí |

**6C-IV · Condicionales y con fecha**

| # | Qué | Cuándo |
|---|---|---|
| 6C16 | **Primera factura real de AWS:** confirmar que Lightsail está en «Applicable Products» (Billing → Credits) y que aparecen los «créditos aplicados». **Confirmar también** en la consola de la organización que los US$200 de Claude se renuevan cada mes | Cuando llegue la primera factura |
| 6C17 | **SQL de la tabla de eventos listo el 6-dic:** `server/prisma/migrations/20261206000000_job_run_events/migration.sql` (probado dos veces en un Postgres desechable; se puede correr de nuevo sin efecto). La columna de **intentos por historia no está escrita**. **Migraciones que corres tú en AWS** (regla del repo: nunca `migrate dev`): la tabla de eventos por corrida (6B2 y 6B3) y la columna de **intentos por historia** (una historia que falle 3 veces sale de la cola y queda visible en el panel) | Cuando 6A7 y 6B2 estén listos; yo escribo el SQL |
| 6C18 | **Remitente de Brevo del `.news` (etapa 3 del rebrand):** agregar el `include` de Brevo al SPF **antes del primer envío**. Con `-all` activo, sin eso el boletín se va a spam; con `~all` se perdonaba | El día que configures el remitente |
| 6C19 | **Renovación de `impactoindigena.news`:** expira el **3-mar-2027** en DonDominio. Verificar la renovación automática | Antes de esa fecha |
| 6C20 | **Recordatorios fechados:** simulacro trimestral de la alerta (bajar un umbral a US$0,01 y confirmar que el correo llega a quien lo lee) · revisión semanal de 5 minutos de Claude, AWS y el residual de Azure, con aviso que suene sobre el gasto normal y no debajo · próxima solicitud a TechSoup desde el **1-jul-2027** · URI de LinkedIn antes de marzo de 2027 | En tu calendario |
| 6C21 | **Sin acción hasta que decidas, pero a la vista:** (a) un TXT `_zzfvffw0noo7hwywa65lv2s3j1rgeh` huérfano en la zona del `.news`, con forma de token de verificación de un servicio que nadie identifica (inocuo); (b) una **solicitud de licencia de Microsoft 365 Copilot pendiente** de aprobar o rechazar en el panel (ajena a este repo); (c) ocho dominios del tenant sin DKIM (`impactoindigena.ai`, `.legal`, `.org`, `vocesindigenas.org`, `vocesmapuche.cl`, `vocesaraucania.cl`, `micotalent.cl`, `conuepan.com`): no se tocan hasta decidir cuáles envían correo de verdad; (d) el proyecto de Pages se llama todavía `vocesindigenas.pages.dev`: funciona, solo confunde al leer el DNS | — |

## 4 · La sentada SSH: comandos exactos

**Antes de copiar nada.** Dos de estos comandos fallaron en los chats por el mismo motivo: dejaron un dato por rellenar en un bloque ejecutable. Acá la IP va en una variable, y el comando de prueba confirma que la conexión funciona antes del resto. La IP fija de `fkm-app-sp` está en `impactoindigena/docs/MUDANZA_AWS_SAO_PAULO_2026-11-25.md` línea 167 y en la memoria `project-auditoria-fuentes-2026-12-02`; no se escribe en este archivo porque `.plans/` se versiona.

**Paso 0 · Definir la IP y probar la conexión** (después de 6C1). Si responde `conexión ok`, sigue; si se queda colgado, el firewall todavía no admite tu IP:

```bash
export FKM_IP=la_ip_fija_de_fkm_app_sp
```

```bash
ssh -i ~/.ssh/fkm-lightsail-sp -o ConnectTimeout=10 ubuntu@"$FKM_IP" 'echo conexión ok'
```

**6C2-a · CSV de fuentes.** Solo `SELECT`; el SQL viaja por stdin y no queda copiado en el servidor; el error se guarda en un archivo que puedo leer yo:

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" 'set -a; . ~/apps/news.env; set +a; psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" -v ON_ERROR_STOP=1 -f -' < "/Users/venancio/Claude Repo/vocesindigenas/server/prisma/limpieza/2026-12-02_fuentes-comprobar.sql" > ~/Downloads/fuentes-aws-2026-12-03.csv 2> ~/Downloads/fuentes-aws-error.txt; echo "código de salida: $?"
```

**6C2-b · CSV de la analítica.** Es el comando del chat 5, ahora guardando también el error (el original no lo guardaba, y por eso no se supo por qué quedó vacío). Sobrescribe el archivo de 0 bytes:

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" 'set -a; . ~/apps/news.env; set +a; psql "${DATABASE_URL%%\?*}?sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem" -v ON_ERROR_STOP=1 -f -' < "/Users/venancio/Claude Repo/vocesindigenas/docs/antes-despues-analitica-consulta.sql" > ~/Downloads/analitica-aws-2026-12-04.csv 2> ~/Downloads/analitica-aws-error.txt; echo "código de salida: $?"
```

Para comprobar los dos CSV (no debe haber ceros ni archivos de error con contenido):

```bash
wc -c ~/Downloads/fuentes-aws-2026-12-03.csv ~/Downloads/analitica-aws-2026-12-04.csv ~/Downloads/fuentes-aws-error.txt ~/Downloads/analitica-aws-error.txt
```

**6C2-c · ¿Está `ALERT_EMAIL`?** Solo cuenta: no muestra el valor. `1` significa que está:

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" "grep -c '^ALERT_EMAIL=' ~/apps/news.env"
```

**6C2-d · Paso 5 de medios locales.** Solo ordena el historial de migraciones; no cambia cómo funciona el sitio (de la memoria `project-medios-locales-bono`; el comando es el de `.context/database-migrations.md:90`, con el entorno del servidor):

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" 'cd ~/apps/news && set -a; . ~/apps/news.env; set +a; npm run db:migrate:resolve --prefix server -- --applied 20261126000000_feeds_is_local'
```

La ruta `~/apps/news` sale de la memoria (`~/apps/news/server`); **no la verifiqué en el servidor**. Si el comando dice que no encuentra el directorio, no insistas: pásame el error.

**6C2-e · Bluesky (solo si 6C3 = retomar).** Primero ver el estado, sin mostrar la contraseña; si la contraseña da `0`, hay que crear una contraseña de aplicación en Bluesky (Configuración → Contraseñas de app) y cargarla tú:

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" "grep '^BLUESKY_HANDLE=' ~/apps/news.env; grep -c '^BLUESKY_APP_PASSWORD=' ~/apps/news.env"
```

Solo si el primero mostró el handle viejo y el segundo dio `1`:

```bash
ssh -i ~/.ssh/fkm-lightsail-sp ubuntu@"$FKM_IP" "sed -i 's/^BLUESKY_HANDLE=.*/BLUESKY_HANDLE=impactoindigena.news/' ~/apps/news.env && sudo systemctl restart fkm-news && sleep 5 && systemctl is-active fkm-news"
```

Debe responder `active`. El nombre `fkm-news` y el reinicio con `systemctl` vienen de MUDANZA (líneas 261 y 269); **el `sudo` no está verificado**. Después de reiniciar, el scheduler vuelve a leer su registro y la autopublicación de Bluesky se activa recién cuando tu prueba desde `/admin/bluesky` salga bien.

**6C2-f · SQL A y B de fuentes (solo si 6C4 = sí).** Los dos tienen guardas que abortan si un id no coincide o si un feed publicó en los últimos 90 días, y su reversión está en el comentario final de cada archivo. Se corren igual que 6C2-a, con `…-aplicar-a.sql` primero y `…-aplicar-b.sql` después, y **se leen sus mensajes antes de seguir**. Los redactaré con el mismo patrón de redirección cuando llegue el momento.

## 5 · Lo que no se hace (decisiones tomadas; no se re-litigan)

1. **No se empuja a `main` sin tu orden.** Despliega solo y el servidor recoge `main` cada 5 minutos.
2. **No se da acceso delegado a `contacto@impactoindigena.news`** (tu «Ahora no» del 30-nov). Tampoco se propone por iniciativa propia convertirlo en buzón compartido.
3. **No se toca más la autenticación del `.news`:** SPF `-all` y DMARC `quarantine` están cerrados. Salvo 6C18.
4. **No se evade un 403 ni un `robots.txt`.** Si la fuente bloquea al rastreador, se desactiva.
5. **No se aplica un filtro léxico a la prensa general.** Sobre el cuerpo ahorra el 94 % de las llamadas pero pierde el 37 % de las notas de esos feeds; sobre el título conserva el 22 %. Se reabre solo si se mide el costo por evaluación.
6. **No se reabre WebP/AVIF ni el JS y CSS sin usar** (decidido el 6-oct; 40 y 11 KiB).
7. **No se crea `.gstack/pregate.json`** para silenciar el `UNMAPPED` de `/verify`: su runner es `bun test` y este repo usa vitest. Si quieres que `/verify` funcione acá, es una tarea aparte.
8. **No se toca el endpoint `/api/public/coverage/comparison` ni su método en `api.ts`:** quedaron sin uso tras retirar la sección de `/compare`. Es inocuo mientras nada lo muestre; se retira si la sección no vuelve.
9. **No se copia el valor de ninguna variable de entorno** a chats ni a archivos. Solo se cuenta si está.
10. **El árbol es compartido:** `git status --short` y `git diff --cached --name-only` antes de tocar nada, `git add` solo de archivos nuevos y nombrados, `git commit --only` con las rutas, y verificar después.

## 6 · Fechas

| Fecha | Qué |
|---|---|
| **Ya vencidas** | A6 «antes y después» (~28-nov) · A7 lista DB-IP (1-dic) · decisión del WAF para la política de IA (~5-dic) |
| 27-dic-2026 | Reevaluar el lote local (6A11) |
| marzo 2027 | URI de LinkedIn antes de soltar el dominio viejo |
| 3-mar-2027 | Expira `impactoindigena.news` (6C19) |
| 4-may-2027 | Vence el crédito de Azure Sponsored (US$2.000) |
| 1-jul-2027 | Próxima solicitud a TechSoup (US$95) |
| 15-oct-2027 | Rige la Ley 21.719 (Ley 21.855, DO 23-nov-2026). Las fechas «1-dic» de la lista del 23-nov (C1 a C5, A8) ya no corren |
| 29-feb-2028 | Vencen los US$1.000 de AWS TechSoup |

## 7 · Sin verificar

- Que DKIM siga `Valid` en Defender hoy; que `ALERT_EMAIL` esté en el servidor; que los logs estén en `/var/log/fkm-news`; la ruta `~/apps/news` y el `sudo` de §4.
- **La causa exacta del CSV vacío.** El cambio de IP y el puerto 22 cerrado la explican, pero no vi el error de `ssh` porque el comando no lo guardaba. Es la hipótesis más fuerte, no una prueba.
- La factura real de AWS (US$54 al mes es plan) y que Lightsail esté en «Applicable Products».
- El Azure residual (la Cost API dio 429 el 1-dic) y la renovación mensual de los US$200 de Claude.
- La tasa real de fallos de `assess` en producción y si el piso dispara una alerta el primer día.
- Que el reinicio del backend del 4-dic ~06:50Z (visto por el chat 5) tuvo causa: hoy el uptime cuadra con el push de `6c5e142` y no hay un reinicio posterior, pero la causa de aquel no se averiguó.
- Si algún test fija los títulos de las cuatro páginas de 6A3.

## 8 · Respaldo de los chats antes de borrarlos

Se exportaron las cinco transcripciones completas (conversación, subagentes y metadatos) el 6-dic-2026, y se comprobó con `unzip -t` que los cinco zips se leen sin errores. Quedan en `~/Downloads/`; no se pudieron renombrar ni agrupar en una carpeta (el sistema no deja crear carpetas ahí), así que la correspondencia es esta:

| Chat | Archivo en `~/Downloads/` | Tamaño |
|---|---|---|
| 1 · Pendientes del repo | `session-export-1796552586691.zip` | 1.263.720 bytes |
| 2 · Azure credits overspend analysis | `session-export-1796552587140.zip` | 3.405.451 bytes |
| 3 · Auditoría de fuentes | `session-export-1796552587695.zip` | 3.599.357 bytes |
| 4 · Correo contacto@impactoindigena.news | `session-export-1796552588280.zip` | 19.457.106 bytes |
| 5 · Mejoras de PageSpeed mobile | `session-export-1796552589429.zip` | 3.007.311 bytes |

Con estos respaldos, borrar los chats deja de ser irreversible para el contenido: el plan es la entrada, los zips son el archivo.

---

# ANEXO A · Post de Skool, versión aprobada por el director (literal)

Es el texto del chat 2 tras «incluye la segunda lección y ajusta la frase de los US$70 y como los cubro». **Solo existía en el chat.** Dos datos sin confirmar: «menos de US$45» y «TechSoup» (6C8). Antes de publicarlo, el chat 2 dejó tres avisos:

- La frase de los US$70 está redactada como **previsión**: los US$54 son el plan de AWS, no una factura, y no se confirmó que los créditos de TechSoup apliquen a Lightsail. Con la primera factura, revisar que aparezca «créditos aplicados».
- «Hasta mayo» de la primera línea es exacto: es el crédito de Azure, de US$2.000, del 4-may-2026 al 4-may-2027.
- El promedio de US$195 al mes de la tercera lección viene de la memoria del 26-nov. Se re-midió agosto (US$185,82) y es coherente, pero no mayo, junio ni julio.

> 🏴‍☠️ **Viernes de Cagarla y Aprender — Semana 49, 2026**
>
> Gasté US$807 en inteligencia artificial en dos meses, y el crédito de Azure que tenía que durarme hasta mayo se acabó en noviembre. Lo peor: mi panel decía que todo andaba bien.
>
> Armé un medio de noticias, impactoindigena.news. Todos los días rastrea fuentes y un modelo de IA evalúa qué vale la pena publicar. Una de las etapas revisa las noticias nuevas en lotes de diez. Desde julio, el modelo devolvía a veces una etiqueta que mi código no aceptaba. Y mi validador, en vez de descartar esa noticia, descartaba el lote entero.
>
> Las noticias no avanzaban. Cada corrida volvía a mandar la cola completa, cinco veces, cuatro veces al día, y cada llamada se pagaba igual aunque el resultado se botara. El bug dormía. Lo despertó mi propio crecimiento: en septiembre sumé más fuentes, la cola llegó a 8.882 noticias y el gasto pasó de US$1,4 a unos US$36 al día. Más de US$700 de más, cerca de un tercio del crédito del año.
>
> Por qué no lo vi: el trabajo terminaba «sin error». Fallaba el 99 % de los lotes y el panel salía en verde. Las alarmas sonaban por cosas menores y callaban justo en la que importaba. Lo descubrí de rebote, preguntando por qué las noticias no pasaban, no mirando la plata.
>
> Y cuando el crédito ya estaba flaco, culpé a las imágenes y a Instagram. Eran el 3 % del gasto (US$25 de US$807). El resto era texto, mal validado.
>
> Qué cambié: el validador ya no tumba el lote por una noticia. Si un pase deja pasar menos de la mitad, el trabajo falla y me avisa. Puse tope de gasto en la API de Claude y alertas de presupuesto en las nubes. Y miro el costo diario como termómetro.
>
> Cómo cerré el hoyo: me quedaban menos de US$45. Postulé a un grant de AWS para ONG vía TechSoup (US$1.000 en créditos, con una tarifa de US$95) y moví el sistema a AWS. Hoy todo cuesta unos US$70 al mes: US$54 de servidor y base de datos, que van contra esos US$1.000 (me alcanzan para unos 15 meses), y US$15 de IA, que salen de los créditos de API de Claude para ONG. Mientras duren los créditos, de mi bolsillo sale casi nada. Son cifras previstas; todavía no tengo la primera factura de AWS.
>
> Lo que aprendí:
> 1. Un trabajo en verde no es un trabajo que produce.
> 2. El costo diario es el síntoma que no miente.
> 3. Aun sin el bug, el crédito no llegaba a mayo: yo gastaba unos US$195 al mes contra US$2.000 al año. El error solo lo adelantó unos tres meses y medio.
>
> ¿Qué trabajo tuyo te ha dicho «todo bien» mientras se comía la plata?

---

# ANEXO B · Qué ids de la lista del 23-nov tocaron estos chats

La lista base (`project-pendientes-2026-11-23`, tandas C/A/B) sigue siendo la de entrada para todo lo que no está en esta tabla.

| Id de la lista del 23-nov | Estado tras estos chats | Dónde |
|---|---|---|
| C6 · borrar el secreto `DATABASE_URL` | **Abierto**, medido hoy | 6C12 |
| C7 · Dependabot y proteger `main` | Abierto | 6C13 |
| C8 · DKIM y después DMARC | ✅ **Cerrado 4-dic.** DKIM `Valid` en `.news` y `.com`; SPF `-all` y DMARC `quarantine`, confirmados hoy con `dig` | Chat 4 |
| C9 · sentada en la base (SQL A8, rehospedar imágenes, `db:migrate:resolve` de la analítica, `marcar-aplicadas.sh`, suprimir 2 correos de prueba) | **Abierto.** Se suma a la sentada SSH, y hoy está trabada por el firewall | 6C1, 6C2 |
| C11 · claves de Cloudflare en el repo | Abierto | 6C12 |
| C12 · URI de LinkedIn | Sin cambios; antes de marzo de 2027 | 6C20 |
| C15 · inactivar Americas Quarterly, IPCC y The Daily Star | **Absorbido por la auditoría:** Americas Quarterly y The Daily Star están en el SQL A; IPCC está entre los 24 «REVISAR» | 6C4, 6A10 |
| C16 · fuentes de la Araucanía | **Absorbido por la auditoría:** UFRO, Gorbea y prensa municipal de Angol están en el SQL A; el resto, en los 24 «REVISAR» y en «medio local» | 6C4, 6C5, 6A10 |
| C24 · redes propias (Bluesky y Facebook) | Abierto; en pausa por tu orden | 6C3 |
| C28 · WAF o proxy para la política de IA | **La fecha llegó** (~5-dic) | 6C14 |
| C29 · renovar `.news` antes del 3-mar-2027 | Abierto; fecha confirmada con el RDAP del chat 4 | 6C19 |
| A6 · «antes y después» de la analítica | **Preparado y trabado por el CSV** | 6A9 |
| A7 · lista DB-IP | Vencida | 6A12 |
| A9 · gasto de Azure OpenAI tras pasar a Claude | Abierto; la Cost API dio 429 el 1-dic | 6A13 |
| Hallazgo «logs de `fkm-news` sin ubicar» | **Respondido en la documentación**, sin verificar en vivo | 6A5 |
| Hallazgo «`server/.env` local con la base de Azure borrada» | Sin cambios; inofensivo | — |
| Hallazgo «default 3 de `CLIENT_IP_FROM_RIGHT`» | Sin cambios | 6C10 |
| Hallazgo «reinicio del backend el 4-dic ~06:50Z sin push» | Causa sin averiguar | §7 |

Los demás ids (C1 a C5, C13, C14, C17 a C23, C25 a C31, A1 a A5, A8, A10 a A24, B1 a B24) **no los tocó ningún chat** y siguen como están en esa lista.


---

# ANEXO C · Resultados de 6A9 y 6A10 con los CSV de AWS (6-dic ~11:00Z)

## C.1 Los datos

- **Fuentes:** 208 feeds (146 activos, 62 apagados) = los 207 de la auditoría más Canal Paipote, el único con «medio local». Archivo de error vacío. Un primer cálculo mío decía 229 filas: era un error, contaba líneas y los mensajes de error multilínea del CSV las inflaban.
- **Analítica:** 1.342 filas del 6-nov al 6-dic (31 días): 1.068 de visitantes, 118 de vistas y 156 de robots. **El 6-dic es un día parcial.** Se excluyen el 23, 24 y 26-nov. La línea «excluidas … 18534» de `analizar.ts` suma `n` de todas las tablas, incluidas las vistas y los robots: no es un número de visitantes.

## C.2 Los 24 «REVISAR» (6A10)

**Dos hechos del código que invalidan parte de los criterios fijados antes de ver los datos:**
1. `fallos_seguidos` se reinicia a 0 al llegar a `MAX_CONSECUTIVE_FAILURES = 3` (`feed.ts:152-155`). **Nunca llega a 3**, así que el criterio (b) no puede dispararse, y «fallos = 0» no prueba que el feed esté sano.
2. `ultimo_error` persiste hasta el próximo éxito (`feed.ts:137-146`). Un feed con «304 not modified» o «No new articles» responde hoy, aunque su `ultimo_error` diga lo viejo. Lo que mide el estado actual es `ultimo_resultado`.

**Con los criterios originales:** (a) 3 feeds → MANTENER · (b) 0 · (c) 0 (el único activo con último rastreo anterior al 5-dic es DOCIP Weekly News, 30-nov, que ya está en el SQL A). **Quedan 21 sin criterio.**

**Propuesta con una regla derivada después de ver los datos** (y por eso va como propuesta, no como aplicación de lo fijado antes). Se usa el estado del último rastreo desde AWS, comparado con el error del respaldo de Azure:

| Grupo | n | Feeds | Fundamento |
|---|---:|---|---|
| **MANTENER** | 3 | Instituto de Estudios Indígenas e Interculturales · LU20 Radio Chubut · El Puelche | Rastreo exitoso desde AWS el 28-nov, 28-nov y 4-dic. Sus errores del respaldo (ECONNABORTED, 415) eran de la IP de Azure: confirma esa hipótesis para estos tres |
| **MANTENER Y VIGILAR** | 7 | Mapuche International Link · Angol Noticias · Identidad Territorial Lafkenche · Malleco Noticias · Municipalidad de Lautaro · BC Gov – Reconciliation · CCIB | El feed responde hoy («304» o «sin artículos nuevos»); el error viejo es residuo. **Ojo:** un 304 prueba que el feed responde, no que se puedan extraer sus artículos (Angol y Malleco fallaban con 415 al extraer). Se reevalúan el 27-dic |
| **DESACTIVAR (propuesta)** | 14 | **HTTP 403 desde Azure y desde AWS (8):** Inside Climate News, Austerra, Diálogo Chino LatAm, IPBES, IPCC, Municipalidad de Curarrehue, de Freire y de Perquenco · **Tiempo agotado (4):** Corparaucanía, Ministerio de Agricultura (búsqueda), Municipalidad de Villarrica, SOFO · **HTTP 520 (1):** IPRI · **Extracción (1):** Municipalidad de Los Sauces (sitemap) | Fallan desde las dos IP. La fuente bloquea al rastreador y no se evade. Doce no tienen ninguna nota publicada en 90 días. **Dos sí:** Inside Climate News (6 publicadas, 154 evaluadas) y Austerra (5), con último éxito el 13 y 9-oct |

**Límites:** el «falla desde AWS» sale de un rastreo (5 o 6-dic) más el del respaldo. Un 403 o un tiempo agotado pueden ser transitorios. Por eso apagar es reversible y el 27-dic se vuelve a medir con el mismo SQL.

## C.3 Línea base para el guard de `crawl_feeds` (6B5)

- De las 146 activas, **30 (20,5 %) terminaron su último rastreo en «Feed error»**: 13 son de las 24 de arriba y 17 están fuera.
- Otros estados: 41 «No new articles», 40 «304 not modified», 7 «articles failed extraction», 3 «No items in feed»; el resto trajo artículos nuevos.
- Rastreo: 73 feeds el 6-dic y 72 el 5-dic, y 1 el 30-nov (DOCIP). Cada feed se rastrea más o menos cada dos días.
- **Consecuencia:** el guard debe medir `last_crawl_result`. Un piso del 50 % de fallos queda a unas 2,4 veces del nivel normal de hoy (20,5 %), y ese nivel bajará cuando se apliquen los SQL A y B (varios de los 30 son feeds que esos SQL apagan). El umbral definitivo se fija después de aplicarlos.

## C.4 Analítica: el «antes y después» (6A9)

**Por período, con y sin China** (visitantes-día; «lector» es el puntaje de `puntajeLector.ts`, ≥ 70):

| Período | Días | Bruto/día | …de China | …resto | Lectores/día | …de China | …resto |
|---|---:|---:|---:|---:|---:|---:|---:|
| P1 · 21-22 nov (Azure, sin Cloudflare) | 2 | 160 | 30 | 130 | 14,5 | 0,0 | **14,5** |
| P2 · 25-nov (Cloudflare + Azure) | 1 | 188 | 76 | 112 | 28,0 | 9,0 | **19,0** |
| P3 · 27-nov a 6-dic (Cloudflare + AWS) | 10 | 193 | 114 | 79 | 56,2 | 41,6 | **14,6** |

- **«Antes» (6 a 20-nov):** 464 por día en bruto, sin señales; no se puede puntuar, solo comparar el bruto. Es el período con más basura.
- **Sin China, los lectores no crecen:** 14,5 → 19,0 → 14,6 por día. Todo el aumento aparente (14,5 → 56) es China.
- **Sin China, el tráfico bruto baja de 130 a 79 por día** mientras los lectores quedan planos. Es compatible con que Cloudflare y AWS hayan filtrado tráfico que no era de lectores sin perder lectores. **Muestra pequeña:** P1 son 2 días y P2 uno.
- **Contra la estimación del 19-20 nov** (~6 % de lectores probables, ~10 por día, rango 4,9 a 15 %): sin China el porcentaje es 11,2 % (P1), 17,0 % (P2) y 18,5 % (P3). Los lectores por día (14 a 19) quedan algo sobre los ~10 estimados.

**China: el grupo que el puntaje clasifica mal.** 1.277 visitantes-día entre el 21-nov y el 6-dic:
- **99,7 % desde escritorio** (1.273 de 1.277; 4 desde móvil). **Señal débil:** en el resto del mundo también domina el escritorio (92 %, 1.066 de 1.162).
- **0 % llega desde un buscador, una red social u otro sitio.** El 100 % entra «directo». En el resto del mundo, el 18,5 % no lo es (215 de 1.162: 120 de redes sociales, 91 de buscadores y 4 de otros sitios o internos). Si China fuera como el resto, habría unos 236 visitantes no directos; hay 0.
- **Crece sin una causa conocida:** 39 por día el 21-nov, 76 el 25-nov, unos 80-100 hasta el 2-dic, y 124, 177, 142 y 162 del 3 al 6-dic.
- **El 98,7 % tiene idioma de navegador «ajeno al sitio»**, lo que también le pasaría a un lector chino real: esa señal sola no distingue.
- **Los 425 «lectores» de China tienen el mismo perfil:** interactuaron, vieron 2 páginas o más y leyeron una ficha, todos directos y de idioma ajeno. Suman 50 + 10 (interacción) + 5 (red que no es de nube) − 10 (idioma) + 10 (páginas) + 5 (ficha) = **70, justo el umbral**.
- 271 de esos 1.277 salen de redes de nube conocidas (Tencent 150, Huawei 111, Baidu 9, Vultr 1); el puntaje ya los descuenta.

**Mi lectura:** lo más probable es que no sean lectores. Es el patrón de navegadores automatizados que ejecutan JavaScript e interactúan. **No es una prueba:** el sistema no guarda IP ni agente de navegador por diseño, y un lector real con un VPN o desde una universidad china también tendría idioma ajeno. Cómo se probaría: el panel de Cloudflare (seguridad → eventos, puntaje de bots) y qué fichas leen, en qué orden y a qué hora. Esos datos no están en este CSV.

**Hispanohablantes** (CL, MX, AR, ES, CO, PE, BO, EC, GT, VE): 103 visitantes-día, 57 lectores (55,3 %), 46 dudosos, 0 bots. Los 46 quedan en «dudoso» solo por el −5 de «sin interacción». Desde escritorio solo el 46 % pasa a lector, y desde móvil el 89 %: la diferencia es el +5 de «móvil o tableta». **No recomiendo subir pesos:** los 423 visitantes de EE. UU. que entran directos, ven una página y tienen idioma coherente compartirían el efecto y no hay evidencia de que sean lectores. Es una decisión que no tiene dato para zanjarse; la dejo como está.
