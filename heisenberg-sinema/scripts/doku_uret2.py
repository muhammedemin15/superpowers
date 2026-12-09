"""Bölüm 1–12 setleri için prosedürel dokular (PIL + numpy; sabit tohumlu). Yazılar bilinçli olarak OKUNAKSIZDIR
(belge/gazete/tahta temsili; gerçek metin, isim ya da sembol içermez).
Çıktı ara/dokular/:
  mektup.png        el yazısı mektup sayfası          nota.png        nota kâğıdı (dizek + nota başları)
  tahta.png         tebeşirli kara tahta (karalama)   gazete.png      okunaksız gazete sayfası
  cip.png / cip_isik.png  silikon çip yolları + ışıyan yol maskesi
  para_dalga.png / para_nokta.png  madeni paranın iki yüzü (yükseklik)   madalya.png  jenerik madalya kabartması (yükseklik)
  ayakizi.png       ıslak yaprakta ayak izi (alfa)    kar_iz.png      kayak izi kesiti (yükseklik)
Kullanım: python3 scripts/doku_uret2.py
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from doku_uret import el_yazisi, CIKTI  # noqa


def kagit(W, H, renk=(0.92, 0.88, 0.78), tohum=1):
    g = np.random.default_rng(tohum); yy, xx = np.mgrid[0:H, 0:W]
    lek = np.sin(xx * .011 + yy * .006) * .015 + g.normal(0, .012, (H, W))
    kenar = np.clip(np.minimum.reduce([xx, W - xx, yy, H - yy]) / 70.0, 0, 1) ** .4
    k = np.ones((H, W, 3), np.float32) * np.array(renk) * (1 + lek[..., None]) * (0.86 + 0.14 * kenar[..., None])
    return Image.fromarray(np.clip(k * 255, 0, 255).astype(np.uint8))


def mektup():
    W, H = 900, 1270; r = random.Random(41); img = kagit(W, H, (0.93, 0.89, 0.8), 4); d = ImageDraw.Draw(img)
    mur = (30, 34, 62)
    el_yazisi(d, 560, 110, 230, r, mur)                       # tarih satırı (okunaksız)
    el_yazisi(d, 90, 200, 260, r, mur)                        # hitap
    y = 270
    while y < H - 220:
        el_yazisi(d, 90 + (50 if r.random() < .15 else 0), y, r.uniform(560, 720), r, mur); y += 44
        if r.random() < .12: y += 30
    el_yazisi(d, 520, H - 150, 220, r, mur, 3)                # imza
    img.filter(ImageFilter.GaussianBlur(.5)).save(os.path.join(CIKTI, 'mektup.png'))


def nota():
    W, H = 1024, 1400; r = random.Random(1901); img = kagit(W, H, (0.92, 0.88, 0.76), 9); d = ImageDraw.Draw(img)
    mur = (28, 26, 30)
    for s in range(10):
        y0 = 120 + s * 122
        for k in range(5): d.line((70, y0 + k * 11, W - 70, y0 + k * 11), fill=(70, 66, 60), width=2)
        d.line((70, y0, 70, y0 + 44), fill=mur, width=3); d.line((W - 70, y0, W - 70, y0 + 44), fill=mur, width=3)
        x = 130
        while x < W - 100:
            if r.random() < .12: d.line((x, y0, x, y0 + 44), fill=mur, width=2); x += 24; continue
            yy = y0 + r.randint(-3, 9) * 5.5
            d.ellipse((x - 7, yy - 5, x + 7, yy + 5), fill=mur)
            yon = -1 if yy > y0 + 22 else 1
            d.line((x + 6 * (-yon if yon < 0 else 1) * 0 + (6 if yon < 0 else -6), yy, x + (6 if yon < 0 else -6), yy + yon * -34 if yon < 0 else yy + 34), fill=mur, width=2)
            x += r.choice([22, 30, 38, 46])
    img.filter(ImageFilter.GaussianBlur(.6)).save(os.path.join(CIKTI, 'nota.png'))


def tahta():
    W, H = 2048, 820; r = random.Random(1924); g = np.random.default_rng(5)
    yy, xx = np.mgrid[0:H, 0:W]
    taban = 0.085 + 0.02 * np.sin(xx * .004 + yy * .002) + g.normal(0, .008, (H, W))
    silinti = np.clip(0.03 * (np.sin(xx * .013) * np.sin(yy * .021 + xx * .003)) + 0.02, 0, 1)
    a = np.stack([taban * .9 + silinti, taban + silinti, taban * .95 + silinti], -1)
    img = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)
    teb = (214, 214, 204)
    y = 90
    while y < H - 80:
        x = 80 + r.uniform(0, 60)
        while x < W - 300:
            tur = r.random()
            if tur < .55:
                genis = r.uniform(120, 360); el_yazisi(d, x, y, genis, r, teb, 4); x += genis + 40
            elif tur < .75:   # kesir çizgisi + üst/alt karalama
                genis = r.uniform(90, 180); d.line((x, y - 4, x + genis, y - 4), fill=teb, width=4)
                el_yazisi(d, x + 10, y - 26, genis - 20, r, teb, 3); el_yazisi(d, x + 10, y + 34, genis - 20, r, teb, 3); x += genis + 50
            elif tur < .88:   # matris parantezi
                d.arc((x, y - 60, x + 40, y + 60), 100, 260, fill=teb, width=4); el_yazisi(d, x + 40, y - 20, 140, r, teb, 3)
                el_yazisi(d, x + 40, y + 24, 140, r, teb, 3); d.arc((x + 170, y - 60, x + 210, y + 60), -80, 80, fill=teb, width=4); x += 260
            else:             # eşittir
                d.line((x, y - 10, x + 36, y - 10), fill=teb, width=4); d.line((x, y + 4, x + 36, y + 4), fill=teb, width=4); x += 70
        y += r.choice([110, 130, 150])
    img = img.filter(ImageFilter.GaussianBlur(1.1))
    img.save(os.path.join(CIKTI, 'tahta.png'))


def gazete():
    W, H = 1024, 1400; r = random.Random(1933); img = kagit(W, H, (0.86, 0.83, 0.74), 12); d = ImageDraw.Draw(img)
    mur = (34, 32, 30)
    d.rectangle((60, 60, W - 60, 190), fill=None, outline=mur, width=3)
    for i in range(9):   # manşet: kalın, okunaksız bloklar
        x = 90 + i * 96; d.rectangle((x, 90, x + r.randint(50, 85), 160), fill=mur)
    d.line((60, 205, W - 60, 205), fill=mur, width=2); d.line((60, 212, W - 60, 212), fill=mur, width=1)
    for i in range(6): x = 70 + i * 150; d.rectangle((x, 232, x + r.randint(80, 135), 268), fill=mur)
    sut = 5; sg = (W - 120) / sut
    for c in range(sut):
        x0 = 60 + c * sg + 8; y = 300
        if c in (1, 2):
            d.rectangle((x0, y, x0 + sg * 2 - 24 if c == 1 else x0, y + 260 if c == 1 else y), fill=(110, 104, 96))
            y += 280 if c == 1 else 280
        while y < H - 70:
            if r.random() < .06: d.rectangle((x0, y, x0 + sg - 26, y + 16), fill=mur); y += 30; continue
            w = sg - 20 if r.random() > .15 else r.uniform(40, sg - 30)
            for k in range(int(w / 9)):
                if r.random() < .18: continue
                d.line((x0 + k * 9, y, x0 + k * 9 + 7, y), fill=(60, 58, 54), width=5)
            y += 12
        if c < sut - 1: d.line((60 + (c + 1) * sg, 300, 60 + (c + 1) * sg, H - 70), fill=(90, 86, 80), width=1)
    img.filter(ImageFilter.GaussianBlur(.7)).save(os.path.join(CIKTI, 'gazete.png'))


def cip():
    N = 2048; r = random.Random(11); g = np.random.default_rng(11)
    taban = Image.new('RGB', (N, N), (18, 22, 30)); isik = Image.new('L', (N, N), 0)
    d = ImageDraw.Draw(taban); di = ImageDraw.Draw(isik)
    # bloklar (çekirdekler, bellek)
    for _ in range(26):
        w, h = r.randint(120, 520), r.randint(120, 520); x, y = r.randint(0, N - w), r.randint(0, N - h)
        c = r.choice([(30, 38, 52), (40, 34, 50), (26, 44, 46), (48, 46, 40)]); d.rectangle((x, y, x + w, y + h), fill=c)
        for k in range(0, w, r.choice([6, 8, 12])): d.line((x + k, y, x + k, y + h), fill=tuple(int(v * 1.25) for v in c), width=2)
    # yollar: manhattan çizgiler (şehir sokakları gibi)
    for _ in range(900):
        x, y = r.randrange(0, N, 8), r.randrange(0, N, 8); uz = r.randint(30, 600)
        if r.random() < .5: x2, y2 = min(N, x + uz), y
        else: x2, y2 = x, min(N, y + uz)
        kal = r.choice([2, 2, 3, 4, 6]); c = r.choice([(150, 120, 70), (120, 130, 150), (170, 150, 110), (90, 110, 130)])
        d.line((x, y, x2, y2), fill=c, width=kal)
        if r.random() < .35: di.line((x, y, x2, y2), fill=255, width=kal)
        if r.random() < .2: d.rectangle((x2 - 5, y2 - 5, x2 + 5, y2 + 5), fill=(190, 170, 120))
    taban = taban.filter(ImageFilter.GaussianBlur(.6)); isik = isik.filter(ImageFilter.GaussianBlur(1.0))
    taban.save(os.path.join(CIKTI, 'cip.png')); isik.save(os.path.join(CIKTI, 'cip_isik.png'))


def yukseklik_kaydet(a, ad):
    a = (a - a.min()) / (a.max() - a.min() + 1e-6)
    Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)).save(os.path.join(CIKTI, ad))


def para():
    N = 1024; yy, xx = (np.mgrid[0:N, 0:N] - N / 2) / (N / 2); rr = np.hypot(xx, yy)
    kenar = np.where(rr > .9, .9, 0) + np.where((rr > .86) & (rr <= .9), .6, 0)
    nokta = np.where(rr < .9, 0.25, 0) + np.exp(-(rr / .09) ** 2) * .9 + kenar   # tek bir parlak nokta (parçacık)
    dalga = np.where(rr < .86, 0.25 + 0.22 * np.sin(xx * 26) * np.exp(-(yy / .5) ** 2) * (1 - rr), 0) + kenar  # sinüs dalga deseni
    halka = np.where((rr > .78) & (rr < .8), .55, 0)
    yukseklik_kaydet(nokta + halka, 'para_nokta.png'); yukseklik_kaydet(dalga + halka, 'para_dalga.png')


def madalya():
    """Jenerik madalya: dış halka, iki defne dalı ve ortada soyut bir güneş diski; hiçbir gerçek madalyanın kopyası değil."""
    N = 1024; img = Image.new('L', (N, N), 0); d = ImageDraw.Draw(img); c = N / 2
    d.ellipse((20, 20, N - 20, N - 20), fill=120); d.ellipse((60, 60, N - 60, N - 60), fill=90)
    for yon in (-1, 1):                    # iki defne dalı: alttan iki yana doğru yükselir
        for i in range(12):
            a = math.radians(260 - i * 10) if yon < 0 else math.radians(280 + i * 10)
            R = 340; x, y = c + R * math.cos(a), c - R * math.sin(a)
            d.ellipse((x - 24, y - 12, x + 24, y + 12), fill=185)
    d.ellipse((c - 120, c - 120, c + 120, c + 120), fill=200)   # ortada güneş diski ve ışınları (soyut)
    for k in range(24):
        a = 2 * math.pi * k / 24; d.line((c + 140 * math.cos(a), c + 140 * math.sin(a), c + 230 * math.cos(a), c + 230 * math.sin(a)), fill=175, width=10)
    for k in range(48):
        a = 2 * math.pi * k / 48; d.line((c + 440 * math.cos(a), c + 440 * math.sin(a), c + 470 * math.cos(a), c + 470 * math.sin(a)), fill=150, width=6)
    img.filter(ImageFilter.GaussianBlur(2.5)).save(os.path.join(CIKTI, 'madalya.png'))


def ayakizi():
    W, H = 256, 512; img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.ellipse((58, 40, 198, 270), fill=(20, 18, 14, 200)); d.ellipse((78, 300, 178, 470), fill=(20, 18, 14, 200))
    img.filter(ImageFilter.GaussianBlur(10)).save(os.path.join(CIKTI, 'ayakizi.png'))


if __name__ == '__main__':
    mektup(); nota(); tahta(); gazete(); cip(); para(); madalya(); ayakizi()
    print('tamam:', sorted(f for f in os.listdir(CIKTI)))
