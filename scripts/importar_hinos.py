#!/usr/bin/env python3
"""Importa hinos do hinário para dist/scores/.

Lê os desenhos do PDF (cabeças de nota, hastes, barras, letra e cifras) só na
memória. Título, autores e andamento vêm de scripts/hinos_meta.json.

Uso:
    .venv/bin/python scripts/importar_hinos.py 6 20
    .venv/bin/python scripts/importar_hinos.py --conferir 1 5   # compara, não grava
"""
import collections
import hashlib
import html
import json
import re
import sys
from pathlib import Path

import pymupdf

from baixar_hinos import fetch

ROOT = Path(__file__).resolve().parent.parent
SCORES = ROOT / 'dist' / 'scores'

# Símbolos da fonte musical, reconhecidos pelo desenho (o código muda a cada PDF).
HEADS = {'d7bfa1': 12, '4e8ab4': 24, '215ff9': 48}
DOTS = {'1aac77', '30d039'}
FLAGS = {'01d16c': 1, 'ad74e8': 1, 'a55494': 2}  # colcheia 1, semicolcheia 2
RESTS = {'5ffb21': 12, '64b62c': 6, 'bb228a': 24}
ACCIDENTALS = {'0384f1': 'b', 'd50caa': '#', '01b353': '', 'd49a47': 'b', '38e11a': '', '8f1abf': 'bb'}
DIGITS = {'b136a0': 4, '7c6163': 3, '3200fc': 6, 'a0efa8': 8, 'b7e560': 9,
          '85a949': 2, '877375': 1}  # fórmula de compasso
LETTERS = 'CDEFGAB'
SHARP_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']
FLAT_KEYS = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']
USE = re.compile(r'<use data-text="([^"]*)" xlink:href="#([^"]+)" transform="matrix\(([^)]*)\)"')

HELVETICA = pymupdf.Font('helv')
TRIPLET = [4.5, 5.3]  # tamanho do '3' das quiálteras; alguns hinos usam outro
Glyph = collections.namedtuple('Glyph', 'char shape x y size')


def glyphs(page):
    svg = page.get_svg_image(text_as_path=True)
    shapes = {i: hashlib.md5(d.encode()).hexdigest()[:6]
              for i, d in re.findall(r'<path id="([^"]+)" d="([^"]*)"', svg)}
    for text, ref, matrix in USE.findall(svg):
        a, _, _, _, x, y = map(float, matrix.split(','))
        yield Glyph(html.unescape(text), shapes.get(ref), x, y, abs(a))


def shapes_of(page):
    """Linhas das pautas, barras de compasso, hastes, barras de ligação e curvas."""
    horizontal, vertical, beams, curves = [], [], [], []
    for d in page.get_drawings():
        kinds = ''.join(i[0] for i in d['items'])
        r = d['rect']
        if kinds == 'l':
            if r.height < .05 and r.width > 60:
                horizontal.append((r.y0, r.x0, r.x1))
            elif r.width < .05:
                vertical.append((r.x0, r.y0, r.y1))
        elif kinds in ('re', 'lll', 'llll') and r.height < 14 and 1 < r.width < 200:
            beams.append(r)
        elif 'c' in kinds and r.height < 14 and r.width > 4:
            curves.append(r)
    ys = sorted({round(y, 1) for y, _, _ in horizontal})
    staves, i = [], 0
    while i + 4 < len(ys):
        five = ys[i:i + 5]
        gaps = [b - a for a, b in zip(five, five[1:])]
        if max(gaps) - min(gaps) < .5 and 2 < gaps[0] < 5:
            right = max(x1 for y, _, x1 in horizontal if abs(y - five[0]) < .2)
            staves.append({'x0': min(x0 for y, x0, _ in horizontal if abs(y - five[0]) < .2), 'top': five[0], 'bottom': five[4], 'sp': (five[4] - five[0]) / 4, 'right': right})
            i += 5
        else:
            i += 1
    return staves, vertical, beams, curves


class Stem:
    def __init__(self, x, y0, y1):
        self.x, self.y0, self.y1, self.heads = x, y0, y1, []


