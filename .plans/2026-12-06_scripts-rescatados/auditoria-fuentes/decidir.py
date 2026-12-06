"""Tabla de decisiones por feed. Reglas explícitas + excepciones nombradas (cada una con su motivo)."""
import csv, json

res = json.load(open('res_by_id2.json', encoding='utf-8'))
rows = list(csv.DictReader(open('feeds_audit.csv', encoding='utf-8')))
def i(r, k): return int(r[k] or 0)

SCRAPER = ('biobiochile.cl/scraper', 'eldesconcierto.cl/scraper', 'elmostrador.cl/sitemap', 'conadi.gob.cl', 'social.desa.un.org/issues/indigenous-peoples/news', 'australtemuco.cl/impresa')

# ---- TANDA A: se desactivan sin decisión de nadie (muerto probado por dos lecturas independientes o por regla del código)
A = {  # clave: (título exacto, fragmento de rss) -> motivo
 ('Servindi', 'servindi.org/rss.xml'): 'El feed responde, pero su ítem más nuevo tiene 2.917 días (~8 años); la portada no declara ningún feed. 0 notas publicadas.',
 ('Servindi', 'https://servindi.org/feed'): 'Duplicado del anterior, mismo feed detenido hace ~8 años. 0 historias en su vida.',
 ('The Daily Star', 'thedailystar.net'): 'XML mal formado (etiqueta sin cerrar) en el respaldo y hoy. 0 publicadas, último rastreo bueno 1-jun.',
 ('Front Line Defenders', 'frontlinedefenders.org'): '0 historias en su vida. El feed responde hoy pero su ítem más nuevo tiene 178 días.',
 ('CIDRAP', 'cidrap.umn.edu'): 'Salud pública, 0 de 10 publicadas, feed con ítem más nuevo de 1.470 días.',
 ('Naciones Unidas', 'un.org/rss.xml'): 'Feed general de la ONU, 0 de 10 publicadas, ítem más nuevo de 1.134 días.',
 ('First Peoples Worldwide', 'firstpeoples.org'): '0 historias en su vida; el feed tiene 1 ítem de 672 días.',
 ('UNEP', 'unep.org'): 'HTTP 404 en el respaldo y 403 hoy; 0 de 10 publicadas; sin rastreo bueno desde abril.',
 ('Americas Quarterly', 'americasquarterly.org'): '403 en el respaldo y hoy; 0 de 10 publicadas; sin rastreo bueno desde abril.',
 ('Sernatur', 'sernatur.cl'): '403 en el respaldo y hoy; 0 de 19 publicadas; sin rastreo bueno desde abril.',
 ('Canal Abierto · feed de búsqueda "mapuche"', 'canalabierto.com.ar'): '403 en el respaldo y hoy; 0 historias en su vida.',
 ('La Angostura Digital · feed de búsqueda "mapuche"', 'laangosturadigital.com.ar'): '403 en el respaldo y hoy; 0 historias en su vida.',
 ('DOCIP Weekly News', 'docip.org'): 'La fila apunta a una página web (no a un RSS), sin scraper en el código; responde 403 en el respaldo y hoy. La agenda de DOCIP se ingiere por otra vía.',
 ('Al Jazeera – Indigenous', 'aljazeera.com'): 'Es el feed de TODA la cadena (`all.xml`), no uno indígena; 25 de 25 extracciones fallan desde el 17-ago; 5.027 historias evaluadas en su vida para 21 publicadas.',
 ('Municipalidad de Angol · prensa municipal', 'noticias.angol.cl'): 'Nunca un rastreo bueno; el sitio responde 520 hoy; la memoria de octubre ya lo daba por detenido.',
 ('Municipalidad de Gorbea', 'municipalidadgorbea.cl'): 'Nunca un rastreo bueno; el ítem más nuevo del feed tiene 147 días; la memoria de octubre ya lo daba por detenido.',
 ('Universidad de La Frontera · noticias', 'ufro.cl/feed'): '25 de 25 extracciones fallan porque el `robots.txt` de ufro.cl prohíbe `/noticias/` al rastreador (verificado hoy). Respetar el robots es regla del proyecto.',
}
# ---- Voces comunitarias con feed vivo pero sin ítem nuevo hace años: decide el director
VOCES = {
 'Comunicadoras y Realizadoras Indígenas': ('DESACTIVAR (propuesta)', 'ítem más nuevo de 3.060 días (~8,4 años)'),
 'Comunidad Autónoma Temucuicui': ('DESACTIVAR (propuesta)', 'ítem más nuevo de 914 días (~2,5 años)'),
 'Comunidad de Historia Mapuche': ('DESACTIVAR (propuesta)', 'ítem más nuevo de 1.174 días (~3,2 años)'),
 'Escuela de Comunicaciones Wayuu': ('MANTENER', 'ítem más nuevo de 398 días; bajo el corte de 2 años'),
 'Wallmapu Futa Trawun': ('MANTENER', 'ítem más nuevo de 200 días'),
}
LOCAL_MEDIA_CANDIDATOS = {  # propuesta para marcar is_local (decide el director, ver informe)
 'Radio Kurruf', 'Araucanía Noticias', 'Tiempo21', 'Las Noticias de Malleco', 'La Voz de Pucón', 'Angol Noticias',
 'Malleco Noticias', 'Diario El Informador (Nueva Imperial)', 'Mapuche Diario', 'Mapuexpress', 'El Puelche',
 'Fütawillimapu', 'moeVarua Rapa Nui', 'Desierto FM', 'UFRO Medios (Radio Universidad de La Frontera)',
 'LU20 Radio Chubut (Trelew) · feed de búsqueda "mapuche"', 'Diario Río Negro · feed de búsqueda "mapuche"',
}

