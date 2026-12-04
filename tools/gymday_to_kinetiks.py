#!/usr/bin/env python3
"""Convertit un export GymDay (.zip) en fichier de séances à AJOUTER dans Kinetiks.

Usage :  python3 -I tools/gymday_to_kinetiks.py <export GymDay.zip> [fichier de sortie]

- Lit le zip directement (rien n'est extrait sur le disque).
- Garde seulement les séries validées dans GymDay (les séries prévues mais non faites sont ignorées,
  comme dans Kinetiks).
- Exercices : reliés à ceux de Kinetiks quand c'est le même mouvement (MAP ci-dessous), pour que
  l'historique serve aux charges proposées et aux records. Les autres gardent leur nom GymDay.
- Cardio (tapis) et exercices au temps (gainage) : ignorés.
- Le fichier produit ne remplace rien dans l'appli : Profil → Sauvegarde → Importer l'AJOUTE
  à l'historique du profil ouvert (une séance déjà importée n'est pas ajoutée deux fois).
"""
import datetime
import json
import re
import sys
import zipfile

# Nom GymDay -> identifiant Kinetiks (même mouvement, même matériel). Vérifié à la main le 04/12/2026.
MAP = {
    'Curl marteau avec haltères': 'curl_marteau',
    'Tirage vertical à la poulie haute prise large': 'tirage_vertical_large',
    'Rowing assis à la poulie basse': 'tirage_horiz',
    'Butterfly inversé à la machine': 'pec_deck_inverse',
    'Curl incliné avec haltères': 'curl_incline',
    'Curl alterné avec haltères': 'curl_h',
    'Curl avec haltères': 'curl_h',
    'Shrug avec haltères': 'shrug_h',
    'Curl au pupitre à la machine': 'curl_pupitre',
    'Curl à la poulie': 'curl_poulie',
    'Développé incliné avec haltères': 'dc_incline_h',
    'Écarté à la machine': 'pec_deck',
    'Développé assis avec haltères': 'dm_halteres',
    'Élévations latérales à la poulie à un bras': 'elev_lat_poulie',
    'Développé épaules à la machine': 'shoulder_press',
    'Extensions lombaires': 'extension_lombaire',
    'Squat à la barre': 'squat_barre',
    'Leg curl assis': 'leg_curl_assis',
    'Leg extensions': 'leg_ext',
    'Presse à cuisses': 'presse',
    'Abducteurs à la machine': 'abduction_machine',
    'Adducteurs à la machine': 'adduction_machine',
    'Extension des mollets debout avec haltères': 'mollets_haltere',
    'Extension des mollets assis à la machine': 'mollets_assis',
    'Extension des triceps à la poulie': 'ext_poulie',
    'Curl marteau à la poulie': 'curl_marteau_corde',
    'Tractions en pronation': 'tractions',
    'Élévations frontales à la poulie': 'elev_front_poulie',
    'Extensions couché à la barre': 'barre_front',
    'Tirage bras tendus à la poulie': 'tirage_bras_tendus',
    'Développé couché': 'dc_barre',
    'Développé couché avec haltères': 'dc_halteres',
    'Rowing barre buste penché': 'rowing_barre',
    'Rowing assis à la machine': 'rowing_machine',
    'Crunch': 'crunch',
    'Flexion latérale avec haltères': 'flexion_laterale',
    'Mountain climbers': 'mountain_climber',
    'Levée de mollets debout au poids du corps': 'mollets_pdc',
}
# « Développé assis à la machine » : épaules ou pectoraux selon le muscle principal donné par GymDay.
MACHINE_PRESS = {'Shoulders': 'shoulder_press', 'Chest': 'chest_press'}
KEEP = ('weight_and_reps', 'reps')


def slug(s):
    s = s.lower()
    for a, b in (('àâä', 'a'), ('éèêë', 'e'), ('îï', 'i'), ('ôö', 'o'), ('ùûü', 'u'), ('ç', 'c')):
        s = re.sub('[' + a + ']', b, s)
    return re.sub('[^a-z0-9]+', '_', s).strip('_')[:40]