def read_system(page_glyphs, treble, bass, vertical, beams, above=0, below=1e9):
    """Notas, pausas e barras de um sistema (as duas pautas de um trecho)."""
    sp = treble['sp']
    middle = (treble['bottom'] + bass['top']) / 2
    # Entre dois sistemas, cada um fica com a sua metade do espaço.
    top, bottom = max(treble['top'] - 6 * sp, above), min(bass['bottom'] + 6 * sp, below)
    here_all = [g for g in page_glyphs if top < g.y < bottom]
    here = [g for g in here_all if g.size > 8]
    bars, stems = [], []
    for x, y0, y1 in vertical:
        if y1 < top or y0 > bottom:
            continue
        if any(abs(y0 - s['top']) < .4 and abs(y1 - s['bottom']) < .4 for s in (treble, bass)):
            bars.append(x)
        else:
            stems.append(Stem(x, y0, y1))
    bars = sorted(bars)
    bars = [x for i, x in enumerate(bars) if i == 0 or x - bars[i - 1] > 4]
    heads = [{'x': g.x, 'y': g.y, 'ticks': HEADS[g.shape], 'stems': []} for g in here if g.shape in HEADS]
    def touches(stem, head):
        return (-.6 < stem.x - head['x'] < 1.5 * sp
                and stem.y0 - .7 * sp < head['y'] < stem.y1 + .7 * sp)

    def natural_side(stem, head):
        # A haste desce pela esquerda da cabeça e sobe pela direita.
        down = stem.y1 - head['y'] > head['y'] - stem.y0
        return down == (stem.x - head['x'] < .6 * sp)

    for head in heads:
        near = [stem for stem in stems if touches(stem, head)]
        for stem in [stem for stem in near if natural_side(stem, head)] or near:
            head['stems'].append(stem)
            stem.heads.append(head)
    dots = [g for g in here if g.shape in DOTS]
    flags = [g for g in here if g.shape in FLAGS]
    events = []

    def dotted(x, y):
        return any(1 * sp < d.x - x < 3.2 * sp and abs(d.y - y) < .8 * sp
                   and not any(x + 2.5 < h['x'] < d.x and abs(d.y - h['y']) < .8 * sp for h in heads)
                   for d in dots)

    def staff_of(y):
        return 0 if y < middle else 1

    for stem in stems:
        if not stem.heads:
            continue
        ys = [h['y'] for h in stem.heads]
        up = min(ys) - stem.y0 > stem.y1 - max(ys)
        end = stem.y0 if up else stem.y1
        hooks = sum(1 for r in beams if r.x0 - .5 <= stem.x <= r.x1 + .5 and r.y0 < stem.y1 + 1 and r.y1 > stem.y0 - 1
                    and abs(beam_y(r, stem.x, end) - end) < 2.2 * sp)
        hooks = hooks or sum(FLAGS[f.shape] for f in flags if -.6 < f.x - stem.x < .8 and stem.y0 - 2 < f.y < stem.y1 + 2)
        ticks = stem.heads[0]['ticks']
        if hooks and ticks == 12:
            ticks = 12 >> hooks
        if any(dotted(h['x'], h['y']) for h in stem.heads):
            ticks = ticks * 3 // 2
        events.append({'x': min(h['x'] for h in stem.heads), 'staff': staff_of(sum(ys) / len(ys)),
                       'ticks': ticks, 'heads': stem.heads, 'up': up, 'end': end})
    # Quiálteras: o "3" pequeno vale para as três notas mais próximas dele.
    around = [g for g in page_glyphs if treble['top'] - 6 * sp < g.y < bass['bottom'] + 8 * sp]
    for mark in (g for g in around if g.char == '3' and TRIPLET[0] < g.size < TRIPLET[1] and g.x > treble['x0'] + 12):
        near = [e for e in events if e['staff'] == staff_of(mark.y) and e['ticks'] in (6, 12)
                and abs(e['end'] - mark.y) < 3.5 * sp and abs(e['x'] - mark.x) < 40]
        three = sorted(near, key=lambda e: abs(e['x'] + 2 - mark.x))[:3]
        complete = len(three) > 1 and sum(e['ticks'] for e in three) in (18, 36)
        for e in [e for e in three if complete and not e.get('triplet')]:
            e['triplet'] = True
            e['ticks'] = e['ticks'] * 2 // 3
    for head in heads:
        if not head['stems']:
            ticks = head['ticks'] * (3 if dotted(head['x'], head['y']) else 2) // 2
            events.append({'x': head['x'], 'staff': staff_of(head['y']), 'ticks': ticks, 'heads': [head], 'up': None})
    for g in here:
        if g.shape in RESTS:
            ticks = RESTS[g.shape] * (3 if dotted(g.x, g.y) else 2) // 2
            events.append({'x': g.x, 'staff': staff_of(g.y), 'ticks': ticks, 'heads': [], 'up': None, 'y': g.y,
                           'block': g.shape == 'bb228a'})
    for low in events:
        if low['up'] is not False or not any(dotted(h['x'], h['y']) for h in low['heads']):
            continue
        # Só há dúvida se a nota de cima também saiu pontuada; senão o ponto é da de baixo.
        shared = any(e['up'] and e['ticks'] in (9, 18, 36) and e['staff'] == low['staff'] and abs(e['x'] - low['x']) < 5
                     and any(abs(a['y'] - b['y']) < .5 for a in e['heads'] for b in low['heads']) for e in events)
        later = sorted((e for e in events if e['staff'] == low['staff'] and e['x'] > low['x'] + 5), key=lambda e: e['x'])
        if shared and later and all(e['up'] is False for e in later if e['x'] - later[0]['x'] < 5):
            low['ticks'] = low['ticks'] * 2 // 3
    accidentals = [g for g in here if g.shape in ACCIDENTALS]
    return events, bars, accidentals, here