def es_scraper(u): return any(s in u for s in SCRAPER)
def ok_probe(p): return p['status'] == 200 and p['tipo'] in ('RSS', 'ATOM', 'SITEMAP')

out = []
for r in rows:
    p = res[r['id']]
    t = r['title']; u = r['rss']
    hoy = 'scraper propio' if es_scraper(u) else ('omitida' if p['nota'].startswith('omitida') else
          (f"OK ({p['tipo']}, {p['items']} ítems, el más nuevo hace {max(p['dias'],0) if p['dias'] is not None else '?'} d)" if ok_probe(p)
           else ('responde 200; mi lector XML no lo interpreta (sonda no concluyente)' if (p['status']==200 and p['tipo'].startswith('XML')) else (f"HTTP {p['status']}" if p['status'] else p['nota'][:30] or 'sin respuesta'))))
    decision, tanda, motivo = '', '', ''
    if r['active'] == 'f':
        if t.startswith('Indigenous Environmental Network'):
            decision, tanda, motivo = 'REACTIVAR', 'B', 'Hoy responde, ítem más nuevo de hoy; rindió 4 notas publicadas de 10 (40 %), el mejor rendimiento entre los apagados. Sus artículos se leen bien (9.528 a 36.084 caracteres).'
        else:
            decision, tanda, motivo = 'SIGUE APAGADA', '', ('RSS eliminado o página web (no feed)' if (not ok_probe(p) and not es_scraper(u)) else 'apagada por duplicada o sin rendimiento; no hay razón para volver a encenderla')
            if 'Municipalidad de' in t and ok_probe(p):
                motivo = 'Se apagó por bloquear la IP de Azure (memoria de octubre). Hoy responde, pero rindió ≈0; se reevalúa el 27-dic con los datos de AWS.'
    else:
        key = (t, next((k[1] for k in A if k[0] == t and k[1] in u), None))
        if key[1]:
            decision, tanda, motivo = 'DESACTIVAR', 'A', A[(t, key[1])]
        elif t in VOCES:
            d, m = VOCES[t]; decision, tanda, motivo = d, 'C', m
        elif es_scraper(u):
            decision, tanda, motivo = 'MANTENER', '', 'Scraper propio del código; se mide por su producción.'
            if 'UNPFII' in t:
                motivo = 'Scraper propio (DISD): el selector sigue funcionando hoy (12 filas, la más nueva del 10-nov). Es una fuente oficial de ~1 nota al mes; se solapa con «UN DESA – Indigenous».'
        elif 'news.google.com/rss/search' == u.split('?')[0].rstrip('/') and not p['final']:
            decision, tanda, motivo = 'MANTENER', '', 'El descubrimiento por búsqueda: 48 % de todo lo publicado. No es un RSS: su fila es el destino de las 31 consultas.'
        else:
            viejo = (r['ult_ok'] == 'NUNCA') or (r['ult_ok'] < '2026-11-10')
            falla = (not ok_probe(p)) or bool(r['err'])
            if viejo and falla and (i(r, 'p30') == 0):
                decision, tanda = 'REVISAR CON DATOS DE AWS', 'B'
                motivo = f"Último rastreo bueno: {r['ult_ok']}. Error en el respaldo: {r['err'].splitlines()[0][:40] or '—'}. Hoy: {hoy}. El error depende de la IP de salida; se decide con la lectura de AWS."
            elif r['created'] if False else (r['creado'] >= '2026-10-04' and r['creado'] <= '2026-10-13' and i(r, 'p90') == 0):
                decision, tanda, motivo = 'MANTENER HASTA EL 27-DIC', '', '0 publicadas en 90 d, pero el lote se midió bajo el castigo por «fuente local» (quitado el 26-nov). Se reevalúa con 30 días de datos nuevos.'
            elif i(r, 'p90') == 0 and i(r, 'v90') >= 100:
                decision, tanda = 'DESACTIVAR', 'B'
                motivo = f"0 notas publicadas en 90 días y {r['v90']} evaluaciones del modelo (umbral: 100 o más); {r['pub']} publicadas en toda su vida. No es voz comunitaria ni del lote local (criterio de agosto: podar organismos y medios generales antes que voces comunitarias)."
            elif i(r, 'v90') >= 500 and i(r, 'p90') / max(1, i(r, 'v90')) < 0.015:
                decision, tanda = 'MANTENER Y VIGILAR', 'C'
                motivo = f"{r['v90']} evaluaciones del modelo en 90 d para {r['p90']} notas ({100*i(r,'p90')/max(1,i(r,'v90')):.1f} %). Las notas que publica son reales; el costo es decisión de producto."
            else:
                decision, tanda, motivo = 'MANTENER', '', 'Publica o está dentro de lo esperado.'
        if t in LOCAL_MEDIA_CANDIDATOS and decision.startswith(('MANTENER', 'REVISAR')):
            motivo += ' · Candidata a «medio local» (is_local).'
    out.append(dict(
        id=r['id'], fuente=t, activa_en_respaldo=('sí' if r['active'] == 't' else 'no'), tema=r['issue'], categoria=r['cat'], creada=r['creado'],
        publicadas_total=r['pub'], publicadas_90d=r['p90'], evaluadas_90d=r['v90'], ultimo_rastreo_bueno=r['ult_ok'],
        error_en_respaldo=r['err'].splitlines()[0][:50] if r['err'] else '', hoy_desde_este_equipo=hoy,
        decision=decision, tanda=tanda, motivo=motivo, rss=r['rss']))

fields = list(out[0].keys())
with open('decisiones.csv', 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=fields); w.writeheader(); w.writerows(out)

import collections
c = collections.Counter((o['activa_en_respaldo'], o['decision']) for o in out)
for k, v in sorted(c.items()): print(k, v)
print("\nTanda A ids:", sum(1 for o in out if o['tanda'] == 'A' and o['decision'] == 'DESACTIVAR'))
