import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from probe2 import try_feed, autodiscover
from concurrent.futures import ThreadPoolExecutor
T = {
 "Radio U. de Chile": ["https://radio.uchile.cl/tag/mapuche/feed/","https://radio.uchile.cl/tag/pueblo-mapuche/feed/","https://radio.uchile.cl/tag/pueblos-originarios/feed/","https://radio.uchile.cl/tag/indigenas/feed/","https://radio.uchile.cl/tag/wallmapu/feed/"],
 "La Tercera": ["https://www.latercera.com/etiqueta/mapuche/feed/","https://www.latercera.com/etiqueta/pueblos-originarios/feed/","https://www.latercera.com/arc/outboundfeeds/rss/tag/mapuche/?outputType=xml","https://www.latercera.com/etiqueta/conflicto-mapuche/feed/"],
 "Página 12": ["https://www.pagina12.com.ar/arc/outboundfeeds/rss/tag/mapuche?outputType=xml","https://www.pagina12.com.ar/arc/outboundfeeds/rss/tags/mapuches?outputType=xml","https://www.pagina12.com.ar/arc/outboundfeeds/rss/tags/pueblos-originarios?outputType=xml"],
 "TeleSUR": ["https://www.telesurtv.net/tag/pueblos-indigenas/feed/","https://www.telesurtv.net/tag/indigenas/feed/","https://www.telesurtv.net/tag/mapuche/feed/"],
 "Rappler": ["https://www.rappler.com/tag/indigenous-peoples/feed/","https://www.rappler.com/tag/indigenous-peoples/feed","https://www.rappler.com/tags/indigenous-peoples/feed/"],
 "Kathmandu Post": ["https://kathmandupost.com/rss","https://kathmandupost.com/national/rss","https://kathmandupost.com/tag/indigenous/rss"],
 "The Hindu": ["https://www.thehindu.com/topic/adivasi/feeder/default.rss","https://www.thehindu.com/topic/tribals/feeder/default.rss","https://www.thehindu.com/topic/scheduled-tribes/feeder/default.rss","https://www.thehindu.com/topic/forest-rights-act/feeder/default.rss"],
 "Times of India": ["https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms"],
 "Guardian": ["https://www.theguardian.com/world/indigenous-peoples/rss","https://www.theguardian.com/environment/indigenous-peoples/rss","https://www.theguardian.com/australia-news/indigenous-australians/rss","https://www.theguardian.com/world/indigenous-peoples-of-the-americas/rss"],
 "Radio Bio Bio": ["https://www.biobiochile.cl/noticias/tag/mapuche/feed/","https://www.biobiochile.cl/noticias/tag/pueblos-originarios/feed/","https://www.biobiochile.cl/lista/tag/mapuche.xml","https://www.biobiochile.cl/noticias/nacional/region-de-la-araucania/feed/"],
 "El Mostrador": ["https://www.elmostrador.cl/tag/mapuche/feed/","https://www.elmostrador.cl/tag/pueblos-originarios/feed/","https://www.elmostrador.cl/tag/pueblo-mapuche/feed/"],
 "Premium Times": ["https://www.premiumtimesng.com/tag/indigenous/feed"],
 "africanews": ["https://www.africanews.com/feed/rss"],
 "Mongabay (topic indígenas)": ["https://news.mongabay.com/topic/indigenous-peoples/feed/"],
}
def run(kv):
    k, urls = kv
    ok = []
    for u in urls:
        r, st = try_feed(u)
        if r: ok.append((u, r["items"], r["dias"], r["n30"]))
    return k, ok, len(urls)
with ThreadPoolExecutor(6) as ex:
    for k, ok, n in ex.map(run, T.items()):
        print(f"{k:28} {len(ok)}/{n} con feed", *(f"\n     {u} items={i} dias={d} n30={n30}" for u,i,d,n30 in ok))
