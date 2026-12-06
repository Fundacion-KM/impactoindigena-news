# Auditoría de fuentes · 2-dic-2026

> Tabla por feed (207 filas, con motivo): [`2026-12-02_auditoria-fuentes.csv`](2026-12-02_auditoria-fuentes.csv).
> SQL listos, probados en un clon desechable: `server/prisma/limpieza/2026-12-02_fuentes-comprobar.sql` (solo lectura) · `…-aplicar-a.sql` · `…-aplicar-b.sql`.
> **Estado al 6-dic-2026 (esta cabecera decía «Nada se tocó en producción. Nada se commiteó.», cierto el 2-dic al escribirla).** El informe, el CSV y los tres SQL se versionaron en `f730948` (2-dic). En AWS, el director corrió `…-comprobar.sql` y aplicó el 6-dic los SQL A (17 apagados) y B (6 apagados y Indigenous Environmental Network reactivada), más dos SQL nuevos que salieron de los 24 «REVISAR»: `2026-12-06_fuentes-aplicar-c.sql` (12 apagados) y `…-aplicar-d.sql` (Inside Climate News y Austerra, que dan 403 desde octubre). En total, 37 apagados y 1 reactivado: 146 → 110 activas, calculado desde el CSV de AWS y no medido. Desactivar no borra: las notas publicadas de esos feeds siguen en el sitio. La reevaluación del lote local queda para el 27-dic.
> **Actualización 2-dic, tarde (C1, decidido por el director):** la sección «Relevancia real: indígena vs. internacional» se retiró de `client/src/pages/ComparePage.tsx`. `tsc` limpio, 759 tests del cliente en verde y el prerender de `/compare` ya no la trae. **Commiteada en `f53cd25` y publicada a mano en Cloudflare Pages el 3-dic.** En la misma página, «Más de 82 fuentes en cinco idiomas» tampoco es cierto: la API del 2-dic da 146 fuentes en dos idiomas (es 82, en 64). **Corregido a «Más de 100 fuentes en español e inglés» en `e6ea1ad`, publicado el 3-dic.**

---

# RESUMEN EJECUTIVO

**Propósito.** Revisar las fuentes del medio y decidir cuáles actualizar, apagar o añadir.

**Dónde estamos (cifras).**
- 207 feeds: 145 activos, 62 apagados (estado al corte del 26-nov; hoy el sitio muestra 146, por Canal Paipote).
- En 90 días se evaluaron **50.564 historias y se publicaron 2.484 (4,9 %)**.
- **Una sola entrada, la búsqueda de Google News, produce el 48 % de todo lo publicado en la historia del medio** (2.618 de 5.442) y **el 60 % de lo de los últimos 90 días** (1.498 de 2.484). Diez feeds producen el 74 % de lo histórico (4.036) y el 81 % de lo reciente (2.001).
- **62 feeds activos no publicaron nada en 90 días** y consumieron 2.360 evaluaciones del modelo.

## TE TOCA (6)

1. **[B3] Correr en AWS una lectura (solo `SELECT`) y devolverme el CSV.** *Opciones:* hoy · después de aplicar la tanda A. **Recomiendo hoy:** es lo único que separa «bloqueado por la IP de Azure» de «bloqueado de verdad» para 24 feeds.
2. **[A1, B1, B2] Dar el visto bueno y correr dos SQL de apagado.** A apaga 17 feeds muertos; B apaga 6 sin retorno y reactiva 1. *Opciones:* A y B juntos · solo A. **Recomiendo ambos:** ninguno publicó una nota en 90 días (la propia guarda lo verifica) y se revierten con una línea.
3. **[C1] La página pública `/compare` atribuye a «BBC, DW, Le Monde» lo que miden municipalidades y hospitales de la Araucanía.** *Opciones:* ocultar la sección · reclasificar y volver a cargar prensa internacional real. **Recomiendo ocultarla ya:** afirma en público algo que no es verdad.
4. **[C2] ¿A qué medios se les marca «medio local» (+1)?** Solo Canal Paipote lo tiene. *Opciones:* los 17 candidatos de la lista · solo los de base territorial inequívoca. **Recomiendo marcar medios, no instituciones**, y confirmar tú los 6 dudosos.
5. **[C3] Tres voces comunitarias llevan años sin publicar** (8,4 · 3,2 · 2,5 años). *Opciones:* apagarlas · dejarlas. **Recomiendo apagarlas:** ya no es «bajo volumen», es abandono; tu criterio de agosto era «bajo volumen ≠ roto».
6. **[C4] Visto bueno a 12 altas y 1 reactivación**, todas con feed vivo, `robots.txt` permitido y artículos legibles. *Opciones:* las 12 · solo las 6 de la primera mitad. **Recomiendo las 12** (cuestan 10 minutos en el panel).

