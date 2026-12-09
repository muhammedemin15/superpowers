"""Çalışma odası, gece (temsili, 1920'ler–1970'ler Münih): yazı masası pencerenin önünde, kapalı defter, dolma kalem,
pipo, banker lambası, kitaplık. Bölüm 1 (ay ışığı), 9b (mektup), 11c (telefon), 12 (lamba son kez yanar).
Lightmap çeşitlemeleri: 'ay' (yalnızca pencereden ay), 'lamba' (ay + masa lambası).
Çalıştır: blender -b --factory-startup -P scripts/set_calisma.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('calisma')
W, D, H = 4.2, 4.6, 3.0
PEN = (1.55, 2.85, 0.95, 2.45)                       # x0, x1, z0, z1 (kuzey duvarı)
M_DUVAR = pbr('Duvar', 'painted_plaster_wall', 0.6, renk=(0.86, 0.8, 0.68))
M_ZEMIN = pbr('Parke', 'herringbone_parquet', 0.6, renk=(0.8, 0.7, 0.6))
M_MASA = pbr('Ceviz', 'black_walnut_veneer_01', 1.2)
M_KOYU = pbr('KoyuAhsap', 'dark_wood', 1.0, renk=(0.6, 0.5, 0.45))
M_HALI = pbr('Hali', 'velour_velvet', 1.5, renk=(0.42, 0.12, 0.08))
M_PIRINC = duz('Pirinc', (0.78, 0.56, 0.26), 0.32, metal=1.0)
M_SIYAH = duz('Siyah', (0.02, 0.02, 0.022), 0.25)
M_DERI = pbr('Deri', 'brown_leather', 2.0, renk=(0.6, 0.4, 0.3))
M_KAGIT = duz('Kagit', (0.86, 0.82, 0.72), 0.8)
M_CAM = duz('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.12)
M_ABAJUR = duz('AbajurCam', (0.05, 0.25, 0.12), 0.15, isima=(0.2, 0.9, 0.4), isima_guc=0.0)
M_KITAP = [duz('Kitap%d' % i, c, 0.65) for i, c in enumerate([(0.3, 0.07, 0.05), (0.08, 0.14, 0.1), (0.28, 0.2, 0.1), (0.1, 0.1, 0.18), (0.35, 0.3, 0.22), (0.15, 0.06, 0.08)])]

s.oda(W, D, H, M_DUVAR, M_ZEMIN, delikler=[('n', PEN[0], PEN[1], PEN[2], PEN[3])])
# süpürgelik ve tavan silmesi
for (ad, a) in (('SupS', (0, 0, 0, W, 0.02, 0.14)), ('SupW', (0, 0, 0, 0.02, D, 0.14)), ('SupE', (W - 0.02, 0, 0, W, D, 0.14))):
    s.kutu(ad, *a, M_KOYU)
# pencere: derin pervaz, kasa, kayıtlar, denizlik
x0, x1, z0, z1 = PEN; xm = (x0 + x1) / 2; k = 0.05
for (ad, a) in (('KasaSol', (x0, D + 0.04, z0, x0 + k, D + 0.1, z1)), ('KasaSag', (x1 - k, D + 0.04, z0, x1, D + 0.1, z1)),
                ('KasaUst', (x0, D + 0.04, z1 - k, x1, D + 0.1, z1)), ('KasaAlt', (x0, D + 0.04, z0, x1, D + 0.1, z0 + k)),
                ('KayitD', (xm - 0.022, D + 0.05, z0, xm + 0.022, D + 0.09, z1))):
    s.kutu(ad, *a, M_KOYU)
for zz in (z0 + 0.5, z0 + 1.0):
    s.kutu('KayitY', x0, D + 0.05, zz - 0.018, x1, D + 0.09, zz + 0.018, M_KOYU)
s.kutu('Denizlik', x0 - 0.08, D - 0.08, z0 - 0.04, x1 + 0.08, D + 0.04, z0, M_KOYU)
cam = s.duzlem('PencereCam', (xm, D + 0.07, (z0 + z1) / 2), x1 - x0, z1 - z0, M_CAM, 'y-', statik=False)
# yazı masası (pencere önünde)
MZ = 0.76; MX0, MX1, MY0, MY1 = 1.35, 3.05, 3.72, 4.48
s.kutu('MasaUst', MX0, MY0, MZ - 0.04, MX1, MY1, MZ, M_MASA, 0.8, egim=0.006)
for xa, xb in ((MX0 + 0.02, MX0 + 0.45), (MX1 - 0.45, MX1 - 0.02)):          # çekmeceli iki ayak
    s.kutu('MasaGovde', xa, MY0 + 0.03, 0.04, xb, MY1 - 0.03, MZ - 0.04, M_MASA, 0.8)
    for zc in (0.2, 0.42, 0.62):
        s.kutu('Cekmece', xa + 0.03, MY0 + 0.015, zc - 0.08, xb - 0.03, MY0 + 0.03, zc + 0.08, M_KOYU)
        s.kutu('Kulp', (xa + xb) / 2 - 0.04, MY0 + 0.005, zc - 0.008, (xa + xb) / 2 + 0.04, MY0 + 0.015, zc + 0.008, M_PIRINC)
# sandalye (masaya dönük, deri)
SX, SY = 2.2, 3.25
s.kutu('SandOtur', SX - 0.24, SY - 0.22, 0.44, SX + 0.24, SY + 0.24, 0.5, M_DERI, egim=0.015)
for (x, y) in ((SX - 0.21, SY - 0.19), (SX + 0.21, SY - 0.19), (SX - 0.21, SY + 0.21), (SX + 0.21, SY + 0.21)):
    s.kutu('SandAyak', x - 0.02, y - 0.02, 0, x + 0.02, y + 0.02, 0.44, M_KOYU)
s.kutu('SandArka', SX - 0.24, SY - 0.26, 0.5, SX + 0.24, SY - 0.2, 0.95, M_DERI, egim=0.015)
# halı
s.kutu('Hali', 0.7, 1.4, 0, 3.4, 4.1, 0.012, M_HALI, 1.0)
# kitaplık (doğu duvarı) ve kitaplar
KX = W - 0.36
s.kutu('RafYan1', KX, 0.9, 0, W, 0.93, 2.3, M_KOYU); s.kutu('RafYan2', KX, 2.47, 0, W, 2.5, 2.3, M_KOYU)
s.kutu('RafArka', W - 0.02, 0.93, 0, W, 2.47, 2.3, M_KOYU)
import random
r = random.Random(7)
for i, zr in enumerate((0.05, 0.5, 0.95, 1.4, 1.85, 2.27)):
    s.kutu('Raf', KX, 0.93, zr - 0.03, W - 0.02, 2.47, zr, M_KOYU)
    if zr > 2.2: continue
    y = 0.95
    while y < 2.42:
        g = r.uniform(0.025, 0.06); h = r.uniform(0.24, 0.36); d = r.uniform(0.18, 0.26)
        if y + g > 2.45: break
        if r.random() < 0.06: y += 0.08; continue
        s.kutu('Kitap', W - 0.03 - d, y, zr, W - 0.03, y + g, zr + h, M_KITAP[r.randrange(len(M_KITAP))])
        y += g + 0.002
# masa üstü: kapalı defter, dolma kalem, pipo + kül tablası, hokka, kitap yığını, lamba
DEF = Vector((2.15, 4.02, MZ))
s.kutu('DefterKapak', -0.11, -0.15, 0, 0.11, 0.15, 0.018, M_DERI, matris=Matrix.Translation(DEF) @ Matrix.Rotation(math.radians(-12), 4, 'Z'), egim=0.003)
s.kutu('DefterSayfa', -0.105, -0.145, 0.002, 0.108, 0.145, 0.016, M_KAGIT, matris=Matrix.Translation(DEF) @ Matrix.Rotation(math.radians(-12), 4, 'Z'))
KALEM = Vector((2.36, 3.94, MZ + 0.006))
s.torna('Kalem', [(0.0, 0), (0.004, 0.004), (0.0062, 0.03), (0.0068, 0.115), (0.006, 0.138), (0.0, 0.142)], 14, KALEM, M_SIYAH,
        matris=Matrix.Rotation(math.radians(64), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'Y'))
s.torna('KalemBilezik', [(0.0069, 0.08), (0.0071, 0.086)], 14, KALEM, M_PIRINC, kapak=False,
        matris=Matrix.Rotation(math.radians(64), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'Y'))
KUL = Vector((2.75, 3.98, MZ))
s.torna('KulTabla', [(0.06, 0), (0.065, 0.006), (0.06, 0.022), (0.045, 0.02), (0.04, 0.008), (0.0, 0.008)], 28, KUL, M_SIYAH)
s.torna('PipoHazne', [(0.0, 0.0), (0.016, 0.004), (0.02, 0.03), (0.018, 0.05), (0.013, 0.05), (0.012, 0.012), (0.0, 0.012)], 18, KUL + Vector((0.01, 0, 0.012)), M_KOYU,
        matris=Matrix.Rotation(math.radians(20), 4, 'Y'))
s.silindir('PipoSap', KUL + Vector((0.025, 0.0, 0.03)), KUL + Vector((0.13, -0.05, 0.045)), 0.0045, M_SIYAH, seg=10)
s.torna('Hokka', [(0.03, 0), (0.032, 0.04), (0.012, 0.05), (0.012, 0.06), (0.0, 0.061)], 20, Vector((1.62, 4.3, MZ)), duz('HokkaCam', (0.05, 0.06, 0.08), 0.1))
y0 = 1.55
zb = MZ
for i, (h, w_, d_, a) in enumerate(((0.05, 0.25, 0.18, 4), (0.04, 0.23, 0.16, -6), (0.055, 0.21, 0.15, 9))):
    s.kutu('YiginKitap', -w_ / 2, -d_ / 2, 0, w_ / 2, d_ / 2, h, M_KITAP[i + 2], matris=Matrix.Translation((y0, 3.92, zb)) @ Matrix.Rotation(math.radians(a), 4, 'Z'))
    zb += h
# banker lambası: pirinç ayak + gövde, yeşil cam abajur (canlı: yanınca ışıyacak)
LB = Vector((2.78, 4.3, MZ))
s.torna('LambaAyak', [(0.08, 0), (0.085, 0.01), (0.06, 0.025), (0.0, 0.026)], 32, LB, M_PIRINC)
s.silindir('LambaGovde', LB, LB + Vector((0, 0, 0.3)), 0.009, M_PIRINC)
s.silindir('LambaKol', LB + Vector((0, 0, 0.3)), LB + Vector((-0.12, -0.06, 0.34)), 0.007, M_PIRINC)
ABJ = LB + Vector((-0.15, -0.075, 0.33))
abajur = s.torna('Abajur', [(0.03, 0.03), (0.09, 0.005), (0.1, -0.02), (0.098, -0.022)], 32, ABJ, M_ABAJUR, statik=False, kapak=False,
                 matris=Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Diagonal((1.0, 0.55, 1.0, 1.0)))
AMPUL = ABJ + Vector((0, 0, -0.005))
# duvarda saat ve çerçeve
s.kutu('Cerceve', 0, 1.6, 1.4, 0.03, 2.4, 2.0, M_KOYU); s.kutu('Resim', 0.03, 1.65, 1.45, 0.035, 2.35, 1.95, duz('Resim', (0.18, 0.16, 0.13), 0.7))
# canlı sahne eşyaları (gerektiği bölümde görünür)
MEK = Vector((2.0, 3.95, MZ + 0.019))
s.kutu('Mektup', -0.105, -0.148, 0, 0.105, 0.148, 0.0015, resimli('MektupMalz', 'mektup.png', 0.85), statik=False,
       matris=Matrix.Translation(MEK + Vector((-0.02, -0.03, 0))) @ Matrix.Rotation(math.radians(8), 4, 'Z'))
s.kutu('Zarf', -0.11, -0.06, 0, 0.11, 0.06, 0.004, duz('ZarfMalz', (0.82, 0.76, 0.62), 0.85), statik=False,
       matris=Matrix.Translation((1.8, 3.88, MZ + 0.001)) @ Matrix.Rotation(math.radians(-15), 4, 'Z'))
s.kutu('Telefon', -0.036, -0.075, 0, 0.036, 0.075, 0.008, [duz('TelGovde', (0.03, 0.03, 0.035), 0.3, metal=0.3)], statik=False,
       matris=Matrix.Translation((2.55, 3.9, MZ + 0.001)) @ Matrix.Rotation(math.radians(-20), 4, 'Z'), egim=0.006)
s.kutu('TelEkran', -0.033, -0.071, 0, 0.033, 0.071, 0.001, duz('TelEkranMalz', (0.01, 0.012, 0.02), 0.05, isima=(0.4, 0.55, 0.9), isima_guc=0.0), statik=False,
       matris=Matrix.Translation((2.55, 3.9, MZ + 0.0092)) @ Matrix.Rotation(math.radians(-20), 4, 'Z'))

# ışıklar
s.dunya((0.002, 0.003, 0.006), 1.0)
s.isik('Ay', 'AREA', (xm + 0.9, D + 2.6, z1 + 1.6), 150.0, (0.55, 0.66, 1.0), boyut=(0.22, 0.22), yon=(-0.3, -0.85, -0.55))
s.isik('Gok', 'AREA', (xm, D + 0.3, (z0 + z1) / 2), 6.0, (0.4, 0.5, 0.85), boyut=(x1 - x0, z1 - z0), yon=(0, -1, -0.05))
s.isik('Lamba', 'POINT', AMPUL, 14.0, (1.0, 0.72, 0.42), yaricap=0.02)
cam.visible_shadow = False
s.birlestir()
s.pisir('ay', {'Ay', 'Gok'}, boyut=2048, ornek=256, lmax=4.0)
s.pisir('lamba', {'Ay', 'Gok', 'Lamba'}, boyut=2048, ornek=256, lmax=4.0)
s.nokta('ampul', AMPUL); s.nokta('defter', DEF); s.nokta('kalem', KALEM); s.nokta('kul', KUL); s.nokta('mektup', MEK)
s.nokta('pencere', (xm, D + 0.07, (z0 + z1) / 2)); s.nokta('ay_yon', (-0.3, -0.85, -0.55))
s.disa(oda=[W, D, H], pencere=list(PEN), masa=[MX0, MX1, MY0, MY1, MZ])
