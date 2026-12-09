"""Burjuva salonu (temsili). İki çeşitleme aynı oda kabuğunu paylaşır:
  salon    (bölüm 2a): öğleden sonra; kuyruklu piyano, nota kâğıdı, üstünde eski bir kitap; dantel perdeden güneş.
  farmhall (bölüm 10) : gece; lambalı radyo, deri koltuk, çay fincanı, ayaklı lamba; duvar kâğıdının ardında gizli kablo.
Çalıştır: blender -b --factory-startup -P scripts/set_salon.py -- [--farmhall] [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

FH = '--farmhall' in ARGS
s = Set('farmhall' if FH else 'salon')
W, D, H = 6.0, 5.2, 3.4
PEN = [(0.9, 2.1), (3.1, 4.3)]            # batı duvarı (x=0) iki yüksek pencere: y aralıkları
PZ = (0.75, 2.9)
M_DUVAR = pbr('Duvar', 'decrepit_wallpaper', 1.2, renk=(0.75, 0.62, 0.5) if FH else (0.95, 0.86, 0.7))
M_LAMBRI = pbr('Lambri', 'dark_wood', 1.0, renk=(0.55, 0.42, 0.33))
M_ZEMIN = pbr('Parke', 'herringbone_parquet', 0.7, renk=(0.85, 0.72, 0.58))
M_TAVAN = pbr('Tavan', 'white_plaster_rough_01', 0.6, renk=(0.95, 0.92, 0.86))
M_PIYANO = duz('PiyanoCila', (0.012, 0.011, 0.011), 0.12)
M_FILDISI = duz('Fildisi', (0.88, 0.85, 0.76), 0.3)
M_ABANOZ = duz('Abanoz', (0.015, 0.015, 0.015), 0.25)
M_PIRINC = duz('Pirinc', (0.78, 0.56, 0.26), 0.3, metal=1.0)
M_HALI = pbr('Hali', 'velour_velvet', 1.4, renk=(0.5, 0.16, 0.1) if not FH else (0.2, 0.14, 0.2))
M_KUMAS = pbr('Kumas', 'velour_velvet', 2.0, renk=(0.35, 0.3, 0.22))
M_DERI = pbr('Deri', 'brown_leather', 1.6, renk=(0.55, 0.32, 0.2))
M_CAM = duz('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.1)
M_KITAP = duz('KitapKapak', (0.22, 0.09, 0.06), 0.55)
M_KAGIT = resimli('NotaKagit', 'nota.png', 0.85)

delik = [('w', y0, y1, PZ[0], PZ[1]) for (y0, y1) in PEN]
s.oda(W, D, H, M_DUVAR, M_ZEMIN, M_TAVAN, delikler=delik)
for yon, a in (('s', (0, 0, 0, W, 0.025, 0.95)), ('n', (0, D - 0.025, 0, W, D, 0.95)), ('e', (W - 0.025, 0, 0, W, D, 0.95))):
    s.kutu('Lambri', *a, M_LAMBRI)
    x0_, y0_, z0_, x1_, y1_, z1_ = a
    s.kutu('LambriSilme', x0_ - (0.01 if yon == 'e' else 0), y0_ - (0.01 if yon == 'n' else 0), 0.93, x1_ + (0.01 if yon == 's' else 0), y1_ + (0.01 if yon == 's' else 0), 0.98, M_LAMBRI)
s.kutu('TavanSilme', 0, 0, H - 0.12, W, 0.06, H, M_TAVAN); s.kutu('TavanSilme', 0, D - 0.06, H - 0.12, W, D, H, M_TAVAN)
for (y0, y1) in PEN:                           # pencere kasası, kayıtlar, denizlik
    ym = (y0 + y1) / 2
    for (ad, a) in (('Kasa', (-0.1, y0, PZ[0], -0.04, y0 + 0.06, PZ[1])), ('Kasa', (-0.1, y1 - 0.06, PZ[0], -0.04, y1, PZ[1])),
                    ('Kasa', (-0.1, y0, PZ[1] - 0.06, -0.04, y1, PZ[1])), ('KayitD', (-0.09, ym - 0.025, PZ[0], -0.05, ym + 0.025, PZ[1]))):
        s.kutu(ad, *a, M_LAMBRI)
    for zz in (1.45, 2.2): s.kutu('KayitY', -0.09, y0, zz - 0.02, -0.05, y1, zz + 0.02, M_LAMBRI)
    s.kutu('Denizlik', -0.12, y0 - 0.08, PZ[0] - 0.05, 0.1, y1 + 0.08, PZ[0], M_LAMBRI)
    s.duzlem('PencereCam', (-0.07, ym, (PZ[0] + PZ[1]) / 2), y1 - y0, PZ[1] - PZ[0], M_CAM, 'x+', statik=False)
s.kutu('Hali', 1.2, 0.9, 0, 4.8, 4.3, 0.012, M_HALI)
# duvarda tablolar (koyu, okunaksız)
for i, (y0, z0, w_, h_) in enumerate(((1.2, 1.5, 0.9, 0.7), (3.3, 1.6, 0.6, 0.8))):
    s.kutu('Cerceve', W - 0.04, y0, z0, W, y0 + w_, z0 + h_, M_PIRINC)
    s.kutu('Tablo', W - 0.045, y0 + 0.05, z0 + 0.05, W - 0.04, y0 + w_ - 0.05, z0 + h_ - 0.05, duz('Tablo%d' % i, (0.16, 0.13, 0.08) if i else (0.12, 0.14, 0.12), 0.7))

if not FH:
    # ---------- kuyruklu piyano: klavye güneye (−y) bakar, tuşlar x boyunca; ışık batıdan tuşları yalar ----------
    P0 = Vector((2.3, 2.0, 0.0))
    ana = [(0, 0), (1.5, 0), (1.5, 0.55), (1.44, 0.88), (1.25, 1.18), (0.98, 1.42), (0.72, 1.66), (0.54, 1.9), (0.36, 2.05), (0.12, 2.1), (0, 2.08)]
    def prizma(ad, nokt, z0, z1, malz, statik=True):
        V = [(P0.x + x, P0.y + y, z0) for (x, y) in nokt] + [(P0.x + x, P0.y + y, z1) for (x, y) in nokt]
        n = len(nokt); F = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        return s.mesh(ad, V, F, malz, statik, duz=False)
    prizma('PiyanoKasa', ana, 0.62, 0.99, M_PIYANO)
    prizma('PiyanoIc', [(x * 0.94 + 0.045, y * 0.95 + 0.06) for (x, y) in ana], 0.99, 0.995, duz('PiyanoIcAhsap', (0.42, 0.28, 0.14), 0.5))
    # kapak: düz kenar (x=0) menteşeli, kıvrık tarafı ~32° yukarı kalkık; destek çubuğu
    kap = prizma('PiyanoKapak', ana[2:], 0.0, 0.015, M_PIYANO)
    kap.data.transform(Matrix.Translation(-P0)); kap.data.transform(Matrix.Rotation(math.radians(-32), 4, 'Y'))
    kap.data.transform(Matrix.Translation(P0 + Vector((0, 0, 0.995))))
    s.silindir('KapakCubuk', P0 + Vector((1.3, 1.05, 0.995)), P0 + Vector((1.25, 1.05, 0.995 + 1.25 * math.tan(math.radians(32)) - 0.02)), 0.009, M_PIYANO)
    for (x, y) in ((0.16, 0.2), (1.34, 0.2), (0.42, 1.8)):
        s.torna('PiyanoAyak', [(0.07, 0), (0.06, 0.05), (0.045, 0.3), (0.06, 0.55), (0.075, 0.62)], 16, P0 + Vector((x, y, 0)), M_PIYANO)
    s.kutu('Lir', P0.x + 0.62, P0.y + 0.05, 0.05, P0.x + 0.88, P0.y + 0.14, 0.62, M_PIYANO)
    for i in range(3): s.kutu('Pedal', P0.x + 0.66 + i * 0.07, P0.y - 0.07, 0.04, P0.x + 0.7 + i * 0.07, P0.y + 0.06, 0.06, M_PIRINC)
    # klavye
    s.kutu('KlavyeYatak', P0.x + 0.02, P0.y - 0.2, 0.62, P0.x + 1.48, P0.y + 0.02, 0.7, M_PIYANO)
    s.kutu('KlavyeYanak', P0.x, P0.y - 0.2, 0.62, P0.x + 0.05, P0.y, 0.8, M_PIYANO); s.kutu('KlavyeYanak', P0.x + 1.45, P0.y - 0.2, 0.62, P0.x + 1.5, P0.y, 0.8, M_PIYANO)
    s.kutu('KlavyeKapakArka', P0.x + 0.05, P0.y - 0.035, 0.72, P0.x + 1.45, P0.y + 0.01, 0.86, M_PIYANO)
    BW = 1.38 / 52; x0 = P0.x + 0.06
    for i in range(52):
        s.kutu('Beyaz', x0 + i * BW + 0.0007, P0.y - 0.19, 0.7, x0 + (i + 1) * BW - 0.0007, P0.y - 0.035, 0.722, M_FILDISI)
    harf = 'ABCDEFG'
    for i in range(51):
        if harf[i % 7] in 'ACDFG':
            xc = x0 + (i + 1) * BW
            s.kutu('Siyah', xc - 0.0065, P0.y - 0.12, 0.722, xc + 0.0065, P0.y - 0.035, 0.735, M_ABANOZ)
    # nota sehpası + nota kâğıdı + kitap
    sehpa = Matrix.Translation(P0 + Vector((0.75, 0.12, 0.99))) @ Matrix.Rotation(math.radians(-14), 4, 'X')
    s.kutu('NotaSehpa', -0.4, -0.012, 0, 0.4, 0.0, 0.3, M_PIYANO, matris=sehpa)
    s.kutu('NotaRaf', -0.4, -0.05, 0, 0.4, 0.0, 0.025, M_PIYANO, matris=sehpa)
    s.kutu('Nota', -0.3, -0.016, 0.025, -0.01, -0.012, 0.29, M_KAGIT, matris=sehpa)
    s.kutu('Nota', 0.0, -0.016, 0.025, 0.29, -0.012, 0.29, M_KAGIT, matris=sehpa)
    kit = Matrix.Translation(P0 + Vector((0.32, -0.04, 0.86))) @ Matrix.Rotation(math.radians(8), 4, 'Z')
    s.kutu('Kitap', -0.11, -0.08, 0, 0.11, 0.08, 0.04, M_KITAP, matris=kit, egim=0.004)
    s.kutu('KitapSayfa', -0.105, -0.077, 0.004, 0.108, 0.077, 0.036, duz('KitapKagit', (0.8, 0.74, 0.6), 0.8), matris=kit)
    s.kutu('KitapSirt', -0.11, -0.082, 0.012, 0.11, -0.079, 0.03, M_PIRINC, matris=kit)
    s.kutu('Tabure', P0.x + 0.45, P0.y - 0.85, 0.42, P0.x + 1.05, P0.y - 0.5, 0.5, M_DERI, egim=0.01)
    for (x, y) in ((0.48, -0.82), (1.02, -0.82), (0.48, -0.53), (1.02, -0.53)):
        s.kutu('TabureAyak', P0.x + x - 0.02, P0.y + y - 0.02, 0, P0.x + x + 0.02, P0.y + y + 0.02, 0.42, M_PIYANO)
    s.nokta('klavye_bas', P0 + Vector((0.06, -0.11, 0.72))); s.nokta('klavye_son', P0 + Vector((1.44, -0.11, 0.72)))
    s.nokta('nota', P0 + Vector((0.75, 0.1, 1.13))); s.nokta('kitap', P0 + Vector((0.32, -0.04, 0.9)))
    # kanepe (doğu duvarı önünde)
    s.kutu('Kanepe', W - 0.95, 2.2, 0.2, W - 0.2, 4.2, 0.48, M_KUMAS, egim=0.04); s.kutu('KanepeSirt', W - 0.35, 2.2, 0.48, W - 0.15, 4.2, 1.0, M_KUMAS, egim=0.04)
    for y in (2.2, 4.0): s.kutu('KanepeKol', W - 0.95, y, 0.48, W - 0.2, y + 0.2, 0.72, M_KUMAS, egim=0.04)
    # dünya: bulutlu gökyüzü + öğleden sonra güneşi batıdan (pencerelerden içeri)
    s.dunya(hdri='kloofendal_overcast_puresky', guc=0.9, rot=0.0)
    s.isik('Gunes', 'SUN', (-3, 2.5, 5), 4.2, (1.0, 0.82, 0.6), yaricap=0.02, yon=(0.78, 0.16, -0.6))
    s.birlestir()
    s.pisir('gun', {'Gunes'}, boyut=2048, ornek=256, lmax=8.0)
    s.disa(oda=[W, D, H], pencereler=PEN, pz=list(PZ), gunes_yon=[0.78, 0.16, -0.6])
else:
    # ---------- Farm Hall: radyo, koltuk, çay, ayaklı lamba, gizli kablo ----------
    RT = Vector((4.6, 3.6, 0))
    s.kutu('YanMasa', RT.x - 0.35, RT.y - 0.3, 0.62, RT.x + 0.35, RT.y + 0.3, 0.66, M_LAMBRI, egim=0.006)
    s.silindir('YanMasaAyak', RT + Vector((0, 0, 0)), RT + Vector((0, 0, 0.62)), 0.04, M_LAMBRI)
    s.torna('YanMasaTaban', [(0.25, 0), (0.24, 0.03), (0.0, 0.035)], 24, RT, M_LAMBRI)
    RD = RT + Vector((0.05, 0.05, 0.66))
    s.kutu('Radyo', RD.x - 0.24, RD.y - 0.16, 0, RD.x + 0.24, RD.y + 0.16, 0.5, M_LAMBRI, egim=0.02)
    s.kutu('RadyoKumas', RD.x - 0.19, RD.y - 0.165, 0.2, RD.x + 0.19, RD.y - 0.155, 0.44, pbr('Hoparlor', 'velour_velvet', 6.0, renk=(0.35, 0.28, 0.18)))
    s.kutu('RadyoKadran', RD.x - 0.15, RD.y - 0.168, 0.07, RD.x + 0.15, RD.y - 0.16, 0.15, duz('Kadran', (0.5, 0.35, 0.15), 0.3, isima=(1.0, 0.55, 0.18), isima_guc=0.0), statik=False)
    for dx in (-0.12, 0.12): s.torna('Dugme', [(0.018, 0), (0.02, 0.01), (0.016, 0.022), (0.0, 0.022)], 16, RD + Vector((dx, -0.16, 0.035)), M_PIRINC, matris=Matrix.Rotation(math.radians(90), 4, 'X'))
    FN = RT + Vector((-0.2, -0.15, 0.66))
    s.torna('Tabak', [(0.07, 0), (0.075, 0.008), (0.06, 0.006), (0.0, 0.004)], 28, FN, duz('Porselen', (0.92, 0.9, 0.86), 0.2), statik=False)
    s.torna('Fincan', [(0.03, 0.008), (0.032, 0.01), (0.043, 0.05), (0.045, 0.066), (0.041, 0.066), (0.039, 0.05), (0.027, 0.015), (0.0, 0.015)], 28, FN, duz('Porselen2', (0.92, 0.9, 0.86), 0.2), statik=False)
    s.torna('Cay', [(0.0, 0.0), (0.039, 0.0)], 28, FN + Vector((0, 0, 0.056)), duz('CayYuzey', (0.25, 0.08, 0.02), 0.05), statik=False)
    # deri koltuk (radyoya dönük)
    K = Vector((3.4, 3.0, 0))
    s.kutu('KoltukOtur', K.x - 0.4, K.y - 0.4, 0.22, K.x + 0.4, K.y + 0.4, 0.48, M_DERI, egim=0.05)
    s.kutu('KoltukSirt', K.x - 0.45, K.y - 0.4, 0.4, K.x - 0.22, K.y + 0.4, 1.05, M_DERI, egim=0.06)
    for y in (K.y - 0.4, K.y + 0.27): s.kutu('KoltukKol', K.x - 0.42, y, 0.4, K.x + 0.42, y + 0.15, 0.7, M_DERI, egim=0.05)
    s.nokta('koltuk_kol', (K.x + 0.25, K.y - 0.33, 0.71))
    # ayaklı lamba
    L = Vector((5.4, 4.6, 0))
    s.torna('LambaTaban', [(0.18, 0), (0.17, 0.03), (0.0, 0.035)], 24, L, M_PIRINC); s.silindir('LambaDirek', L, L + Vector((0, 0, 1.5)), 0.015, M_PIRINC)
    s.torna('LambaSapka', [(0.14, 0), (0.22, -0.0), (0.24, -0.25), (0.15, -0.25)], 32, L + Vector((0, 0, 1.72)), duz('Abajur', (0.85, 0.7, 0.45), 0.9), kapak=False)
    # kalın perdeler (pencereler kapalı)
    for (y0, y1) in PEN:
        s.kutu('Perde', 0.02, y0 - 0.2, 0.05, 0.12, y1 + 0.2, H - 0.15, M_KUMAS)
    # gizli mikrofon kablosu: doğu duvarında kalkık duvar kâğıdı şeridi ardında (canlı)
    s.kutu('KagitSerit', W - 0.03, 1.55, 0.95, W - 0.02, 1.75, 2.4, M_DUVAR, statik=False)
    s.silindir('Kablo', (W - 0.012, 1.65, 0.98), (W - 0.012, 1.65, 2.45), 0.004, duz('KabloMalz', (0.05, 0.04, 0.03), 0.5), statik=False)
    s.nokta('kablo', (W - 0.012, 1.65, 1.7)); s.nokta('radyo', RD + Vector((0, -0.17, 0.11))); s.nokta('fincan', FN + Vector((0, 0, 0.06)))
    s.nokta('lamba', L + Vector((0, 0, 1.6)))
    s.dunya((0.003, 0.004, 0.008), 1.0)
    s.isik('Lamba', 'POINT', L + Vector((0, 0, 1.6)), 70.0, (1.0, 0.66, 0.36), yaricap=0.08)
    s.isik('RadyoIsik', 'POINT', RD + Vector((0, -0.3, 0.12)), 2.5, (1.0, 0.55, 0.2), yaricap=0.05)
    s.birlestir()
    s.pisir('gece', {'Lamba', 'RadyoIsik'}, boyut=2048, ornek=256, lmax=6.0)
    s.disa(oda=[W, D, H])