def fill_measure_rests(events, bars):
    """Uma pausa de bloco sozinha na pauta vale o compasso inteiro da outra pauta."""
    edges = [0] + bars + [1e9]
    for left, right in zip(edges, edges[1:]):
        inside = [e for e in events if left <= e['x'] < right]
        for staff in (0, 1):
            mine = [e for e in inside if e['staff'] == staff]
            other = [e for e in inside if e['staff'] != staff]
            if len(mine) == 1 and mine[0].get('block') and other:
                clocks = {v: {'t': 0, 'notes': []} for v in 'UL'}
                assign([dict(e) for e in other], [], 'UL', clocks, [])
                mine[0]['ticks'] = max(c['t'] for c in clocks.values())


def side_by_side(column, event):
    """Uníssono: duas cabeças iguais lado a lado, uma com haste para cima e outra para baixo."""
    first = column[0]
    return (len(column) == 1 and event['x'] - first['x'] < 8 and bool(first['heads']) and bool(event['heads'])
            and first['up'] != event['up'] and abs(first['heads'][0]['y'] - event['heads'][0]['y']) < .5)


def middle_of(treble, bass):
    return (treble['bottom'] + bass['top']) / 2


def beam_y(rect, x, near):
    """Altura aproximada de uma barra de ligação (talvez inclinada) junto à haste."""
    if rect.height < 2.5:
        return (rect.y0 + rect.y1) / 2
    return min((rect.y0 + .8, rect.y1 - .8), key=lambda y: abs(y - near))