## HECHO

- Respaldo del 28-nov restaurado en un Postgres desechable (207 feeds, 121.529 historias); **las 207 URLs sondeadas hoy** y 55 candidatos nuevos probados. Clon **borrado** (contenía datos de suscriptores).
- 3 SQL escritos y **probados en el clon, incluido el camino negativo**: las guardas abortan si un id no coincide o si un feed publicó en 90 días. La prueba encontró dos defectos míos antes de entregarlos (ver HALLÉ 9).

## HALLÉ

1. **`/compare` miente en público.** Dice «medios internacionales (BBC, DW, Le Monde…) 5,8/10 · 14 noticias · 47 fuentes». Esas 47 son municipalidades, hospitales, servicios de salud y medios de la Araucanía; BBC y DW no existen como feed. Verificado en la página renderizada y en `/api/coverage/comparison`.
2. **El juicio sobre el lote local está sesgado.** De 63 feeds creados el 4, 12 y 13-oct, 328 historias llegaron a evaluación completa y se rechazaron; **259 tienen «local» o «regional» entre los antifactores**. Es el castigo que mandaste quitar el 26-nov. No prueba causalidad.
3. **Los errores 403/415/ECONNABORTED del respaldo dependen de la IP.** El 415 de 10 sitios chilenos no se reproduce con las mismas cabeceras desde otra IP.
4. **Servindi está muerto de hecho:** sus dos feeds tienen un ítem más nuevo de hace ~8 años y la portada no declara otro. Es una fuente clave andino-amazónica sin cobertura por feed.
5. **Generalistas:** los 11 feeds activos con 1.000 o más evaluaciones en 90 días (sin contar la búsqueda de Google News) consumieron 33.729 evaluaciones y dieron 185 notas (0,5 %). Un filtro léxico no es victoria limpia (ver desarrollo).
6. **Economías Indígenas:** los 14 feeds con ese tema (5 activos) publicaron **0 notas en 90 días**. Lo económico entra por la búsqueda de Google News (seis consultas de economía desde agosto); entre las altas solo apareció una fuente económica verificada (FNMPC).
7. **Regiones casi vacías:** de los 146 feeds que muestra la API, Pacífico 2 · África subsahariana 2 · Europa occidental 1; otros 38 no tienen región declarada.
8. **Mi propia corrección:** UNPFII/DISD parecía muerto y no lo está (scraper vivo, 12 filas, la más nueva del 10-nov). Lo dejé fuera de la lista.
9. **Los dos defectos de mis SQL**, hallados al probarlos: el CSV salía con una línea de eco arriba, y el `UPDATE` afectaba **0 filas** porque la coma quedó dentro del comentario `-- título`. Corregidos; se agregó una guarda posterior que aborta si queda algo activo.

## SIGO CON

- Guardar esto en la memoria y en la lista de pendientes.
- Cuando traigas el CSV de AWS: rehago la tabla y cierro los 24 feeds «REVISAR».
- Sin cambios en producción ni commit hasta que lo pidas.

