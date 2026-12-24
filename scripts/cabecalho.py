"""Lê título, subtítulo, autores e andamento do cabeçalho de um hino.

O título e o andamento usam uma fonte codificada: as letras são reconhecidas pelo
desenho, aprendido com hinos cujos títulos já conhecemos (aprender()).
"""
import collections
import json
import re
from pathlib import Path

import pymupdf

from importar_hinos import SCORES, glyphs, shapes_of

LETRAS = Path(__file__).resolve().parent / 'letras_titulo.json'


def linhas(data):
    """Linhas de texto acima da primeira pauta: (y, x, tamanho, fonte, [(código, desenho, x0, x1)])."""
    with pymupdf.open(stream=data, filetype='pdf') as document:
        page = document[0]
        desenhos = {(round(g.x), round(g.y)): g.shape for g in glyphs(page)}
        topo = min(s['top'] for s in shapes_of(page)[0])
        for block in page.get_text('rawdict')['blocks']:
            for line in block.get('lines', []):
                for span in line['spans']:
                    y = span['origin'][1]
                    if y >= topo or 'Minion' in span['font']:
                        continue
                    chars = [(c['c'], desenhos.get((round(c['origin'][0]), round(c['origin'][1]))),
                              c['bbox'][0], c['bbox'][2]) for c in span['chars']]
                    yield y, span['origin'][0], span['size'], span['font'], chars


def partes(data):
    titulo, sub, autores, tempo = [], [], [], []
    for y, x, size, font, chars in linhas(data):
        if 'Times' in font and size > 5.6:
            autores.append((y, x, ''.join(c[0] for c in chars)))
        elif size > 15:
            titulo.append((y, x, chars))
        elif 6.5 < size < 8:
            sub.append((y, x, chars))
        elif 5.5 < size < 6.3 and x < 90:
            tempo.append((y, x, chars))
    junta = lambda rows: [c for _, _, chars in sorted(rows, key=lambda r: (round(r[0] / 3), r[1]))
                          for c in chars + [(' ', None, 0, 0)]]
    andamento_ = junta(tempo)
    # A primeira cifra fica na mesma altura: o andamento acaba no primeiro vão grande.
    for i in range(1, len(andamento_)):
        if andamento_[i][1] and andamento_[i][2] - andamento_[i - 1][2] > 8:
            andamento_ = andamento_[:i]
            break
    return junta(titulo), junta(sub), autores, andamento_


def aprender(conhecidos):
    """conhecidos: [(data, título, subtítulo, semínimas impressas ou None)]."""
    votos = collections.defaultdict(collections.Counter)
    lidos = [(partes(data), titulo, subtitulo, bpm) for data, titulo, subtitulo, bpm in conhecidos]
    for (t, s, _, _), titulo, subtitulo, bpm in lidos:
        for chars, texto, caixa in ((t, titulo, str.upper), (s, subtitulo, str)):
            desenhos = [c[1] for c in chars if c[1]]
            certo = caixa(texto) if texto else ''
            # O espaço também pode ter um "desenho" próprio: aceita os dois alinhamentos.
            if caixa is str:
                desenhos = desenhos[1:-1]  # parênteses
            if len(desenhos) != len(certo):
                certo = certo.replace(' ', '')
            if len(desenhos) == len(certo):
                for d, letra in zip(desenhos, certo):
                    votos[d][letra] += 1
    # O desenho do espaço já é conhecido pelos títulos; o número pode terminar com um.
    espacos = {d for d, v in votos.items() if v.most_common(1)[0][0] == ' '}
    # A linha do andamento é "? = 100": o segundo desenho é o espaço da fonte.
    segundos = collections.Counter(t_[3][1][1] for t_, *_ in lidos if len(t_[3]) > 1 and t_[3][1][1])
    espaco = segundos.most_common(1)[0][0]
    espacos.add(espaco)
    votos[espaco] = collections.Counter({' ': 1})
    for (_, _, _, andamento_), titulo, subtitulo, bpm in lidos:
        if bpm:
            desenhos = [c[1] for c in andamento_ if c[1] and c[1] not in espacos]
            for d, digito in zip(desenhos[-len(str(bpm)):], str(bpm)):
                votos[d][digito] += 1
    mapa = {d: v.most_common(1)[0][0] for d, v in votos.items()}
    LETRAS.write_text(json.dumps(mapa, ensure_ascii=False, indent=1))
    return mapa


def texto(chars, mapa):
    """Devolve o texto; letras nunca vistas viram '?'."""
    saida = ''.join(mapa.get(c[1], '?') if c[1] else ' ' for c in chars)
    return ' '.join(saida.split())


def andamento(chars, mapa):
    visiveis = [c[1] for c in chars if c[1] and mapa.get(c[1]) != ' ']
    digitos = ''
    while visiveis and mapa.get(visiveis[-1], '').isdigit():
        digitos = mapa[visiveis.pop()] + digitos
    if not digitos:
        return None, False
    # Antes do número há dois desenhos; a semínima pontuada tem um terceiro (o ponto).
    return int(digitos), len(visiveis) > 2


def creditos(autores, original):
    def limpo(lado):
        s = ' '.join(t.strip() for _, _, t in sorted(lado))
        s = re.sub(r'\(\s*(\d{4})\s*[-–]\s*(\d{4})?\s*\)', lambda m: f'({m[1]}–{m[2] or ""})', s)
        return ' '.join(s.split())

    letra = limpo([a for a in autores if a[1] < 180])
    musica = limpo([a for a in autores if a[1] >= 180])
    if letra and letra == musica:
        partes_ = [f'Letra e música: {letra}']
    else:
        partes_ = [f'Letra: {letra}' if letra else '', f'Música: {musica}' if musica else '']
    if original:
        partes_.append(f'Original: {original}')
    return ' · '.join(p for p in partes_ if p)


# Palavras que continuam com maiúscula quando o título deixa de ser todo em caixa alta.
NOMES = {p.lower(): p for p in (
    'Deus Jesus Cristo Senhor Salvador Rei Pai Filho Mestre Jeová Emanuel Belém Sião Jordão Calvário '
    'Te Tu Teu Tua Teus Tuas Ti Ele Seu Sua Seus Suas Céu Céus Escola Sabatina Abraão Israel Natal').split()}


def maiusculas():
    return NOMES


def capitalizar(titulo, nomes):
    def palavra(p):
        baixa = p.lower()
        return '-'.join(nomes.get(x, x) for x in baixa.split('-'))

    saida = ' '.join(re.sub(r'[\wÀ-ÿ’-]+', lambda m: palavra(m[0]), w) for w in titulo.split())
    saida = re.sub(r'\bsanto espírito\b', 'Santo Espírito', saida)
    return saida[:1].upper() + saida[1:]
