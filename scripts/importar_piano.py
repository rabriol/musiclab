"""Lê hinos escritos para piano (acordes e introdução), como o 187.

Uso: .venv/bin/python scripts/importar_piano.py 187
"""
import json
import sys
from pathlib import Path

from importar_hinos import (DIGITS, FLAT_KEYS, HEADS, SHARP_KEYS, SCORES, align, chord_names, fetch,
                            glyphs, lyric_lines, middle_of, pitch, pymupdf, read_system, shapes_of)

VOICES = ('R', 'R2', 'L')


def piano_score(number, data, meta):
    clocks = {v: [] for v in VOICES}
    chords, verses, warnings = [], [], []
    signature = measure_ticks = None
    now = measure = 0
    for page in pymupdf.open(stream=data, filetype='pdf'):
        # Algumas cabeças de acorde são desenhadas menores: valem como as outras.
        page_glyphs = [g._replace(size=9.5) if g.shape in HEADS and 7 < g.size < 9 else g for g in glyphs(page)]
        staves, vertical, beams, curves = shapes_of(page)
        pairs = list(zip(staves[::2], staves[1::2]))
        edges = [0] + [(a[1]['bottom'] + b[0]['top']) / 2 for a, b in zip(pairs, pairs[1:])] + [1e9]
        for index, (treble, bass) in enumerate(pairs):
            treble['clef'], bass['clef'] = 'treble', 'bass'
            events, bars, accidentals, here = read_system(page_glyphs, treble, bass, vertical, beams,
                                                           edges[index], edges[index + 1])
            if signature is None:
                times = [g for g in here if g.shape in DIGITS and treble['top'] - 1 < g.y <= treble['bottom'] + 1]
                top, bottom = sorted(times, key=lambda g: g.y)
                measure_ticks = DIGITS[top.shape] * 48 // DIGITS[bottom.shape]
                first = min(g.x for g in times)
                mine = [a for a in accidentals if a.x < first - 2 and a.y < bass['top'] - 3 * bass['sp']]
                signature = (len(mine), mine[0].shape if mine else None)
                count, shape = signature
                flats = shape == '0384f1'
                key = (FLAT_KEYS if flats else SHARP_KEYS)[count]
                key_map = {c: 'b' if flats else '#' for c in ('BEADGCF' if flats else 'FCGDAEB')[:count]}
            for staff in (treble, bass):  # a armadura de cada pauta não é acidente
                near = sorted((a for a in accidentals
                               if (a.y < middle_of(treble, bass)) == (staff is treble)), key=lambda a: a.x)
                for a in near[:signature[0]]:
                    accidentals.remove(a)
            placed = []  # (x, t) do que começa neste sistema
            sung = []
            left = treble['x0']
            for right in bars:
                carried = {}
                inside = [e for e in events if left <= e['x'] < right]
                left = right
                if not inside:
                    continue
                # Um acidente vale para a pauta toda até a barra, nas duas camadas: lê em ordem.
                for e in sorted(inside, key=lambda e: e['x']):
                    staff = bass if e['staff'] == 1 else treble
                    e['names'] = [pitch(h, staff, key_map, accidentals, carried, e['staff'])[0]
                                  for h in sorted(e['heads'], key=lambda h: h['y'])]
                layers = {v: [] for v in VOICES}
                lower_layer = any(e['staff'] == 0 and e['up'] is False for e in inside)
                for e in sorted(inside, key=lambda e: e['x']):
                    if e['staff'] == 1:
                        voice = 'L'
                    elif e['up'] is False or (not e['heads'] and lower_layer):
                        voice = 'R2'
                    else:
                        voice = 'R'
                    layers[voice].append(e)
                for voice in VOICES:
                    events_of = layers[voice]
                    # Pausa de compasso inteiro.
                    if len(events_of) == 1 and events_of[0].get('block'):
                        events_of[0]['ticks'] = measure_ticks
                    if voice == 'R2' and not events_of:
                        clocks[voice].append({'t': now, 'd': measure_ticks, 'p': None, 'hidden': True})
                        continue
                    total = sum(e['ticks'] for e in events_of)
                    if total < measure_ticks and voice == 'R2':  # a segunda voz entra no meio
                        clocks[voice].append({'t': now, 'd': measure_ticks - total, 'p': None, 'hidden': True})
                        t = now + measure_ticks - total
                    else:
                        t = now
                    if total > measure_ticks or (voice != 'R2' and total != measure_ticks):
                        warnings.append(f'compasso {measure + 1}, {voice}: {total} de {measure_ticks}')
                    staff = bass if voice == 'L' else treble
                    for e in events_of:
                        names = e['names']
                        note = {'t': t, 'd': e['ticks'], 'p': '+'.join(dict.fromkeys(names)) or None,
                                'x': e['x'], 'ys': [h['y'] for h in e['heads']], 'staff': staff}
                        clocks[voice].append(note)
                        placed.append((e['x'], t))
                        if voice == 'R' and names:
                            sung.append(note)
                        t += e['ticks']
                now += measure_ticks
                measure += 1
            # Ligaduras: curva entre dois acordes iguais vizinhos.
            for voice in VOICES:
                notes = [n for n in clocks[voice] if n.get('x') is not None and n.get('staff') in (treble, bass)]
                for a, b in zip(notes, notes[1:]):
                    if a['p'] and a['p'] == b['p'] and any(
                            abs(r.x0 - a['x']) < 6 and abs(r.x1 - b['x']) < 6
                            and min(abs((r.y0 + r.y1) / 2 - y) for y in a['ys']) < 3 * a['staff']['sp'] for r in curves):
                        a['tie'] = True
            held = [i > 0 and bool(sung[i - 1].get('tie')) for i in range(len(sung))]
            centers = [n['x'] + 2 for n, h in zip(sung, held) if not h]
            rows = [align(line, centers) for line in lyric_lines(page_glyphs, treble, bass)] or [['*'] * len(centers)]
            for i, row in enumerate(rows):
                words = iter(row)
                rows[i] = ['*' if h else next(words) for h in held]
            verses.append(rows)
            for x, name in chord_names(page_glyphs, treble):
                chords.append({'t': min(placed, key=lambda p: abs(p[0] - x))[1], 'c': name})
    total = max(len(v) for v in verses)
    lyrics = [[s for system in verses for s in system[min(i, len(system) - 1)]] for i in range(total)]
    token = lambda n: (n['p'] or ('x' if n.get('hidden') else 'r')) + f':{n["d"]}' + ('~' if n.get('tie') else '')
    seen, unique = set(), []
    for c in chords:
        if c['t'] not in seen:
            seen.add(c['t'])
            unique.append(c)
    meter = {36: '6/8', 48: '4/4', 24: '2/4'}[measure_ticks]
    return {'id': f'hino-{number:03d}', 'title': meta['title'], 'number': number, 'book': 'Louvores ao Rei',
            'credits': meta['credits'], 'key': key, 'meter': meter, 'tempo': meta['tempo'], 'pickup': 0,
            'staves': [{'clef': 'treble', 'voices': ['R', 'R2']}, {'clef': 'bass', 'voices': ['L']}],
            'melody': 'R', 'voices': {v: [token(n) for n in clocks[v]] for v in VOICES},
            'chords': unique, 'lyrics': lyrics}, warnings


if __name__ == '__main__':
    number = int(sys.argv[1])
    meta = json.loads(Path(__file__).with_name('hinos_meta.json').read_text())[str(number)]
    result, warnings = piano_score(number, fetch(number), meta)
    print(*warnings, sep='\n')
    path = SCORES / f'hino-{number:03d}.json'
    path.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
    for voice, tokens in result['voices'].items():
        print(voice, ' '.join(tokens))
    print([c['t'] // 36 + 1 for c in result['chords']][:5], len(result['lyrics']))
    for verse in result['lyrics']:
        print(' '.join(verse))