def assign(events, bars, voices, clocks, measures):
    """Distribui os eventos de uma pauta entre as duas vozes, coluna a coluna."""
    upper, lower = voices
    columns = []
    for e in sorted(events, key=lambda e: e['x']):
        # Pausa antes da nota vem antes no tempo; pausa à direita dela é da outra voz.
        after_rest = bool(columns) and bool(e['heads']) and not any(x['heads'] for x in columns[-1])
        near = 3 if after_rest else 5
        if columns and (e['x'] - columns[-1][0]['x'] < near or side_by_side(columns[-1], e)):
            columns[-1].append(e)
        else:
            columns.append([e])
    pending = list(bars)

    def add(voice, event, head):
        note = {'t': clocks[voice]['t'], 'd': event['ticks'], 'head': head, 'x': event['x']}
        clocks[voice]['notes'].append(note)
        clocks[voice]['t'] += event['ticks']

    while columns:
        column = columns.pop(0)
        while pending and pending[0] < column[0]['x']:
            pending.pop(0)
            measures.append(max(clocks[v]['t'] for v in voices))
        now = min(clocks[v]['t'] for v in voices)
        free = [v for v in voices if clocks[v]['t'] == now]
        notes = [e for e in column if e['heads']]
        rests = [e for e in column if not e['heads']]
        if len(free) == 1:
            want = free[0] == upper
            event = next((e for e in notes if e['up'] is want), (notes or rests)[0])
            later = [e for e in notes if e is not event and e['x'] - event['x'] > 2.5 and e['up'] is not event['up']]
            if later:
                columns.insert(0, later)
            add(free[0], event, pick(event, want))
        elif len(notes) >= 2:
            notes.sort(key=lambda e: (e['up'] is False, sum(h['y'] for h in e['heads']) / len(e['heads'])))
            add(upper, notes[0], pick(notes[0], True))
            add(lower, notes[-1], pick(notes[-1], False))
        elif notes and rests:
            high = rests[0]['y'] < notes[0]['heads'][0]['y']
            add(upper, rests[0] if high else notes[0], None if high else pick(notes[0], True))
            add(lower, notes[0] if high else rests[0], pick(notes[0], False) if high else None)
        elif notes:
            add(upper, notes[0], pick(notes[0], True))
            add(lower, notes[0], pick(notes[0], False))
        else:
            rests.sort(key=lambda e: e['y'])
            add(upper, rests[0], None)
            add(lower, rests[-1], None)
    for _ in pending:
        measures.append(max(clocks[v]['t'] for v in voices))


def pick(event, upper):
    if not event['heads']:
        return None
    return (min if upper else max)(event['heads'], key=lambda h: h['y'])


def pitch(head, staff, key_map, accidentals, carried, measure):
    bottom = 4 * 7 + 2 if staff['clef'] == 'treble' else 2 * 7 + 4  # Mi4 ou Sol2
    step = bottom + round((staff['bottom'] - head['y']) / (staff['sp'] / 2))
    letter, octave = LETTERS[step % 7], step // 7
    mine = [a for a in accidentals if .5 < head['x'] - a.x < 2.8 * staff['sp'] and abs(a.y - head['y']) < .4 * staff['sp']]
    if mine:
        carried[(measure, step)] = ACCIDENTALS[mine[-1].shape]
    accidental = carried.get((measure, step), key_map.get(letter, ''))
    if accidental == 'bb':  # o app não escreve dobrado bemol: usa a nota de mesmo som
        lower = {'C': ('B', 'b'), 'D': ('C', ''), 'E': ('D', ''), 'F': ('E', 'b'), 'G': ('F', ''), 'A': ('G', ''), 'B': ('A', '')}
        octave -= letter == 'C'
        letter, accidental = lower[letter]
    return letter + accidental + str(octave), step


def lyric_lines(page_glyphs, treble, bass):
    chars = sorted((g for g in page_glyphs if 6.2 < g.size < 8.5 and treble['bottom'] + 2 < g.y < bass['top'] - 1
                    and g.char and ord(g.char[0]) < 0x3000), key=lambda g: (g.y, g.x))
    lines = []
    for g in chars:
        if lines and g.y - lines[-1][-1].y < 2:
            lines[-1].append(g)
        else:
            lines.append([g])
    result = []
    for line in lines:
        tokens, current, last = [], None, None
        for g in sorted(line, key=lambda g: g.x):
            if g.char.isspace() or g.char == '\xa0':
                current = None
                continue
            if g.char == '-':
                if tokens and not tokens[-1][0].endswith('-'):
                    tokens[-1][0] += '-'
                current = None
                continue
            char = '’' if g.char == "'" else g.char
            width = HELVETICA.text_length(g.char, g.size)
            if current is None or g.x - last > .7 and current[0][-1] != '’':
                current = [char, g.x, g.x]
                tokens.append(current)
            else:
                current[0] += char
            last = current[2] = g.x + width
        for t in tokens:
            t[0] = t[0].replace('_', '')
        tokens = [t for t in tokens if t[0] and not re.fullmatch(r'\d\.?', t[0])]
        if tokens:
            result.append([(text, (x0 + x1) / 2) for text, x0, x1 in tokens])
    return result