---

# DESARROLLO COMPLETO

## 1 · Método y límites (leer antes de usar las cifras)

| Fuente de dato | Qué es | Límite |
|---|---|---|
| `_respaldos/2026-11-28/impactoindigena_news.dump` | Volcado de Azure del 28-nov 08:05 (pg 18.6). El último `last_crawled_at` es el **26-nov 11:08**: es la base **congelada al corte a AWS**. | No incluye Canal Paipote ni nada posterior al 26-nov. Los errores vienen de la IP de Azure. |
| `GET /api/sources/profiles` (vivo, 2-dic) | `storyCount` = publicadas en los últimos 90 días (`routes/public/sources.ts:98`). | Solo publicadas; no da errores de rastreo. |
| Sonda propia, 2-dic, 207 URLs | GET con el User-Agent del rastreador, 8 hilos, parseo RSS/Atom/sitemap. | IP residencial chilena, **no** la de AWS. No descomprime gzip: TeleSUR y UN News salen «no concluyente» (se rastreaban bien al 25-nov). Las URL `/scraper` y el scraper DISD se excluyeron: no son RSS. |
| Simulaciones | Filtros léxicos sobre `source_title` y `source_content` del respaldo. | Lista de términos mía, sin afinar. |

**No verifiqué:** el estado de rastreo en AWS tras el corte · el **costo por evaluación** del modelo (el respaldo no lo trae; por eso hablo de evaluaciones, no de dólares) · fuentes de África y Europa más allá de lo probado · la naturaleza de cada medio «local» (la infiero del nombre y del tema) · que los 403 de hoy no sean por la IP residencial.

## 2 · Cuadro general (145 feeds activos al corte)

| Grupo | Feeds | Qué hacer |
|---|---:|---|
| Publican y están sanos | 70 | Mantener |
| Prensa general de alto volumen y bajo rendimiento | 10 | Mantener y vigilar (C5) |
| Lote local de la Araucanía, 0 notas en 90 d | 15 | Mantener hasta el 27-dic (B4) |
| Errores que dependen de la IP | 24 | Decidir con datos de AWS (B3) |
| Muertos probados | 17 | **Apagar, tanda A** |
| Sin retorno en 90 d y ≥100 evaluaciones | 6 | **Apagar, tanda B** |
| Voces comunitarias abandonadas | 3 | Decide el director (C3) |

Entre los 62 apagados: **1 se reactiva** (Indigenous Environmental Network) y 61 siguen apagados.

## 3 · Tandas

### Tanda A · se arregla sin decisión de nadie

**A1. Apagar 17 feeds muertos** (`…-aplicar-a.sql`). Probados por dos lecturas independientes (respaldo y sonda de hoy) o por una regla del código. Representan 2 evaluaciones en 90 días y 0 notas: es higiene de la lista, no ahorro.

| Fuente | Prueba |
|---|---|
| Servindi (`rss.xml`) | Ítem más nuevo de 2.917 días; 0 publicadas |
| Servindi (`/feed`) | Duplicado, mismo feed detenido; 0 historias |
| The Daily Star | XML mal formado en las dos lecturas; 0 publicadas |
| Front Line Defenders | 0 historias en su vida; feed con ítem más nuevo de 178 días |
| CIDRAP | 0 de 10 publicadas; ítem más nuevo de 1.470 días |
| Naciones Unidas (`un.org/rss.xml`) | 0 de 10; ítem más nuevo de 1.134 días |
| First Peoples Worldwide | 0 historias; 1 ítem de 672 días |
| UNEP | 404 en el respaldo, 403 hoy; 0 de 10 |
| Americas Quarterly | 403 en las dos lecturas; 0 de 10 |
| Sernatur | 403 en las dos lecturas; 0 de 19 |
| Canal Abierto (búsqueda) | 403 en las dos; 0 historias |
| La Angostura Digital (búsqueda) | 403 en las dos; 0 historias |
| DOCIP Weekly News | Es una página web, sin scraper en el código; 403 en las dos |
| Al Jazeera – Indigenous | Es el feed de **toda** la cadena; 25 de 25 extracciones fallan desde el 17-ago; 5.027 evaluadas en su vida, 21 publicadas |
| Municipalidad de Angol · prensa | Nunca un rastreo bueno; el sitio da 520 |
| Municipalidad de Gorbea | Nunca un rastreo bueno; ítem más nuevo de 147 días |
| Universidad de La Frontera · noticias | 25 de 25 extracciones fallan: su `robots.txt` prohíbe `/noticias/` (verificado hoy) |

