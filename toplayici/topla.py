import json, re, datetime as dt, pathlib, requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

KOK = pathlib.Path(__file__).resolve().parent.parent
SAYFALAR = {  # adresler değişirse burayı düzenle
    "BİM": "https://www.bim.com.tr/Categories/100/aktuel-urunler.aspx",
    "A101": "https://www.a101.com.tr/afisler",
    "ŞOK": "https://www.sokmarket.com.tr/",
}
AYLAR = "ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık".split()
TARIH = re.compile(r"(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s+(%s)(?:\s+(20\d\d))?" % "|".join(AYLAR))

def tarihler(metin, bugun):
    m = TARIH.search(metin.replace("İ", "i").replace("I", "ı").lower())
    if not m: return None
    g1, g2, ay, yil = m.groups()
    ay = AYLAR.index(ay) + 1
    # yıl yazmıyorsa bugüne en yakın yılı seç
    yillar = [int(yil)] if yil else [bugun.year - 1, bugun.year, bugun.year + 1]
    try:
        bas = min((dt.date(y, ay, int(g1)) for y in yillar), key=lambda d: abs(d - bugun))
        bit = bas.replace(day=int(g2)) if g2 else bas + dt.timedelta(days=6)
    except ValueError:
        return None
    return bas, bit, not g2

def topla():
    bugun, sonuc = dt.date.today(), {}
    for market, url in SAYFALAR.items():
        adet = 0
        try:
            r = requests.get(url, timeout=30, headers={"User-Agent": "Mozilla/5.0"})
            r.raise_for_status()
            for a in BeautifulSoup(r.content, "html.parser").find_all("a", href=True):
                img = a.find("img")
                metin = " ".join([a.get_text(" ", strip=True), a.get("title", ""), img.get("alt", "") if img else ""]).strip()
                t = tarihler(metin, bugun)
                if t and t[1] >= bugun:
                    k = {"market": market, "baslik": metin[:80], "baslangic": str(t[0]), "bitis": str(t[1]),
                         "tahmini": t[2], "url": urljoin(url, a["href"])}
                    sonuc[f"{market}-{k['baslangic']}-{k['url']}"] = k
                    adet += 1
        except requests.RequestException as e:
            print(market, "HATA:", e)
        print(market, adet, "kampanya")
    elle = KOK / "elle.json"
    for k in json.loads(elle.read_text("utf-8")) if elle.exists() else []:
        if k["bitis"] >= str(bugun): sonuc[f"{k['market']}-{k['baslangic']}-{k['baslik']}"] = k
    liste = sorted(({"id": i, **k} for i, k in sonuc.items()), key=lambda k: k["baslangic"])
    if liste:  # hiçbir şey bulunamazsa eski listeyi silme
        (KOK / "indirimler.json").write_text(json.dumps(liste, ensure_ascii=False, indent=1), "utf-8")
    else:
        raise SystemExit("Hiç kampanya bulunamadı")

if __name__ == "__main__":
    topla()
