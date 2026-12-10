# Busca fotos libres en Wikimedia Commons. Uso: python fotos-commons.py consultas.json carpeta
# consultas.json = {"clave": "búsqueda"}; guarda hasta 3 candidatas por clave y un creditos.json
import json, os, re, sys, time, urllib.parse, urllib.request
UA = {"User-Agent": "video-bot/1.0 (educational reels)"}
def get(u):
    for i in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except Exception as e:
            err = e; time.sleep(5 * (i + 1))
    raise err
q = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; os.makedirs(out, exist_ok=True); cred = {}
for k, consulta in q.items():
    p = dict(action="query", format="json", generator="search", gsrsearch=consulta + " filetype:bitmap", gsrnamespace=6, gsrlimit=12, prop="imageinfo", iiprop="url|extmetadata|size|mime", iiurlwidth=1280)
    d = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p)))
    pags = sorted(d.get("query", {}).get("pages", {}).values(), key=lambda x: x["index"])
    n = 0
    for pg in pags:
        i = pg["imageinfo"][0]; m = i.get("extmetadata", {})
        lic = m.get("LicenseShortName", {}).get("value", "")
        if i["mime"] != "image/jpeg" or i["width"] < 900 or not re.match(r"(CC0|CC BY|Public domain|PD)", lic) or "NC" in lic or "ND" in lic: continue
        n += 1; nombre = f"{k}-{n}.jpg"
        try: open(os.path.join(out, nombre), "wb").write(get(i["thumburl"]))
        except Exception as e: print("fallo", nombre, e); n -= 1; continue
        autor = re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip()[:60]
        cred[nombre] = {"titulo": pg["title"], "autor": autor, "licencia": lic}
        time.sleep(1)
        if n == 3: break
    print(k, n)
json.dump(cred, open(os.path.join(out, "creditos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
