"""Sonda de CANDIDATOS: prueba URLs supuestas, si fallan autodescubre desde la portada,
revisa robots.txt para el token del rastreador y mide frescura y volumen.
Solo lectura. Uso: python3 -I probe2.py salida.json"""
import json, os, re, sys, ssl, subprocess, urllib.request, urllib.error, urllib.robotparser, urllib.parse
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from probe import analyze, parse_date, local, UA, NOW, MAXB  # noqa: E402

TOKEN = "VocesIndigenasCrawler"


def fetch(url, accept="*/*"):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    try:
        with urllib.request.urlopen(req, timeout=20, context=ssl.create_default_context()) as r:
            return r.status, r.read(MAXB), r.geturl()
    except urllib.error.HTTPError as e:
        return e.code, b"", url
    except Exception as e:
        why = str(getattr(e, "reason", e))
        if "SSL" in why.upper() or "TLS" in why.upper():
            try:
                p = subprocess.run(["curl", "-sS", "-L", "-m", "20", "-A", UA, "-o", "-", "-w", "\n%{http_code}", url], capture_output=True, timeout=30)
                code = p.stdout.rsplit(b"\n", 1)[-1].decode("ascii", "ignore").strip()
                return (int(code) if code.isdigit() else None), p.stdout.rsplit(b"\n", 1)[0], url
            except Exception:
                pass
        return None, b"", url


def fechas(body):
    body = body.lstrip(b"\xef\xbb\xbf \r\n\t")
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        try:
            root = ET.fromstring(re.sub(rb"&(?!(amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-fA-F]+);)", b"&amp;", body))
        except ET.ParseError:
            return []
    out = []
    for el in root.iter():
        if local(el.tag).lower() in ("pubdate", "date", "published", "updated"):
            d = parse_date(el.text)
            if d:
                out.append(d)
    return out


def autodiscover(home):
    st, body, final = fetch(home)
    if st != 200:
        return []
    html = body[:400000].decode("utf-8", "ignore")
    urls = []
    for m in re.finditer(r"<link\b[^>]*>", html, re.I):
        tag = m.group(0)
        if re.search(r"type=[\"']application/(rss|atom)\+xml", tag, re.I):
            h = re.search(r"href=[\"']([^\"']+)", tag, re.I)
            if h:
                urls.append(urllib.parse.urljoin(final, h.group(1).replace("&amp;", "&")))
    return urls


def robots(home):
    try:
        p = urllib.parse.urlparse(home)
        st, body, _ = fetch(f"{p.scheme}://{p.netloc}/robots.txt")
        if st != 200 or b"<html" in body[:300].lower():
            return "sin robots (permitido)"
        rp = urllib.robotparser.RobotFileParser()
        rp.parse(body.decode("utf-8", "ignore").splitlines())
        return "permitido" if rp.can_fetch(TOKEN, home) else "BLOQUEA al rastreador"
    except Exception as e:
        return "robots ilegible: " + str(e)[:40]


def try_feed(url):
    st, body, final = fetch(url, "application/rss+xml, application/xml, text/xml, */*")
    if st != 200:
        return None, st
    tipo, n, ult, nota = analyze(body[:MAXB])
    if tipo not in ("RSS", "ATOM"):
        return None, f"{st}/{tipo}"
    ds = fechas(body)
    return {"url": url, "final": final if final != url else "", "tipo": tipo, "items": n,
            "ultimo": ult.date().isoformat() if ult else "", "dias": (NOW - ult).days if ult else None,
            "n30": sum(1 for d in ds if (NOW - d).days <= 30), "n90": sum(1 for d in ds if (NOW - d).days <= 90)}, st


def cand(c):
    name, hueco, lang, home, guesses = c
    out = {"name": name, "hueco": hueco, "lang": lang, "home": home, "feed": None, "fallos": []}
    for g in guesses:
        r, st = try_feed(g)
        if r:
            out["feed"] = r
            break
        out["fallos"].append(f"{g} -> {st}")
    if not out["feed"]:
        for g in autodiscover(home)[:4]:
            r, st = try_feed(g)
            if r:
                r["descubierto"] = True
                out["feed"] = r
                break
            out["fallos"].append(f"{g} -> {st}")
    out["robots"] = robots(home)
    return out


