"""Construit app/js/data/ciqual.js depuis la table Ciqual (ANSES, Licence Ouverte Etalab).
Usage : python3 tools/build_ciqual.py <dossier contenant alim.xml, alim_grp.xml, compo.xml>
Fichiers XML officiels : https://ciqual.anses.fr (rubrique Téléchargement)."""
import re, json, sys, os, html
d = sys.argv[1]
rd = lambda f: open(os.path.join(d, f), encoding='utf-8-sig').read()
tag = lambda blk, t: (re.search(r"<%s>\s*(.*?)\s*</%s>" % (t, t), blk, re.S) or [None, ''])[1]
sub = {}
for blk in re.findall(r"<ALIM_GRP>(.*?)</ALIM_GRP>", rd('alim_grp.xml'), re.S):
    if tag(blk, 'alim_ssgrp_code') not in ('', '000', '0000'):
        sub[tag(blk, 'alim_ssgrp_code')] = tag(blk, 'alim_ssgrp_nom_fr')
alims = {}
for blk in re.findall(r"<ALIM>(.*?)</ALIM>", rd('alim.xml'), re.S):
    s = tag(blk, 'alim_ssgrp_code')
    alims[tag(blk, 'alim_code')] = (html.unescape(tag(blk, 'alim_nom_fr')).replace('  ', ' '), s if s not in ('', '000', '0000') else tag(blk, 'alim_grp_code'))
want = {'333': 'kcal', '25000': 'prot', '31000': 'carb', '40000': 'fat', '34100': 'fib', '32000': 'sug', '10004': 'salt'}
vals = {}
for code, const, ten in re.findall(r"<alim_code>\s*(\d+)\s*</alim_code>\s*<const_code>\s*(\d+)\s*</const_code>\s*<teneur>\s*(.*?)\s*</teneur>", rd('compo.xml')):
    if const in want: vals.setdefault(code, {})[want[const]] = ten
def num(s):
    s = (s or '').strip().replace(',', '.')
    if s in ('', '-'): return None
    if s.lower() == 'traces' or s.startswith('<'): return 0
    try: return round(float(s), 1)
    except ValueError: return None
rows = []
for code, (name, grp) in alims.items():
    v = vals.get(code, {})
    if num(v.get('kcal')) is None or num(v.get('prot')) is None: continue
    rows.append([int(code), name, grp] + [num(v.get(k)) or 0 for k in ('kcal', 'prot', 'carb', 'fat', 'fib', 'sug', 'salt')])
rows.sort(key=lambda r: r[1])
out = ("/* Table Ciqual 2025 (ANSES), Licence Ouverte Etalab 2.0 - généré par tools/build_ciqual.py.\n"
       "   Ligne : [code, nom, sous-groupe, kcal, protéines, glucides, lipides, fibres, sucres, sel] pour 100 g. */\n"
       "self.K_CIQUAL = " + json.dumps({'sub': sub, 'rows': rows}, ensure_ascii=False, separators=(',', ':')) + ";\n")
open(os.path.join(os.path.dirname(__file__), '..', 'app', 'js', 'data', 'ciqual.js'), 'w').write(out)
print(len(rows), 'aliments')
