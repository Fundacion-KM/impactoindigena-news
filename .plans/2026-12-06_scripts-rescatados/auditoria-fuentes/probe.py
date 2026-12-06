"""Sonda de feeds: GET con el UA del rastreador, parsea RSS/Atom/sitemap, reporta estado.
Uso: python3 -I probe.py entrada.csv salida.json   (entrada: columnas id,title,rss)
Solo lectura, 8 hilos, timeout 20 s, tope 5 MB por respuesta."""
import csv, json, sys, ssl, re, time
import urllib.request, urllib.error
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone

UA = "Mozilla/5.0 (compatible; VocesIndigenasCrawler/1.0; +https://impactoindigena.news)"
MAXB = 5 * 1024 * 1024
NOW = datetime(2026, 12, 2, tzinfo=timezone.utc)


def parse_date(s):
    if not s:
        return None
    s = s.strip()
    try:
        d = parsedate_to_datetime(s)
    except Exception:
        d = None
    if d is None:
        try:
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d


def local(tag):
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def analyze(body):
    """Devuelve (tipo, n_items, fecha_mas_reciente|None, nota)."""
    head = body[:600].lstrip().lower()
    if head.startswith(b"<!doctype html") or head.startswith(b"<html") or b"<html" in head[:300]:
        return ("HTML", 0, None, "responde HTML, no feed")
    body = body.lstrip(b"\xef\xbb\xbf \r\n\t")
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        try:
            fixed = re.sub(rb"&(?!(amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-fA-F]+);)", b"&amp;", body)
            root = ET.fromstring(fixed)
        except ET.ParseError as e:
            return ("XML-INVALIDO", 0, None, str(e)[:80])
    t = local(root.tag).lower()
    dates, n = [], 0
    if t in ("rss", "rdf"):
        for el in root.iter():
            ln = local(el.tag).lower()
            if ln == "item":
                n += 1
                for c in el:
                    if local(c.tag).lower() in ("pubdate", "date", "published", "updated"):
                        d = parse_date(c.text)
                        if d:
                            dates.append(d)
                        break
        return ("RSS", n, max(dates) if dates else None, "")
    if t == "feed":
        for el in root:
            if local(el.tag).lower() == "entry":
                n += 1
                for c in el:
                    if local(c.tag).lower() in ("updated", "published"):
                        d = parse_date(c.text)
                        if d:
                            dates.append(d)
                        break
        return ("ATOM", n, max(dates) if dates else None, "")
    if t in ("urlset", "sitemapindex"):
        for el in root.iter():
            ln = local(el.tag).lower()
            if ln in ("url", "sitemap"):
                n += 1
            if ln == "lastmod":
                d = parse_date(el.text)
                if d:
                    dates.append(d)
        return ("SITEMAP", n, max(dates) if dates else None, "")
    return ("OTRO:" + t, 0, None, "")


def probe(row):
    url = row["rss"].split("#")[0].strip()
    out = {"id": row.get("id", ""), "title": row["title"], "rss": row["rss"], "status": None,
           "final": "", "tipo": "", "items": 0, "ultimo": "", "dias": None, "nota": "", "ms": 0}
    if not url or url.rstrip("/") == "https://news.google.com/rss/search":
        out["nota"] = "omitida (entrada de buscador sin consulta)"
        return out
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml, */*;q=0.8"})
    t0 = time.time()
    try:
        ctx = ssl.create_default_context()
        with urllib.request.urlopen(req, timeout=20, context=ctx) as r:
            out["status"] = r.status
            out["final"] = r.geturl() if r.geturl() != url else ""
            body = r.read(MAXB + 1)
            if len(body) > MAXB:
                out["nota"] = "supera 5 MB"
            tipo, n, ult, nota = analyze(body[:MAXB])
            out.update(tipo=tipo, items=n, nota=(out["nota"] + " " + nota).strip())
            if ult:
                out["ultimo"] = ult.date().isoformat()
                out["dias"] = (NOW - ult).days
    except urllib.error.HTTPError as e:
        out["status"] = e.code
        out["nota"] = f"HTTP {e.code}"
    except (ssl.SSLError, urllib.error.URLError) as e:
        why = str(getattr(e, "reason", e))[:70]
        if "SSL" in why.upper() or "TLS" in why.upper():
            import subprocess
            try:
                p = subprocess.run(["curl", "-sS", "-L", "-m", "20", "-A", UA, "-o", "-", "-w", "\n%{http_code}", url], capture_output=True, timeout=30)
                raw = p.stdout
                code = raw.rsplit(b"\n", 1)[-1].decode("ascii", "ignore").strip()
                body = raw.rsplit(b"\n", 1)[0]
                out["status"] = int(code) if code.isdigit() else None
                out["nota"] = "via curl (TLS de Python fallo)"
                if out["status"] == 200:
                    tipo, n, ult, nota = analyze(body[:MAXB])
                    out.update(tipo=tipo, items=n)
                    out["nota"] += (" " + nota).rstrip()
                    if ult:
                        out["ultimo"] = ult.date().isoformat(); out["dias"] = (NOW - ult).days
                else:
                    out["nota"] += " " + (p.stderr.decode("utf-8", "ignore")[:80] or "HTTP %s" % code)
            except Exception as e2:
                out["nota"] = "SSL/curl: " + str(e2)[:60]
        else:
            out["nota"] = "RED: " + why
    except Exception as e:
        out["nota"] = f"{type(e).__name__}: {str(e)[:70]}"
    out["ms"] = int((time.time() - t0) * 1000)
    return out


if __name__ == "__main__":
    rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8")))
    with ThreadPoolExecutor(max_workers=8) as ex:
        res = list(ex.map(probe, rows))
    json.dump(res, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(res)} sondeadas")
