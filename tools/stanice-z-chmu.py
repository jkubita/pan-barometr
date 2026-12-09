#!/usr/bin/env python3
"""Stáhne seznam stanic ČHMÚ (meta1) a uloží zjednodušenou kopii do www/stanice.json.
Zkouší nejnovější soubor ve složce climate/now/metadata, pak v climate/recent/metadata."""
import json, re, sys, urllib.request
BASE = 'https://opendata.chmi.cz/meteorology/climate/'
def get(url):
    with urllib.request.urlopen(url, timeout=60) as r: return r.read()
for folder in ('now/metadata/', 'recent/metadata/'):
    try:
        names = sorted(set(re.findall(r'meta1-(\d{8})\.json', get(BASE + folder).decode())), reverse=True)
    except Exception as e:
        print('nelze číst', folder, e); continue
    for d in names:
        try:
            t = json.loads(get(f'{BASE}{folder}meta1-{d}.json'))['data']['data']
        except Exception as e:
            print('chyba', d, e); continue
        cols = t['header'].split(','); ix = cols.index
        st = []
        for v in t['values']:
            try: lat, lon = round(float(v[ix('GEOGR2')]), 4), round(float(v[ix('GEOGR1')]), 4)
            except (TypeError, ValueError): continue
            if v[ix('WSI')]: st.append([v[ix('WSI')], v[ix('FULL_NAME')], lat, lon, round(float(v[ix('ELEVATION')] or 0))])
        out = {'zdroj': f'ČHMÚ {folder}meta1-{d}.json', 'stanice': st}
        with open('www/stanice.json', 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        print(len(st), 'stanic z', out['zdroj']); sys.exit(0)
sys.exit('Seznam stanic se nepodařilo stáhnout')