def ex_id(ex):
    name = ex.get('name') or ''
    if name == 'Développé assis à la machine':
        prim = [m.get('name') for m in ex.get('primaryMuscleGroups') or []]
        for m in prim:
            if m in MACHINE_PRESS:
                return MACHINE_PRESS[m]
    return MAP.get(name) or 'gd_' + slug(name)


def num(v, lo, hi):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return 0
    return max(lo, min(hi, round(v, 2)))


def iso(ms):
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')


def item_from(entry, stats):
    ex = entry.get('exercise') or {}
    name = (ex.get('name') or 'Exercice')[:80]
    if ex.get('category') not in KEEP:
        stats['ignorés'].add(name)
        return None
    sets = [s for s in entry.get('workoutSessionSets') or [] if s.get('isComplete') and s.get('completedDate')]
    if not sets:
        return None
    plan = sets[0].get('workoutExerciseSet') or {}
    lo = int(plan.get('minReps') or sets[0].get('minReps') or 8)
    hi = int(plan.get('maxReps') or sets[0].get('maxReps') or max(lo, 12))
    for s in sets:
        if s.get('measurementUnit') not in (None, 'kg'):
            raise SystemExit('Unité inattendue : ' + str(s.get('measurementUnit')) + ' (' + name + ')')
    xid = ex_id(ex)
    (stats['reliés'] if not xid.startswith('gd_') else stats['gardés']).add(name)
    stats['séries'] += len(sets)
    return {
        'exId': xid, 'name': name, 'k': '', 'role': '', 'unit': 'reps',
        'sets': min(20, len(sets)), 'min': max(1, min(lo, hi)), 'max': max(lo, hi),
        'rest': int(plan.get('restTime') or 90),
        'log': [{'kg': num(s.get('weight'), 0, 600), 'reps': int(num(s.get('reps'), 0, 999)), 'done': True} for s in sets[:20]],
    }


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else 'gymday_import.json'
    with zipfile.ZipFile(src) as z:
        raw = json.loads(z.read('WorkoutSession.json').decode('utf-8'))
    stats = {'reliés': set(), 'gardés': set(), 'ignorés': set(), 'séries': 0}
    sessions = []
    for ws in sorted(raw, key=lambda s: s.get('startDate') or 0):
        if not ws.get('isComplete') or not ws.get('startDate'):
            continue
        items, letter = [], 0
        for e in sorted(ws.get('workoutSessionExercises') or [], key=lambda e: e.get('position') or 0):
            if e.get('type') == 'superset':
                group = [item_from(x, stats) for x in e.get('supersetExercises') or []]
                group = [g for g in group if g]
                if len(group) >= 2 and letter < 8:
                    for i, g in enumerate(group):
                        g['ss'] = 'ABCDEFGH'[letter]
                        if i < 2:
                            g['ssPos'] = i + 1
                    letter += 1
                items.extend(group)
            else:
                it = item_from(e, stats)
                if it:
                    items.append(it)
        if not items:
            continue
        start = ws['startDate']
        sessions.append({
            'id': 'gd-' + re.sub('[^A-Za-z0-9-]', '', ws.get('id') or str(start))[:37],
            'date': datetime.datetime.fromtimestamp(start / 1000).strftime('%Y-%m-%d'),
            'startedAt': iso(start),
            'endedAt': iso(ws['endDate']) if ws.get('endDate') else None,
            'dayName': (ws.get('name') or 'Séance').replace('\xa0', ' ')[:60],
            'note': 'Importée de GymDay',
            'items': items[:30],
        })
    data = {'app': 'kinetiks-sessions', 'source': 'GymDay', 'exportedAt': datetime.datetime.now().isoformat(), 'sessions': sessions}
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(len(sessions), 'séances,', stats['séries'], 'séries validées, du', sessions[0]['date'], 'au', sessions[-1]['date'])
    print('Reliés à Kinetiks (' + str(len(stats['reliés'])) + ') :', ', '.join(sorted(stats['reliés'])))
    print('Gardés avec leur nom GymDay (' + str(len(stats['gardés'])) + ') :', ', '.join(sorted(stats['gardés'])))
    print('Ignorés (cardio / au temps) :', ', '.join(sorted(stats['ignorés'])) or 'aucun')
    print('Fichier :', out)


if __name__ == '__main__':
    main()
