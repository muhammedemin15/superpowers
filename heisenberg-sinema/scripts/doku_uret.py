"""Prosedürel yardımcı dokular (PIL + numpy). Tekrar çalıştırılabilir, sabit tohumlu.
Çıktı: ara/dokular/
  ev_atlas.png / ev_isik.png : ev cepheleri (4 varyant), düz duvar, çatı; pencere ışık maskesi
  defter_sayfa.png           : okunaksız el yazısı + formül benzeri karalamalar
  defter_yorunge.png         : silinecek elips yörüngeler (alfa kanallı)
  deniz_normal.png           : döşenebilir dalga normal haritası
Kullanım: python3 scripts/doku_uret.py
"""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

KOK = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
CIKTI = os.path.join(KOK, 'ara', 'dokular')
CC0 = os.path.join(KOK, 'kaynak', 'cc0')
os.makedirs(CIKTI, exist_ok=True)
R = random.Random(1925)


def ev_atlas():
    W, H = 1024, 1024
    sıva = Image.open(os.path.join(CC0, 'plastered_wall', 'diff.jpg')).convert('RGB').resize((512, 512))
    cati = Image.open(os.path.join(CC0, 'clay_roof_tiles', 'diff.jpg')).convert('RGB').resize((768, 256))
    atlas = Image.new('RGB', (W, H), (90, 80, 70))
    isik = Image.new('L', (W, H), 0)
    renkler = [(1.0, .97, .9), (.96, .9, .78), (.98, .86, .8), (.88, .86, .82)]
    # her varyantta hangi pencere (alt, üst) yanık
    yanik = [(False, True), (True, False), (True, True), (False, False)]
    for v in range(4):
        x0 = v * 256
        tile = sıva.crop((v * 64, 0, v * 64 + 256, 384)).copy()
        a = np.asarray(tile).astype(np.float32) / 255.0
        a = a * np.array(renkler[v]) * 1.15
        tile = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
        d = ImageDraw.Draw(tile)
        # kat silmesi ve alt kirlilik
        d.rectangle((0, 186, 256, 192), fill=(150, 140, 128))
        for y in range(330, 384):
            k = (y - 330) / 54
            d.line((0, y, 256, y), fill=(int(120 - 40 * k), int(110 - 40 * k), int(100 - 40 * k)))
        for kat, (cy, lit) in enumerate(zip((270, 92), yanik[v])):
            # pencere: 88x120 px (~1.4m x 1.9m), dört bölmeli
            x1, y1, x2, y2 = 84, cy - 60, 172, cy + 60
            d.rectangle((x1 - 8, y1 - 8, x2 + 8, y2 + 10), fill=(205, 198, 186))   # söve
            d.rectangle((x1, y1, x2, y2), fill=(32, 30, 34) if not lit else (255, 196, 120))
            if lit:
                # içeriden sıcak ışık, perde gölgesi
                for i in range(6):
                    d.rectangle((x1 + i * 3, y1, x1 + i * 3 + 2, y2), fill=(225, 160, 95))
            d.rectangle((x1, y1, x2, y2), outline=(70, 52, 40), width=4)
            d.line(((x1 + x2) // 2, y1, (x1 + x2) // 2, y2), fill=(70, 52, 40), width=4)
            d.line((x1, cy - 10, x2, cy - 10), fill=(70, 52, 40), width=4)
            d.rectangle((x1 - 10, y2 + 6, x2 + 10, y2 + 14), fill=(170, 165, 158))      # denizlik
            if lit:
                ImageDraw.Draw(isik).rectangle((x0 + x1 + 3, y1 + 3, x0 + x2 - 3, y2 - 3), fill=255)
        atlas.paste(tile, (x0, 0))
    duz = sıva.crop((256, 128, 512, 384))
    duz = Image.fromarray(np.clip(np.asarray(duz).astype(np.float32) * 1.1, 0, 255).astype(np.uint8))
    atlas.paste(duz, (0, 384))
    cati = Image.fromarray(np.clip(np.asarray(cati).astype(np.float32) * np.array([1.0, .82, .75]), 0, 255).astype(np.uint8))
    atlas.paste(cati, (256, 384))
    # fener kulesi: beyaz-kırmızı bantlar (sağ alt)
    d = ImageDraw.Draw(atlas)
    for i in range(8):
        d.rectangle((0, 640 + i * 48, 256, 640 + i * 48 + 48), fill=(225, 222, 214) if i % 2 == 0 else (150, 40, 34))
    atlas.save(os.path.join(CIKTI, 'ev_atlas.png'))
    isik.filter(ImageFilter.GaussianBlur(1.2)).save(os.path.join(CIKTI, 'ev_isik.png'))


def el_yazisi(d, x, y, genislik, r, renk, kalinlik=2):
    """Okunaksız ama yazı gibi görünen akıcı karalama satırı."""
    px, py = x, y
    while px < x + genislik:
        # bitişik el yazısı: ilerleyen bir çember hareketi -> "ilmek" dizisi
        harf = r.randint(3, 9)
        pts, faz = [], r.uniform(0, 6.28)
        for _ in range(harf):
            h = r.choice([6, 7, 8, 14, 16]) * r.uniform(.8, 1.1)   # küçük harf / uzun harf
            rx = r.uniform(2.5, 4.5)
            hiz = r.uniform(5.5, 8)
            for k in range(14):
                faz += math.pi * 2 / 14
                pts.append((px + rx * math.cos(faz), py - h * (.5 + .5 * math.sin(faz)) * .9))
                px += hiz / 14
        d.line(pts, fill=renk, width=kalinlik, joint='curve')
        px += r.uniform(12, 20)


def defter():
    W, H = 1024, 1400
    r = random.Random(7)
    kagit = np.ones((H, W, 3), np.float32) * np.array([0.93, 0.89, 0.79])
    yy, xx = np.mgrid[0:H, 0:W]
    lek = np.sin(xx * .013 + yy * .007) * .015 + np.random.default_rng(3).normal(0, .012, (H, W))
    kenar = np.clip(np.minimum.reduce([xx, W - xx, yy, H - yy]) / 90.0, 0, 1) ** .4
    kagit = kagit * (1 + lek[..., None]) * (0.85 + 0.15 * kenar[..., None])
    img = Image.fromarray(np.clip(kagit * 255, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for i in range(30):  # kareli defter çizgileri (soluk)
        d.line((0, 60 + i * 46, W, 60 + i * 46), fill=(196, 196, 205), width=1)
    murekkep = (38, 40, 70)
    y = 110
    while y < H - 120:
        if r.random() < .28:  # formül satırı: kesir çizgisi, matris parantezleri
            x = 120 + r.uniform(0, 80)
            el_yazisi(d, x, y, 120, r, murekkep)
            d.line((x + 140, y + 4, x + 260, y + 4), fill=murekkep, width=2)
            el_yazisi(d, x + 150, y - 14, 90, r, murekkep)
            el_yazisi(d, x + 150, y + 26, 90, r, murekkep)
            d.arc((x + 290, y - 30, x + 320, y + 50), 100, 260, fill=murekkep, width=2)
            el_yazisi(d, x + 320, y, 230, r, murekkep)
            d.arc((x + 560, y - 30, x + 590, y + 50), -80, 80, fill=murekkep, width=2)
            y += 96
        else:
            el_yazisi(d, 110 + r.uniform(0, 30), y, r.uniform(500, 780), r, murekkep)
            y += 46
    img = img.filter(ImageFilter.GaussianBlur(.6))
    img.save(os.path.join(CIKTI, 'defter_sayfa.png'))
    # Yörüngeler: Bohr tarzı elips çizimler (alfa)
    orb = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(orb)
    cx, cy = W * .5, H * .5
    for i, (a, b, rot) in enumerate([(150, 75, 20), (270, 135, -15), (390, 200, 35), (470, 290, -40)]):
        pts = []
        for k in range(361):
            t = math.radians(k)
            x, yv = a * math.cos(t), b * math.sin(t)
            c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            pts.append((cx + x * c - yv * s + r.uniform(-1.5, 1.5), cy + x * s + yv * c + r.uniform(-1.5, 1.5)))
        d.line(pts, fill=(28, 22, 70, 250), width=22, joint='curve')
        k = r.randint(0, 360)
        d.ellipse((pts[k][0] - 28, pts[k][1] - 28, pts[k][0] + 28, pts[k][1] + 28), fill=(28, 22, 70, 255))
    d.ellipse((cx - 40, cy - 40, cx + 40, cy + 40), fill=(130, 25, 25, 255))
    orb.filter(ImageFilter.GaussianBlur(1.2)).save(os.path.join(CIKTI, 'defter_yorunge.png'))


def deniz_normal():
    """Döşenebilir yükseklik alanı: tamsayı frekanslı rastgele dalgaların toplamı -> normal harita."""
    N = 512
    rng = np.random.default_rng(42)
    y, x = np.mgrid[0:N, 0:N] / N
    h = np.zeros((N, N))
    for _ in range(140):
        kx, ky = rng.integers(-24, 25, 2)
        if kx == 0 and ky == 0:
            continue
        k = math.hypot(kx, ky)
        amp = 1.0 / (k ** 1.6)
        h += amp * np.sin(2 * math.pi * (kx * x + ky * y) + rng.uniform(0, 6.283))
    h = (h - h.min()) / (h.max() - h.min())
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N * .5 * .045
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N * .5 * .045
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(os.path.join(CIKTI, 'deniz_normal.png'))


if __name__ == '__main__':
    ev_atlas(); defter(); deniz_normal()
    print('dokular ->', CIKTI)
