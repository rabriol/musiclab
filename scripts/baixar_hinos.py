#!/usr/bin/env python3
"""Salva os hinos do hinário como imagens PNG, para importar no MusicLab depois.

O PDF é lido só na memória e não é gravado. Cada página vira uma imagem:
hinario/001.png (e 001-p2.png quando o hino tem mais de uma página).

Uso:
    .venv/bin/python scripts/baixar_hinos.py            # todos os que faltam
    .venv/bin/python scripts/baixar_hinos.py 6 20       # só os hinos 6 a 20
"""
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import pymupdf

URL = 'https://app.sdarm.org/hymnal/pdf/lar-pt/{:03d}.pdf'
DEST = Path(__file__).resolve().parent.parent / 'hinario'
DPI = 150          # largura de ~1240 px, boa para ler as notas
PAUSE = 1.0        # segundos entre pedidos, para não sobrecarregar o site
MISSES_TO_STOP = 5  # números seguidos sem hino que indicam o fim do hinário


def fetch(number):
    """Bytes do PDF, ou None se o hino não existe."""
    request = urllib.request.Request(URL.format(number), headers={
        'Accept': 'application/pdf',
        'User-Agent': 'musiclab-hymn-import/1.0',
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = response.read()
            return data if data.startswith(b'%PDF') else None
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return None
            if error.code < 500:
                raise  # bloqueio ou erro do pedido: parar e mostrar
            last = error
        except (urllib.error.URLError, TimeoutError) as error:
            last = error
        time.sleep(5 * (attempt + 1))
    raise last


def save(number, data):
    with pymupdf.open(stream=data, filetype='pdf') as document:
        pages = list(document)
        # A primeira página por último: é ela que marca o hino como pronto.
        for index in reversed(range(len(pages))):
            suffix = '' if index == 0 else f'-p{index + 1}'
            target = DEST / f'{number:03d}{suffix}.png'
            part = target.with_suffix(f'.{os.getpid()}.part')
            part.write_bytes(pages[index].get_pixmap(dpi=DPI).tobytes('png'))
            part.replace(target)
        return len(pages)


def main(args):
    first = int(args[0]) if args else 1
    last = int(args[1]) if len(args) > 1 else 999
    DEST.mkdir(exist_ok=True)
    saved, misses, missing = 0, 0, []
    for number in range(first, last + 1):
        if (DEST / f'{number:03d}.png').exists():
            misses = 0
            continue
        data = fetch(number)
        time.sleep(PAUSE)
        if data is None:
            misses += 1
            missing.append(number)
            print(f'{number:03d}: não existe', flush=True)
            if misses >= MISSES_TO_STOP:
                del missing[-misses:]  # são os números depois do último hino
                break
            continue
        misses = 0
        pages = save(number, data)
        saved += 1
        print(f'{number:03d}: salvo ({pages} página{"s" if pages > 1 else ""})', flush=True)
    print(f'Fim: {saved} hinos novos em {DEST}')
    if missing:
        print('Números sem hino:', ', '.join(map(str, missing)))


if __name__ == '__main__':
    main(sys.argv[1:])