**A2. La pestaña de `/compare` todavía dice «— Voces Indígenas»** (título del documento, visto en el navegador). Es un residuo del cambio de nombre; no requiere decisión.

### Tanda B · decisión técnica de quien ejecuta

**B1. Apagar 6 feeds sin retorno** (`…-aplicar-b.sql`): 0 notas en 90 días y ≥100 evaluaciones, **1.855 en total**. No son voces comunitarias ni del lote local.

| Fuente | Evaluaciones 90 d | Publicadas en su vida |
|---|---:|---:|
| Minería y Desarrollo | 525 | 3 |
| CIPER Chile | 312 | 4 |
| Página 12 | 305 | 1 |
| Pew Research Center | 282 | 0 |
| Lowy Interpreter | 253 | 5 |
| Canary Media | 178 | 0 |

Los dos con más peso institucional son **Minería y Desarrollo** (el más cercano al trabajo de la Fundación) y **CIPER**. Si prefieres no apagarlos, quítalos del SQL: el resto no se afecta. Minería queda cubierto por las seis consultas de economía del descubrimiento.

**B2. Reactivar Indigenous Environmental Network.** Hoy responde, ítem más nuevo de hoy; rindió 4 de 10 (40 %) cuando estuvo encendida y sus artículos se leen bien.

**B3. Resolver los 24 «REVISAR CON DATOS DE AWS»** tras la lectura de AWS (TE TOCA 1). Son feeds con rastreo bueno anterior al 10-nov y error en el respaldo; entre ellos Inside Climate News (403, la que más rindió: 23 notas), Austerra, IPRI (520), IPBES, IPCC, BC Gov, CCIB, 10 locales de la Araucanía. Cada fila está en el CSV con su motivo.

**B4. Reevaluar el lote local el 27-dic**, con 30 días de datos bajo el prompt corregido. Se vuelve a correr `…-comprobar.sql` (las ventanas son relativas a `now()`). Los 15 feeds del grupo: municipalidades, servicios de salud, el Obispado, un hospital, la Cámara de Comercio, ministerios por búsqueda.

**B5. Prensa general: no tocar hasta conocer el costo por evaluación** (ver C5).

### Tanda C · necesita que el director decida

**C1. `/compare` («Relevancia real: indígena vs. internacional»).**
- La categoría `MAINSTREAM` (47 feeds) **no contiene prensa internacional**: son 41 feeds del tema Chile Intercultural y 6 de Abya Yala (búsquedas de medios argentinos). El valor por defecto de la columna es `INDIGENOUS`, así que se crearon con `MAINSTREAM` a propósito.
- El script `seed-mainstream-feeds.ts` sembraba BBC, Al Jazeera y otros; **ya no existen en la base** (Al Jazeera quedó como «Al Jazeera – Indigenous», categoría `INDIGENOUS`).
- A la vez, `The Hindu`, `Times of India` o `TeleSUR` cuentan como «medios indígenas».
- En vivo (2-dic): indígenas 99 fuentes, 641 notas, 6,3 · «internacionales» 47 fuentes, 14 notas, 5,8.
- *Opciones:* (a) **ocultar la sección** (un condicional en `ComparePage.tsx`; el frontend se publica a mano en Cloudflare Pages); (b) crear una categoría para lo local/institucional y volver a cargar BBC/DW/Le Monde como feeds reales. (b) es una decisión editorial más grande. **Recomiendo (a) ya.**