C = [
 # ---- Economías indígenas / empresa y desarrollo (el corazón de la Fundación)
 ("Native Business Magazine", "economia", "en", "https://nativebusinessmag.com/", ["https://nativebusinessmag.com/feed/"]),
 ("CCAB (Canadian Council for Indigenous Business)", "economia", "en", "https://www.ccab.com/", ["https://www.ccab.com/feed/"]),
 ("Supply Nation (Australia)", "economia", "en", "https://supplynation.org.au/", ["https://supplynation.org.au/feed/"]),
 ("NCAIED (EE. UU.)", "economia", "en", "https://www.ncaied.org/", ["https://www.ncaied.org/feed/"]),
 ("Indigenous Works (Canadá)", "economia", "en", "https://indigenousworks.ca/", ["https://indigenousworks.ca/feed"]),
 ("First Nations Major Projects Coalition", "economia", "en", "https://fnmpc.ca/", ["https://fnmpc.ca/feed/"]),
 ("Indigenous Business Australia", "economia", "en", "https://iba.gov.au/", ["https://iba.gov.au/feed/"]),
 ("Te Puni Kōkiri (Nueva Zelanda)", "economia", "en", "https://www.tpk.govt.nz/", []),
 ("CANDO (EE. UU.)", "economia", "en", "https://www.cando.org/", ["https://www.cando.org/feed/"]),
 ("Native News Online", "economia/actualidad", "en", "https://nativenewsonline.net/", ["https://nativenewsonline.net/feed"]),
 ("Indianz.Com", "actualidad", "en", "https://indianz.com/", []),
 # ---- Prensa indígena de Norteamérica y Oceanía
 ("APTN News", "norteamerica", "en", "https://www.aptnnews.ca/", ["https://www.aptnnews.ca/feed/"]),
 ("CBC Indigenous", "norteamerica", "en", "https://www.cbc.ca/news/indigenous", ["https://www.cbc.ca/webfeed/rss/rss-canada-aboriginal", "https://www.cbc.ca/cmlink/rss-canada-aboriginal"]),
 ("High Country News · Indigenous Affairs", "norteamerica", "en", "https://www.hcn.org/topics/indigenous-affairs/", []),
 ("Windspeaker", "norteamerica", "en", "https://windspeaker.com/", ["https://windspeaker.com/feed"]),
 ("Nunatsiaq News (Ártico)", "norteamerica", "en", "https://nunatsiaq.com/", ["https://nunatsiaq.com/feed/"]),
 ("National Indigenous Times (Australia)", "oceania", "en", "https://nit.com.au/", ["https://nit.com.au/feed"]),
 ("IndigenousX (Australia)", "oceania", "en", "https://indigenousx.com.au/", ["https://indigenousx.com.au/feed/"]),
 ("NITV · SBS (Australia)", "oceania", "en", "https://www.sbs.com.au/nitv/", []),
 ("Te Ao Māori News", "oceania", "en", "https://www.teaomaori.news/", ["https://www.teaomaori.news/rss", "https://www.teaomaori.news/feed"]),
 ("Waatea News (Māori)", "oceania", "en", "https://waateanews.com/", ["https://waateanews.com/feed/"]),
 # ---- Derechos, territorio, defensores: ONG con feed vivo
 ("Intercontinental Cry", "derechos", "en", "https://intercontinentalcry.org/", ["https://intercontinentalcry.org/feed/"]),
 ("Rights and Resources Initiative", "territorio", "en", "https://rightsandresources.org/", ["https://rightsandresources.org/feed/"]),
 ("Forest Peoples Programme", "territorio", "en", "https://www.forestpeoples.org/", []),
 ("Amazon Frontlines", "amazonia", "en", "https://www.amazonfrontlines.org/", ["https://www.amazonfrontlines.org/feed/"]),
 ("Minority Rights Group", "derechos", "en", "https://minorityrights.org/", ["https://minorityrights.org/feed/"]),
 ("Indigenous Climate Action (Canadá)", "clima", "en", "https://www.indigenousclimateaction.com/", ["https://www.indigenousclimateaction.com/feed"]),
 ("NDN Collective", "clima/derechos", "en", "https://ndncollective.org/", ["https://ndncollective.org/feed/"]),
 ("Honor the Earth", "clima", "en", "https://honorearth.org/", ["https://honorearth.org/feed/"]),
 ("Indigenous Environmental Network (inactiva hoy)", "clima", "en", "https://www.ienearth.org/", ["https://www.ienearth.org/feed/"]),
 # ---- Mujeres indígenas
 ("Native Women's Association of Canada", "mujeres", "en", "https://nwac.ca/", ["https://nwac.ca/feed/"]),
 ("National Indigenous Women's Resource Center", "mujeres", "en", "https://www.niwrc.org/", ["https://www.niwrc.org/feed/"]),
 ("CHIRAPAQ (Perú)", "mujeres", "es", "https://chirapaq.org.pe/", ["https://chirapaq.org.pe/feed/", "https://chirapaq.org.pe/es/feed/"]),
 # ---- Voces indígenas directas de América Latina
 ("COICA (cuenca amazónica)", "voces/amazonia", "es", "https://coica.org.ec/", ["https://coica.org.ec/feed/"]),
 ("AIDESEP (Perú)", "voces/amazonia", "es", "https://aidesep.org.pe/", ["https://aidesep.org.pe/feed/"]),
 ("CONAIE (Ecuador)", "voces", "es", "https://conaie.org/", ["https://conaie.org/feed/"]),
 ("ONIC (Colombia)", "voces", "es", "https://www.onic.org.co/", ["https://www.onic.org.co/feed/"]),
 ("CRIC (Cauca, Colombia)", "voces", "es", "https://www.cric-colombia.org/", ["https://www.cric-colombia.org/portal/feed/"]),
 ("Prensa Comunitaria (Guatemala)", "voces", "es", "https://prensacomunitaria.org/", ["https://prensacomunitaria.org/feed/"]),
 ("Desinformémonos (México)", "voces", "es", "https://desinformemonos.org/", ["https://desinformemonos.org/feed/"]),
 ("Agencia Tierra Viva (Argentina)", "territorio", "es", "https://agenciatierraviva.com.ar/", ["https://agenciatierraviva.com.ar/feed/"]),
 ("Servindi (Perú) · rss.xml activa", "amazonia", "es", "https://www.servindi.org/", ["https://www.servindi.org/rss.xml"]),
 ("Servindi (Perú) · feed", "amazonia", "es", "https://www.servindi.org/", ["https://www.servindi.org/feed"]),
 # ---- Chile y Wallmapu
 ("Azkintuwe", "chile", "es", "https://azkintuwe.org/", ["https://azkintuwe.org/feed/"]),
 ("Interferencia", "chile", "es", "https://interferencia.cl/", ["https://interferencia.cl/feed"]),
 ("El Ciudadano", "chile", "es", "https://www.elciudadano.com/", ["https://www.elciudadano.com/feed/"]),
 ("INDH (Chile)", "chile/derechos", "es", "https://www.indh.cl/", ["https://www.indh.cl/feed/"]),
 ("Endémico", "chile/territorio", "es", "https://www.endemico.org/", ["https://www.endemico.org/feed/"]),
 ("Ladera Sur", "chile/territorio", "es", "https://laderasur.com/", ["https://laderasur.com/feed/"]),
 ("Observatorio Ciudadano (Chile)", "chile/derechos", "es", "https://observatorio.cl/", ["https://observatorio.cl/feed/"]),
 ("Radio Kurruf · reemplazo posible", "chile", "es", "https://radiokurruf.cl/", ["https://radiokurruf.cl/feed/"]),
 ("Senado de Chile · noticias", "chile/ley", "es", "https://www.senado.cl/", []),
 # ---- Asia, Pacífico, África
 ("AIPP (Asia)", "asia", "en", "https://aippnet.org/", ["https://aippnet.org/feed/"]),
 ("Tebtebba (Filipinas)", "asia", "en", "https://www.tebtebba.org/", ["https://www.tebtebba.org/feed"]),
 ("Mongabay · Indigenous Peoples (lista)", "ya-existe", "en", "https://news.mongabay.com/list/indigenous-peoples/", ["https://news.mongabay.com/list/indigenous-peoples/feed/", "https://news.mongabay.com/topic/indigenous-peoples/feed/"]),
]

if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=6) as ex:
        res = list(ex.map(cand, C))
    json.dump(res, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = sum(1 for r in res if r["feed"])
    print(f"{len(res)} candidatos, {ok} con feed vivo")
