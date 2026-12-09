"""CC0 HDRI'lardan gökyüzü dokusu: ufkun 10° altına kadar üst yarı, sRGB JPEG (4k ve 2k) + güneş yönü ve renk özeti.
Çalıştır: blender -b --factory-startup -P scripts/hdri_hazirla.py
Çıktı:    ara/gok/<ad>_4k.jpg, <ad>_2k.jpg, gok_meta.json
Eşleme (Three.js tarafı): u = goruntu_azimutu/(2π) + 0.5; satır 0 = +90°, son satır = -10°."""
import json, math, os, sys
import bpy
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from bpy_ortak import KOK, ARA, kaydet  # noqa

CIK = os.path.join(ARA, 'gok'); os.makedirs(CIK, exist_ok=True)
HDRI = {'alacakaranlik': 'qwantani_dusk_2_puresky', 'safak': 'belfast_sunset_puresky'}
ALT = 10.0   # ufuk altı derece

def srgb(x):
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)

meta = {}
for ad, dosya in HDRI.items():
    im = bpy.data.images.load(os.path.join(KOK, 'kaynak', 'cc0', 'hdri', dosya + '.hdr'))
    W, H = im.size
    px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px)
    px = px.reshape(H, W, 4)[::-1, :, :3]                      # satır 0 = tepe
    lum = px @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    # güneş: kaba ölçekte en parlak bölge
    k = 8; kaba = lum[:H // k * k, :W // k * k].reshape(H // k, k, W // k, k).mean((1, 3))
    sy, sx = np.unravel_index(np.argmax(kaba), kaba.shape)
    su, sv = (sx + 0.5) * k / W, (sy + 0.5) * k / H
    az = (su - 0.5) * 2 * math.pi; el = (0.5 - sv) * math.pi
    # kırpma: +90 .. -ALT
    satir = int(round(H * (90 + ALT) / 180))
    gok = px[:satir]
    gl = lum[:satir]
    # güneş çevresi hariç pozlama
    yy, xx = np.mgrid[0:satir, 0:W]
    du = np.minimum(np.abs(xx / W - su), 1 - np.abs(xx / W - su)) * 2 * math.pi
    uzak = np.hypot(du, (yy / H - sv) * math.pi) > 0.25
    p995 = float(np.percentile(gl[uzak], 99.5))
    olcek = 0.92 / p995
    enc = srgb(np.clip(gok * olcek, 0, 1))
    ufuk = gok[int(H * 0.5) - int(H * 0.02):int(H * 0.5)].mean((0, 1)) * olcek
    tepe = gok[: int(H * 0.08)].mean((0, 1)) * olcek
    gunes = px[max(0, int(sv * H) - 3):int(sv * H) + 4, max(0, int(su * W) - 3):int(su * W) + 4].mean((0, 1))
    for boy, ek in ((4096, '4k'), (2048, '2k')):
        h_ = int(round(boy * satir / W))
        out = bpy.data.images.new(f'{ad}_{ek}', W, satir, alpha=False)
        rgba = np.ones((satir, W, 4), np.float32); rgba[..., :3] = enc[::-1]
        out.pixels.foreach_set(rgba.ravel())
        out.scale(boy, h_)
        kaydet(out, os.path.join(CIK, f'{ad}_{ek}.jpg'), 'JPEG')
    meta[ad] = dict(kaynak=dosya, gunes_azimut=az, gunes_yukseklik=el, olcek=olcek, alt_derece=ALT,
                    ufuk_rengi=[float(c) for c in ufuk], tepe_rengi=[float(c) for c in tepe],
                    gunes_rengi=[float(c) for c in gunes / max(gunes.max(), 1e-6)], gunes_parlaklik=float(gunes.max()))
    print(ad, json.dumps(meta[ad])[:200])
with open(os.path.join(CIK, 'gok_meta.json'), 'w') as f:
    json.dump(meta, f, indent=1)