**C2. «Medio local» (`is_local`, +1).** Solo Canal Paipote está marcada. La decisión del 26-nov habla de **medios**, no de instituciones. Candidatos (por nombre y tema; no abrí cada sitio):

| Más claros | A confirmar tú |
|---|---|
| Radio Kurruf · Araucanía Noticias · Las Noticias de Malleco · La Voz de Pucón · Angol Noticias · Malleco Noticias · Diario El Informador (Nueva Imperial) · UFRO Medios · Desierto FM · LU20 Radio Chubut · Diario Río Negro · moeVarua Rapa Nui | Tiempo21 · Mapuche Diario · Mapuexpress · El Puelche · Fütawillimapu |

Marcar solo sirve para las historias nuevas.

**C3. Voces comunitarias abandonadas.** El feed responde, pero el ítem más nuevo es de: Comunicadoras y Realizadoras Indígenas **3.060 días**, Comunidad de Historia Mapuche **1.174**, Comunidad Autónoma Temucuicui **914**. Se mantienen Escuela de Comunicaciones Wayuu (398) y Wallmapu Futa Trawun (200).

**C4. Altas (12) y reactivación (1).** Todas con feed vivo, `robots.txt` permitido y artículos legibles (HTTP 200 y de 800 a 36.000 caracteres de texto). «Ítems» es el tamaño de la ventana del feed, no el volumen mensual.

| # | Fuente | Idioma | Tema sugerido | Feed | Evidencia |
|---:|---|---|---|---|---|
| 1 | The Guardian · pueblos indígenas | en | Derechos Indígenas | `theguardian.com/world/indigenous-peoples/rss` | 20 ítems, el más nuevo de hoy |
| 2 | The Guardian · indígenas de Australia | en | Derechos Indígenas | `theguardian.com/australia-news/indigenous-australians/rss` | 20 ítems, de hoy |
| 3 | Native News Online | en | Derechos Indígenas | `nativenewsonline.net/feed` | 10 ítems, de hoy |
| 4 | Prensa Comunitaria (Guatemala) | es | Derechos Indígenas | `prensacomunitaria.org/feed/` | 12 ítems, de hoy |
| 5 | AIDESEP (Perú) | es | Derechos Indígenas | `aidesep.org.pe/feed/` | 6 ítems, hace 1 día |
| 6 | Waatea News (Māori) | en | Derechos Indígenas | `waateanews.com/feed/` | 10 ítems, de hoy |
| 7 | IndigenousX (Australia) | en | Derechos Indígenas | `indigenousx.com.au/feed/` | 18 ítems, hace 12 días |
| 8 | First Nations Major Projects Coalition | en | **Economías Indígenas** | `fnmpc.ca/feed/` | 10 ítems, hace 8 días |
| 9 | Agencia Tierra Viva (Argentina) | es | Derechos Indígenas | `agenciatierraviva.com.ar/feed/` | 10 ítems, de hoy |
| 10 | Endémico (Chile) | es | Cambio Climático | `endemico.org/feed/` | 10 ítems, hace 1 día |
| 11 | Observatorio Ciudadano (Chile) | es | Derechos Indígenas | `observatorio.cl/feed/` | 10 ítems, hace 12 días |
| 12 | Intercontinental Cry | en | Derechos Indígenas | `intercontinentalcry.org/feed/` | 10 ítems, hace 33 días (irregular: la más débil) |
| + | Indigenous Environmental Network (reactivar) | en | Cambio Climático | ya existe | ver B2 |

Voces directas: AIDESEP, Prensa Comunitaria, IndigenousX, Waatea. Región: 2 y 6 y 7 cubren Pacífico, que hoy tiene 2 feeds y 7 notas en 90 días. Detalle a tener en cuenta: los artículos de Waatea son boletines cortos (~1.800 caracteres) y uno de The Guardian-Australia midió 916.

