#!/usr/bin/env python3
"""Importa uma faixa de hinos de uma vez, lendo também o cabeçalho do PDF.

    .venv/bin/python scripts/importar_lote.py 51 200

Hinos já revisados (--pular) e títulos/andamentos já escritos em hinos_meta.json
são respeitados. O relatório vai para a saída; um hino que falha não para os outros.
"""
import collections
import json
import sys
import time

import pymupdf

import cabecalho as cb
import importar_hinos as imp

REVISADOS = {1, 2, 3, 4, 5, 57, 126}
CONHECIDOS = (*imp.DOTS, '250d57', '1fce10', '0adc9a', *imp.HEADS, *imp.FLAGS, *imp.RESTS, *imp.ACCIDENTALS, *imp.DIGITS)


def desconhecidos(data):
    """Símbolos musicais que o leitor não conhece, e sinais que ele ignora."""
    achados, avisos = collections.Counter(), set()
    with pymupdf.open(stream=data, filetype='pdf') as document:
        for page in document:
            staves = imp.shapes_of(page)[0]
            for g in imp.glyphs(page):
                if 11.5 < g.size < 12.5 and g.shape not in CONHECIDOS and any(
                        s['top'] - 3 * s['sp'] < g.y < s['bottom'] + 3 * s['sp'] for s in staves):
                    achados[g.shape] += 1
            text = page.get_text()
            for sinal in ('D.C.', 'D.S.', 'Fine', 'Coda'):
                if sinal in text:
                    avisos.add(sinal)
    return achados, avisos


def main(args):
    first, last = (int(a) for a in args)
    meta_file = imp.ROOT / 'scripts' / 'hinos_meta.json'
    meta = json.loads(meta_file.read_text())
    mapa = json.loads(cb.LETRAS.read_text())
    nomes = cb.maiusculas()
    index_file = imp.SCORES / 'index.json'
    index = {c['id']: c for c in json.loads(index_file.read_text())}
    relatorio = {}
    for number in range(first, last + 1):
        if number in REVISADOS:
            continue
        info = relatorio[number] = {}
        try:
            data = imp.fetch(number)
            titulo, sub, autores, tempo = cb.partes(data)
            if str(number) not in meta:
                bpm, pontuada = cb.andamento(tempo, mapa)
                if not bpm:
                    info['sem_andamento'] = True
                    bpm, pontuada = 90, False
                original = cb.texto(sub, mapa).strip('()')
                meta[str(number)] = {
                    'title': cb.capitalizar(cb.texto(titulo, mapa), nomes),
                    'tempo': int(bpm * 1.5 + .5) if pontuada else bpm,
                    'credits': cb.creditos(autores, original),
                }
            simbolos, sinais = desconhecidos(data)
            if simbolos:
                info['simbolos'] = dict(simbolos)
            if sinais:
                info['sinais'] = sorted(sinais)
            result, warnings = imp.score(number, data, meta[str(number)])
            info['avisos'] = warnings
            text = json.dumps(result, ensure_ascii=False, indent=1) + '\n'
            (imp.SCORES / f'hino-{number:03d}.json').write_text(text)
            index[result['id']] = {'id': result['id'], 'title': f'{number} · {result["title"]}'}
        except Exception as error:  # um hino com algo novo não pode parar o lote
            info['erro'] = f'{type(error).__name__}: {error}'[:200]
        print(number, meta.get(str(number), {}).get('title'), json.dumps(info, ensure_ascii=False), flush=True)
        time.sleep(.5)
    meta_file.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n')
    ordered = sorted(index.values(), key=lambda c: c['id'])
    index_file.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])