def align(tokens, centers):
    """Uma sílaba por nota, na ordem; '~' junta duas na mesma nota, '*' é nota sem sílaba."""
    n, m = len(tokens), len(centers)
    if n > 2 * m:
        raise ValueError(f'{n} sílabas para {m} notas: {" ".join(t for t, _ in tokens)}')
    best = [[(1e9, None)] * (m + 1) for _ in range(n + 1)]
    best[0][0] = (0, None)
    for i in range(n + 1):
        for j in range(m + 1):
            cost = best[i][j][0]
            if j < m and cost + 6 < best[i][j + 1][0]:          # nota sem sílaba
                best[i][j + 1] = (cost + 6, (i, j, 'skip'))
            if i < n and j < m:                                  # sílaba na nota
                c = cost + abs(tokens[i][1] - centers[j])
                if c < best[i + 1][j + 1][0]:
                    best[i + 1][j + 1] = (c, (i, j, 'one'))
            if i + 1 < n and j < m and not tokens[i][0].endswith('-'):  # elisão
                c = cost + abs((tokens[i][1] + tokens[i + 1][1]) / 2 - centers[j]) + 4
                if c < best[i + 2][j + 1][0]:
                    best[i + 2][j + 1] = (c, (i, j, 'two'))
    out, i, j = [], n, m
    while i or j:
        pi, pj, kind = best[i][j][1]
        out.append('*' if kind == 'skip' else '~'.join(t for t, _ in tokens[pi:i]))
        i, j = pi, pj
    return out[::-1]


def chord_names(page_glyphs, treble):
    sp = treble['sp']
    chars = sorted((g for g in page_glyphs if treble['top'] - 4.6 * sp < g.y < treble['top'] - sp and g.char
                    and (5.3 < g.size < 6.5 and ord(g.char[0]) < 0x3000 or g.shape in ACCIDENTALS)), key=lambda g: g.x)
    chords, last = [], None
    for g in chars:
        text = ACCIDENTALS[g.shape] if g.shape in ACCIDENTALS else g.char
        if not text.strip():
            continue
        # Uma letra de A a G só continua a mesma cifra depois de uma barra.
        if last is None or g.x - last > 7 or text in LETTERS and not chords[-1][1].endswith('/'):
            chords.append([g.x, ''])
        chords[-1][1] += text
        last = g.x
    return [(x, c) for x, c in chords if re.match(r'[A-G]', c)]


def drop_fanfare(events, bars, page_glyphs, treble, bass, first_system):
    """Tira a fanfarra instrumental (quiálteras entre as frases), que não é cantada."""
    edges = [0] + bars + [1e9]
    marks = [g.x for g in page_glyphs if g.char == '3' and 3.5 < g.size < 7
             and treble['top'] - 5 * treble['sp'] < g.y < bass['top'] - treble['sp']]
    keep = list(events)
    for left, right in zip(edges, edges[1:]):
        inside = sorted((e for e in keep if e['staff'] == 0 and left < e['x'] < right), key=lambda e: e['x'])
        if inside and any(left < x < right for x in marks):
            # Fica o acorde que termina a frase e a pausa escrita acima da pauta.
            for e in inside[1:]:
                if e['heads'] or e['y'] > treble['top']:
                    keep.remove(e)
    if first_system:
        sung = min(g.x for g in page_glyphs if 6.2 < g.size < 8.5 and treble['bottom'] < g.y < bass['top'])
        start = max([x for x in bars if x < sung + 2] or [0])
        keep = [e for e in keep if e['x'] > start]
        bars = [x for x in bars if x > start]
    return keep, bars


def meters_in(here, treble):
    """Fórmulas de compasso da pauta de cima: [(x, '4/4')]."""
    middle = (treble['top'] + treble['bottom']) / 2
    digits = [g for g in here if g.shape in DIGITS and treble['top'] - 1 < g.y <= treble['bottom'] + 1]
    found = []
    for x in sorted({round(g.x / 6) for g in digits}):
        group = sorted((g for g in digits if round(g.x / 6) == x), key=lambda g: g.x)
        upper = ''.join(str(DIGITS[g.shape]) for g in group if g.y < middle + .5)
        lower = ''.join(str(DIGITS[g.shape]) for g in group if g.y >= middle + .5)
        if upper and lower:
            found.append((group[0].x, f'{upper}/{lower}'))
    return found