**Descartados con razón medida:**

| Candidata | Por qué no |
|---|---|
| APTN News | Feed vivo, pero **los artículos devuelven 403**: fallaría igual que las municipales |
| Native Business Magazine | El autodescubrimiento llevó a otro sitio (`indigitoday.com`), último ítem de 455 días |
| CCAB / CCIB | Feed vivo, último ítem de 110 días |
| Supply Nation · Ladera Sur | El feed responde con 0 ítems |
| CANDO | Autodescubrió un blog de una iglesia |
| El Ciudadano · INDH · Interferencia | Vivos y legibles, pero son generalistas: el patrón de este informe es que la prensa general rinde 0,2-2 % |
| NIT · Minority Rights · CRIC · IBA · CONAIE | Existen, pero devuelven 403/429 (no se evade la protección) |
| CIMI · APIB | En portugués: el sistema solo admite `es` y `en` (decisión de idioma, no mía) |

**C5. Filtro léxico para la prensa general.** Simulado sobre las 39.933 historias de 90 días de los 30 feeds generalistas (269 publicadas):

| Filtro | Pasan | Notas conservadas |
|---|---:|---:|
| Solo el **título** | 228 | **59 de 269 (22 %)** |
| Cuerpo o título, ≥1 término | 2.381 | 169 de 269 (63 %) |
| ≥2 términos | 963 | 131 (49 %) |
| ≥3 términos | 514 | 101 (38 %) |

Un filtro sobre el cuerpo ahorra el 94 % de las llamadas al modelo pero pierde el 37 % de las notas de esos feeds (11 % de lo que se publica en total). El título solo no sirve. **No lo recomiendo** hasta saber cuánto cuesta una evaluación; con ese número la cuenta se cierra en una línea.

## 4 · Los 24 «REVISAR CON DATOS DE AWS»

Inside Climate News, Austerra, BC Gov – Reconciliation, IPRI, CCIB, Instituto de Estudios Indígenas UFRO, LU20 Radio Chubut, Mapuche International Link, Angol Noticias, El Puelche, Diálogo Chino, IPBES, IPCC, Identidad Territorial Lafkenche, Malleco Noticias, Corparaucanía, Ministerio de Agricultura (búsqueda), Municipalidades de Curarrehue · Freire · Lautaro · Los Sauces (sitemap) · Perquenco · Villarrica, SOFO.

Dos pistas para leer el resultado de AWS: si el 415 desaparece, el problema era la IP de Azure y estos feeds vuelven a la normalidad; si el 403 de Inside Climate News, Climate Home News e IPCC persiste, la fuente bloquea al rastreador y corresponde apagarla (no se evade la protección).

## 5 · Los 61 apagados que siguen apagados

- **RSS eliminado o página web:** IWGIA ×4, NACLA, Alianza Territorial Mapuche, El Líbero, Diario Constitucional, OHCHR, UNDP, ILO, Global Witness, CBD, WWF, UNCTAD, Business & Human Rights, ProChile, Indigenous Services Canada, World Bank, IUCN, FSC, UNFCCC, Rainforest Action Network.
- **Duplicados:** Ciper, El Desconcierto, Radio Bio Bio, El Mostrador (hay scraper), Mongabay ×2.
- **Búsquedas de Google News:** 11 filas con 0 historias en su vida (el rastreador no extrae de `news.google.com`).
- **Municipalidades que se apagaron por bloquear la IP de Azure** (Lonquimay, Victoria, Cunco, Collipulli, Galvarino): hoy responden, pero rindieron ≈0; se reevalúan el 27-dic.
- **Sin dominio:** Azkintuwe (`.cl` no resuelve; `.org` tampoco responde), Wefkvletun, Werken Kurruf.
