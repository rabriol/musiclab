import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load, validate, arrange, part, lines, toAbc, INSTRUMENTS} from '../dist/score.js'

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
