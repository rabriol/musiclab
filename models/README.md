# Modelos 3D do sax

Arquivos-fonte do sax alto usado no MusicLab, editáveis no Blender. O site usa
`dist/alto.glb`, exportado do modelo bicolor; estes arquivos não são publicados.

| Arquivo | O que é |
|---|---|
| `sax-alto-bicolor.blend` | Modelo atual: corpo dourado e chaves prateadas, com os pontos de toque (`touch_*`) usados para marcar os dedos. Origem do `dist/alto.glb`. |
| `sax-alto-prateado.blend` | Versão anterior, toda prateada. |
| `sax-pecas.blend` | Modelo original separado em peças numeradas, ponto de partida do `build.py`. |
| `build.py` | Script do Blender que monta o sax a partir de `sax-pecas.blend`: materiais, chaves de madrepérola, hastes, aros e pontos de toque. |
| `pecas.txt` | Lista das peças com tamanho e posição. |

Modelo de origem: [Saxo Low Poly](https://sketchfab.com/3d-models/saxo-low-poly-56297e11e09c4d95a626b6fb657a242d),
de JanP23, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Iluminação:
[Studio Small 08](https://polyhaven.com/a/studio_small_08), Poly Haven (CC0).
