"""Poly Haven'dan CC0 doku ve HDRI indirir -> kaynak/cc0/ (tekrar çalıştırılabilir; var olanı atlar).
Kullanım: python3 scripts/cc0_indir.py"""
import json, os, sys, urllib.request
KOK = os.path.join(os.path.dirname(__file__), '..', 'kaynak', 'cc0')
DOKULAR = {  # id: çözünürlük
    'cliff_side': '2k', 'aerial_grass_rock': '2k', 'sparse_grass': '2k', 'low_tide_rocks': '2k',
    'plastered_wall': '1k', 'clay_roof_tiles': '1k',
    'old_wood_floor': '2k', 'white_plaster_rough_01': '2k', 'wood_table_worn': '2k',
    'dark_wood': '1k', 'book_pattern': '1k',
    # bölüm 1–12 setleri
    'herringbone_parquet': '1k', 'red_brick': '1k', 'cobblestone_floor_04': '2k', 'snow_02': '2k',
    'rock_wall_08': '2k', 'brushed_concrete': '1k', 'velour_velvet': '1k', 'brown_leather': '1k',
    'painted_plaster_wall': '1k', 'forest_leaves_02': '2k', 'black_walnut_veneer_01': '1k',
    'long_white_tiles': '1k', 'marble_01': '1k', 'metal_plate': '1k', 'decrepit_wallpaper': '1k',
}
HARITALAR = {'Diffuse': 'diff', 'nor_gl': 'nor', 'Rough': 'rough', 'AO': 'ao'}
HDRI = {'qwantani_dusk_2_puresky': '4k', 'belfast_sunset_puresky': '4k',
        'snow_field_2_puresky': '2k', 'qwantani_night_puresky': '2k', 'kloofendal_overcast_puresky': '2k'}

def al(url, hedef):
    if os.path.exists(hedef): return
    os.makedirs(os.path.dirname(hedef), exist_ok=True)
    req = urllib.request.Request(url, headers={'User-Agent': 'cc0-fetch/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r, open(hedef + '.part', 'wb') as f: f.write(r.read())
    os.replace(hedef + '.part', hedef); print('indi', os.path.relpath(hedef, KOK))

def dosyalar(aid):
    req = urllib.request.Request('https://api.polyhaven.com/files/' + aid, headers={'User-Agent': 'cc0-fetch/1.0'})
    return json.load(urllib.request.urlopen(req, timeout=60))

for aid, res in DOKULAR.items():
    f = dosyalar(aid)
    for anahtar, kisa in HARITALAR.items():
        if anahtar not in f: continue
        url = f[anahtar][res]['jpg']['url'] if 'jpg' in f[anahtar][res] else f[anahtar][res]['png']['url']
        al(url, os.path.join(KOK, aid, f'{kisa}.' + url.rsplit('.', 1)[1]))
for aid, res in HDRI.items():
    f = dosyalar(aid)
    al(f['hdri'][res]['hdr']['url'], os.path.join(KOK, 'hdri', aid + '.hdr'))
print('tamam')