def convert(data, fanfare=False, skip=0):
    """Lê o PDF e devolve (partitura, avisos)."""
    document = pymupdf.open(stream=data, filetype='pdf')
    clocks = {v: {'t': 0, 'notes': []} for v in 'SATB'}
    measures, chords, verses, curves_found = [], [], [], []
    warnings = []
    signature = meter = None
    changes, systems = [], []
    for page in document:
        page_glyphs = list(glyphs(page))
        staves, vertical, beams, curves = shapes_of(page)
        pairs = list(zip(staves[::2], staves[1::2]))
        edges = [0] + [(a[1]['bottom'] + b[0]['top']) / 2 for a, b in zip(pairs, pairs[1:])] + [1e9]
        for number, (treble, bass) in enumerate(pairs):
            treble['clef'], bass['clef'] = 'treble', 'bass'
            events, bars, accidentals, here = read_system(page_glyphs, treble, bass, vertical, beams,
                                                           edges[number], edges[number + 1])
            if fanfare:
                events, bars = drop_fanfare(events, bars, page_glyphs, treble, bass, not systems)
            if signature is None:
                times = sorted((g for g in here if g.shape in DIGITS and g.y < middle_of(treble, bass)), key=lambda g: g.y)
                top_line = (treble['top'] + treble['bottom']) / 2
                number_at = lambda rows: ''.join(str(DIGITS[g.shape]) for g in sorted(rows, key=lambda g: g.x))
                upper = [g for g in times if g.y < top_line + .5]
                lower = [g for g in times if g.y >= top_line + .5]
                meter = f'{number_at(g for g in upper if g.y < treble["bottom"] + 1)}/{number_at(g for g in lower if g.y < treble["bottom"] + 1)}' if times else None
                first = min([g.x for g in times] + [e['x'] for e in events])
                mine = [a for a in accidentals if a.x < first - 2 and a.y < bass['top'] - 3 * bass['sp']]
                signature = (len(mine), mine[0].shape if mine else None)
            if skip:
                skip -= 1
                continue
            written = [(x, m) for x, m in meters_in(here, treble) if systems or x > 100 + treble['x0']]
            count = signature[0]
            for staff in (treble, bass):
                near = sorted((a for a in accidentals if (a.y < (treble['bottom'] + bass['top']) / 2) == (staff is treble)),
                              key=lambda a: a.x)
                for a in near[:count]:
                    accidentals.remove(a)
            systems.append((treble, bass, events, bars, accidentals, curves,
                            lyric_lines(page_glyphs, treble, bass), chord_names(page_glyphs, treble), written))
    count, shape = signature
    flats = shape == '0384f1'
    key = (FLAT_KEYS if flats else SHARP_KEYS)[count]
    order = 'BEADGCF' if flats else 'FCGDAEB'
    key_map = {letter: 'b' if flats else '#' for letter in order[:count]}

    carried, line_starts = {}, []
    for treble, bass, events, bars, accidentals, curves, lines, names, written in systems:
        before = {v: len(clocks[v]['notes']) for v in 'SATB'}
        fill_measure_rests(events, bars)
        times = {0: [], 1: []}
        for index, (staff, voices) in enumerate(((treble, 'SA'), (bass, 'TB'))):
            assign([e for e in events if e['staff'] == index], bars, voices, clocks, times[index])
            for v in voices:
                for note in clocks[v]['notes'][before[v]:]:
                    note['staff'] = staff
                    if note['head']:
                        # Cada barra encontrada antes abre um compasso novo (acidentes).
                        measure = sum(1 for t in measures + times[0] if t <= note['t'])
                        note['p'], note['step'] = pitch(note['head'], staff, key_map, accidentals, carried, (index, measure))
        # Em cada barra as duas pautas têm de chegar juntas; vale a que foi mais longe.
        if len(times[0]) == len(times[1]):
            for top_time, bass_time in zip(*times.values()):
                if top_time != bass_time:
                    warnings.append(f'pautas não fecham juntas na barra ({top_time} e {bass_time})')
        bar_times = times[0]
        line_starts.append(min(clocks[v]['notes'][before[v]]['t'] for v in 'SATB'))
        measures += bar_times
        soprano = [n for n in clocks['S']['notes'][before['S']:]]
        # Ligaduras de prolongamento: curva entre duas notas vizinhas de mesma altura.
        for v in 'SATB':
            notes = clocks[v]['notes'][before[v]:]
            for a, b in zip(notes, notes[1:]):
                if a['head'] and b['head'] and a['p'] == b['p'] and any(
                        abs(r.x0 - a['head']['x']) < 6 and abs(r.x1 - b['head']['x']) < 6
                        and abs((r.y0 + r.y1) / 2 - a['head']['y']) < 3 * a['staff']['sp'] for r in curves):
                    a['tie'] = True
        # A segunda nota de uma ligadura não recebe sílaba, mas ocupa uma posição ('*') na letra.
        notes = [n for n in soprano if n['head']]
        held = [i > 0 and bool(soprano[i - 1].get('tie')) for i, n in enumerate(soprano) if n['head']]
        centers = [n['x'] + 2 for n, h in zip(notes, held) if not h]
        rows = [align(line, centers) for line in lines] or [['*'] * len(centers)]
        for row_number, row in enumerate(rows):
            sung = iter(row)
            rows[row_number] = ['*' if h else next(sung) for h in held]
        verses.append(rows)
        for x, new_meter in written:  # vale a partir da primeira nota à direita
            after = [n for n in clocks['S']['notes'][before['S']:] if n['x'] > x]
            start = after[0]['t'] if after else clocks['S']['t']
            changes.append((start, new_meter))
        for x, name in names:
            columns = [n for v in 'SATB' for n in clocks[v]['notes'][before[v]:]]
            nearest = min(columns, key=lambda n: abs(n['x'] - x))
            chords.append({'t': nearest['t'], 'c': name})

    total = max(1, max(len(v) for v in verses))
    lyrics = [[s for system in verses for s in system[min(i, len(system) - 1)]] for i in range(total)]
    total_time = clocks['S']['t']
    ends = sorted({t for t in measures if 0 < t <= total_time} | {total_time})
    lengths = [b - a for a, b in zip([0] + ends, ends)]
    full_size = collections.Counter(lengths).most_common(1)[0][0]
    for start, end in zip([0] + ends, ends):
        if end - start == 2 * full_size and start + full_size in line_starts:
            ends = sorted(ends + [start + full_size])
    lengths = [b - a for a, b in zip([0] + ends, ends)]
    common = collections.Counter(lengths).most_common(1)[0][0]
    meter = meter or {48: '4/4', 36: '3/4', 24: '2/4', 54: '9/8'}[common]
    size = lambda m: int(m.split('/')[0]) * 48 // int(m.split('/')[1])
    changes = sorted({(t, m) for t, m in changes if 0 < t < total_time})
    current = lambda t: next((m for when, m in reversed(changes) if when <= t), meter)
    pickup = lengths[0] if lengths[0] < size(meter) else 0
    regular = list(range(pickup or size(meter), total_time, size(meter)))
    bars = None
    if changes or any(t not in regular for t in ends[:-1]):
        bars = ends[:-1]
        for number, (start, end) in enumerate(zip([0] + ends, ends)):
            if end - start != size(current(start)) and not (number == 0 and pickup):
                warnings.append(f'compasso {number} irregular ({(end - start) / 12:g} tempos em {current(start)})')
    lasts = {v: clocks[v]['t'] for v in 'SATB'}
    if len(set(lasts.values())) > 1:
        warnings.append(f'vozes com durações diferentes: {lasts}')
    voices = {v: [(n['p'] if n['head'] else 'r') + f':{n["d"]}' + ('~' if n.get('tie') else '')
                  for n in clocks[v]['notes']] for v in 'SATB'}
    minor = {'C': 'A', 'G': 'E', 'D': 'B', 'A': 'F#', 'E': 'C#', 'F': 'D', 'Bb': 'G', 'Eb': 'C', 'Ab': 'F'}.get(key)
    if chords and re.match(re.escape(minor or '?') + r'm(?![a-z])', chords[-1]['c']):
        key = minor + 'm'
    seen, unique = set(), []
    for c in chords:
        if c['t'] not in seen:
            seen.add(c['t'])
            unique.append(c)
    parts = {'key': key, 'meter': meter, 'pickup': pickup, 'voices': voices, 'chords': unique, 'lyrics': lyrics}
    if bars:
        parts['bars'] = bars
    if changes:
        parts['meters'] = [{'t': t, 'meter': m} for t, m in changes]
    return parts, warnings


