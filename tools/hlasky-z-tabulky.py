#!/usr/bin/env python3
"""Převede tabulku hlášek (hlasky/hlasky.xlsx, list „Hlášky“) na www/hlasky.json.
Spuštění z kořene projektu:  python3 tools/hlasky-z-tabulky.py [cesta.xlsx]
Vypíše chyby v hodnotách a teploty, pro které chybí obecná záložní hláška."""
import json, sys, unicodedata
from openpyxl import load_workbook

SRC = sys.argv[1] if len(sys.argv) > 1 else 'hlasky/hlasky.xlsx'
OUT = 'www/hlasky.json'
ALLOWED = {
    'typ': {'oblékání', 'aktivita', 'varování', 'nálada'},
    'ob': {'jaro', 'léto', 'podzim', 'zima'},
    'sr': {'žádné', 'déšť', 'sníh'},
    'vi': {'klid', 'mírný', 'silný', 'vichřice'},
    'doba': {'ráno', 'den', 'večer', 'noc'},
    'den': {'všední', 'víkend'},
    'zv': {'mikuláš', 'slunovrat zimní', 'štědrý den', 'vánoce', 'silvestr', 'nový rok', 'rovnodennost jarní',
           'den země', 'den dětí', 'slunovrat letní', 'začátek prázdnin', 'první září', 'halloween'},
}
COLS = {'Text hlášky': 'text', 'Typ': 'typ', 'Roční období': 'ob', 'Teplota od (°C)': 'od', 'Teplota do (°C)': 'do',
        'Srážky': 'sr', 'Vítr': 'vi', 'Denní doba': 'doba', 'Den v týdnu': 'den', 'Zvláštní den': 'zv', 'Priorita': 'pr'}

def norm(s): return unicodedata.normalize('NFC', ' '.join(str(s).split())).strip()
def lst(v): return [norm(x).lower() for x in str(v).split(',') if norm(x)] if v not in (None, '') else []
def num(v):
    if v in (None, ''): return None
    return int(round(float(str(v).replace(',', '.').replace('−', '-'))))

ws = load_workbook(SRC, data_only=True)['Hlášky']
rows = list(ws.iter_rows(values_only=True))
hdr = [norm(h) if h else '' for h in rows[0]]
idx = {COLS[h]: i for i, h in enumerate(hdr) if h in COLS}
missing = set(COLS.values()) - set(idx)
if missing: sys.exit(f'Chybí sloupce: {missing}')

out, errs = [], []
for n, r in enumerate(rows[1:], 2):
    text = r[idx['text']]
    if not text or not norm(text): continue
    h = {'id': len(out) + 1, 'text': norm(text), 'typ': norm(r[idx['typ']] or 'nálada').lower()}
    if h['typ'] not in ALLOWED['typ']: errs.append(f'řádek {n}: neznámý typ „{h["typ"]}“')
    for k in ('ob', 'sr', 'vi', 'doba', 'den', 'zv'):
        vals = lst(r[idx[k]])
        for v in vals:
            if v not in ALLOWED[k]: errs.append(f'řádek {n}: neznámá hodnota „{v}“ ve sloupci {k}')
        if vals: h[k] = vals
    try:
        od, do = num(r[idx['od']]), num(r[idx['do']])
    except ValueError:
        errs.append(f'řádek {n}: teplota není číslo'); od = do = None
    if od is not None: h['od'] = od
    if do is not None: h['do'] = do
    if od is not None and do is not None and od > do: errs.append(f'řádek {n}: teplota od je vyšší než do')
    try: h['pr'] = int(num(r[idx['pr']]) or 1)
    except ValueError: h['pr'] = 1
    if len(h['text']) > 90: errs.append(f'řádek {n}: text má {len(h["text"])} znaků, do bubliny se nemusí vejít')
    out.append(h)

# Pokrytí: pro každou teplotu musí existovat hláška bez jiných podmínek než teploty
gaps = [t for t in range(-25, 41) if not any(
    not any(k in h for k in ('ob', 'sr', 'vi', 'doba', 'den', 'zv')) and h['pr'] < 3
    and h.get('od', -99) <= t <= h.get('do', 99) for h in out)]

with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print(f'{len(out)} hlášek → {OUT}')
for e in errs: print('POZOR', e)
print('Teploty bez obecné hlášky:', gaps or 'žádné')
