import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load, validate, arrange, part, lines, toAbc, noteToken, INSTRUMENTS} from '../dist/score.js'

const read = name => JSON.parse(readFileSync(new URL('../dist/scores/' + name + '.json', import.meta.url)))
for (const entry of read('index')) {
  test(entry.title + ' — vozes, transposições e estrofes', () => {
    const score = load(read(entry.id))
    assert.deepEqual(validate(score), [])
    for (const voice of score.voiceOrder) {
      for (const instrument of Object.keys(INSTRUMENTS)) {
        const view = instrument === 'hinario' ? score : part(score, voice, instrument)
        const arranged = arrange(view)
        const passes = score.lyrics?.length || 1
        assert.equal(arranged.passes, passes)
        assert.equal(arranged.parsed[voice].length, score.parsed[voice].length * passes)
        const {abc, map} = toAbc(arranged, lines(arranged))
        assert.ok(abc.includes('K:' + view.key))
        assert.deepEqual(map[voice], arranged.parsed[voice])
        if (instrument !== 'hinario') {
          const shift = INSTRUMENTS[instrument].interval[1] + 12 * view.octave
          view.parsed[voice].forEach((note, i) => {
            if (!note.rest) assert.equal(note.midi, score.parsed[voice][i].midi + shift)
          })
        }
        if (passes > 1) {
          const second = arrange(view, '1')
          assert.equal(second.passes, 1)
          assert.equal(second.firstVerse, 2)
          assert.equal(second.parsed[voice].length, score.parsed[voice].length)
        }
      }
    }
  })
}

test('hino 1 mantém início em Ré4 e 105 BPM', () => {
  const h = load(read('hino-001'))
  assert.equal(h.key, 'D')
  assert.equal(h.tempo, 105)
  assert.deepEqual(h.parsed.S.slice(0, 4).map(n => n.midi), [62, 64, 66, 64])
  assert.equal(h.lyrics.length, 3)
})

test('partitura apenas com pausas possui notação válida', () => {
  const score = load({key:'C', meter:'4/4', staves:[{clef:'treble', voices:['S']}], voices:{S:['r:48']}})
  const a = arrange(score)
  assert.deepEqual(validate(score), [])
  assert.match(toAbc(a, lines(a)).abc, /z16/)
})

test('compassos de tamanho diferente e mudança de fórmula', () => {
  const voice = ['C4:24', 'D4:12', 'E4:24', 'F4:24', 'G4:36']
  const h = load({title: 't', key: 'C', meter: '3/4', tempo: 90, staves: [{clef: 'treble', voices: ['S']}],
    voices: {S: voice}, bars: [36, 84], meters: [{t: 36, meter: '4/4'}, {t: 84, meter: '3/4'}]})
  assert.deepEqual(validate(h), [])
  assert.equal(h.measures, 3)
  const a = arrange(h)
  const {abc} = toAbc(a, lines(a))
  assert.match(abc, /M:3\/4[\s\S]*\| \[M:4\/4\] E8 F8 \| \[M:3\/4\] G12/)
})

test('mudança de fórmula no começo de uma linha não vai dentro da voz', () => {
  const h = load({title: 't', key: 'C', meter: '4/4', tempo: 90, meters: [{t: 48, meter: '2/4'}], bars: [48],
    staves: [{clef: 'treble', voices: ['S', 'A']}], voices: {S: ['C5:48', 'C5:24'], A: ['C4:48', 'C4:24']}})
  const a = arrange(h)
  const {abc} = toAbc(a, lines(a, 1))
  assert.match(abc, /\nM:2\/4\n\[V:S\]/)
  assert.doesNotMatch(abc, /\[V:.\] \[M:/)
})

test('acorde numa voz só: desenha, transpõe inteiro e mantém o texto', () => {
  const h = load({title: 't', key: 'Bb', meter: '6/8', tempo: 90, staves: [{clef: 'treble', voices: ['R', 'R2']}],
    voices: {R: ['D4+Bb3+F3:18', 'F4:18'], R2: ['x:36']}})
  const a = arrange(h)
  assert.match(toAbc(a, lines(a)).abc, /\[DB,F,\]6/)
  assert.match(toAbc(a, lines(a)).abc, /x12/)
  assert.equal(noteToken(h.parsed.R[0]), 'D4+Bb3+F3:18')
  assert.equal(noteToken(h.parsed.R2[0]), 'x:36')
  const sax = part(h, 'R', 'saxalto')
  assert.equal(noteToken(sax.parsed.R[0]), 'B4+G4+D4:18')
  assert.deepEqual(sax.voiceOrder, ['R', 'R2'])
})