def score(number, data, meta):
    if meta.get('piano'):  # arranjo de piano: acordes inteiros, lido à parte
        from importar_piano import piano_score
        return piano_score(number, data, meta)
    parts, warnings = convert(data, meta.get('fanfare', False), meta.get('intro', 0))
    for voice, old, new in meta.get('fix', []):
        joined = ' ' + ' '.join(parts['voices'][voice]) + ' '
        if joined.count(f' {old} ') < 1:
            raise ValueError(f'correção não encontrada em {voice}: {old}')
        parts['voices'][voice] = joined.replace(f' {old} ', f' {new} ', 1).split()
    return {'id': f'hino-{number:03d}', 'title': meta['title'], 'number': number, 'book': 'Louvores ao Rei',
            'credits': meta['credits'], 'key': parts['key'], 'meter': parts['meter'], 'tempo': meta['tempo'],
            'pickup': parts['pickup'],
            'staves': [{'clef': 'treble', 'voices': ['S', 'A']}, {'clef': 'bass', 'voices': ['T', 'B']}],
            'melody': 'S', 'voices': parts['voices'], 'chords': parts['chords'], 'lyrics': parts['lyrics'],
            **{k: parts[k] for k in ('bars', 'meters') if k in parts},
            }, warnings


def compare(number, data):
    theirs = json.loads((SCORES / f'hino-{number:03d}.json').read_text())
    mine, warnings = convert(data)
    print(f'--- hino {number}', *warnings, sep='\n  ')
    for field in ('key', 'meter', 'pickup'):
        if mine[field] != theirs.get(field, 0):
            print(f'  {field}: lido {mine[field]} / revisado {theirs.get(field)}')

    def differences(label, a, b):
        import difflib
        ops = [o for o in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes() if o[0] != 'equal']
        print(f'  {label}: {len(a)} lidos, {len(b)} revisados, {len(ops)} diferenças',
              *[f'    [{i1}] {a[i1:i2]} -> {b[j1:j2]}' for _, i1, i2, j1, j2 in ops[:5]], sep='\n')

    for v in 'SATB':
        differences(v, mine['voices'][v], theirs['voices'][v])
    differences('cifras', [f"{c['t']}:{c['c']}" for c in mine['chords']], [f"{c['t']}:{c['c']}" for c in theirs['chords']])
    for i, verse in enumerate(theirs['lyrics']):
        differences(f'letra {i + 1}', mine['lyrics'][min(i, len(mine['lyrics']) - 1)], verse)


def main(args):
    check = '--conferir' in args
    first, last = (int(a) for a in args if a != '--conferir')
    meta_file = ROOT / 'scripts' / 'hinos_meta.json'
    meta = json.loads(meta_file.read_text()) if meta_file.exists() else {}
    index_file = SCORES / 'index.json'
    index = {c['id']: c for c in json.loads(index_file.read_text())}
    for number in range(first, last + 1):
        data = fetch(number)
        if check:
            compare(number, data)
            continue
        result, warnings = score(number, data, meta[str(number)])
        text = json.dumps(result, ensure_ascii=False, indent=1) + '\n'
        (SCORES / f'hino-{number:03d}.json').write_text(text)
        index[result['id']] = {'id': result['id'], 'title': f'{number} · {result["title"]}'}
        print(f'{number:03d}: {result["title"]}', *warnings, sep='\n     ')
    if not check:
        ordered = sorted(index.values(), key=lambda c: c['id'])
        index_file.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])
