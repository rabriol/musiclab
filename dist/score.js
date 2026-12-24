// MusicLab score model.
// A score is JSON with voices written as "D4:12" tokens (pitch:ticks, quarter = 12 ticks).
// "r:12" is a rest and a trailing "~" ties the note to the next one.
// "D4+Bb3+F3:18" is a chord in one voice, highest note first (piano arrangements), and
// "x:36" is a rest that is not drawn (a second layer with nothing to play).
// Pitches are spelled explicitly (F#4, Bb3, E4); the key signature only affects display.

export const TICKS = 12 // per quarter note
const LETTERS = 'CDEFGAB'
const SEMI = {C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const ACC = {'':0,'#':1,'##':2,'b':-1,'bb':-2,'n':0}
const SHARP_ORDER = 'FCGDAEB'

export const VOICE_NAMES = {S:'Soprano',A:'Contralto',T:'Tenor',B:'Baixo',M:'Melodia',R:'Mão direita',R2:'Mão direita (2ª voz)',L:'Mão esquerda'}

export function parsePitch(text) {
  const m = /^([A-G])(##|bb|#|b|n)?(-?\d)$/.exec(text)
  if (!m) throw Error('Nota inválida: ' + text)
  const [, letter, acc = '', oct] = m
  return {letter, acc: acc === 'n' ? '' : acc, oct: Number(oct), midi: SEMI[letter] + ACC[acc] + 12 * (Number(oct) + 1)}
}
export const pitchText = p => p.letter + p.acc + p.oct
const step = p => LETTERS.indexOf(p.letter) + 7 * p.oct

// Key signatures as fifths: G = 1 sharp, F = -1.
const MAJOR = ['Cb','Gb','Db','Ab','Eb','Bb','F','C','G','D','A','E','B','F#','C#']
const MINOR = ['Abm','Ebm','Bbm','Fm','Cm','Gm','Dm','Am','Em','Bm','F#m','C#m','G#m','D#m','A#m']
export function fifths(key) {
  let i = MAJOR.indexOf(key)
  if (i < 0) i = MINOR.indexOf(key)
  if (i < 0) throw Error('Tom inválido: ' + key)
  return i - 7
}
export function keyAccidentals(key) {
  const f = fifths(key), map = {}
  for (let i = 0; i < Math.abs(f); i++) map[f > 0 ? SHARP_ORDER[i] : SHARP_ORDER[6 - i]] = f > 0 ? '#' : 'b'
  return map
}
export const KEYS = MAJOR

export function parseVoice(tokens) {
  let t = 0
  return tokens.map(token => {
    const tie = token.endsWith('~')
    const [p, d] = token.replace('~', '').split(':')
    const note = {t, d: Number(d), tie}
    if (!(note.d > 0)) throw Error('Duração inválida: ' + token)
    if (p === 'r' || p === 'x') {
      note.rest = true
      if (p === 'x') note.hidden = true
    } else {
      const [top, ...also] = p.split('+').map(parsePitch)
      Object.assign(note, top)
      if (also.length) note.also = also
    }
    t += note.d
    return note
  })
}
export const noteToken = n => (n.rest ? (n.hidden ? 'x' : 'r') : [n, ...n.also ?? []].map(pitchText).join('+')) + ':' + n.d + (n.tie ? '~' : '')

// Load a JSON score and derive everything the player needs.
export function load(json) {
  const s = structuredClone(json)
  const [beats, unit] = s.meter.split('/').map(Number)
  s.beats = beats
  s.measureTicks = beats * TICKS * 4 / unit
  s.pickup ??= 0
  // bars: ticks where each measure after the first starts, only for scores whose measures
  // are not all the same length. meters: [{t, meter}], changes of time signature.
  s.bars ??= null
  s.meters ??= []
  s.parsed = {}
  for (const [v, tokens] of Object.entries(s.voices)) s.parsed[v] = parseVoice(tokens)
  s.voiceOrder = s.staves.flatMap(st => st.voices)
  s.melody ??= s.voiceOrder[0]
  s.length = Math.max(...Object.values(s.parsed).map(notes => notes.length ? notes.at(-1).t + notes.at(-1).d : 0))
  s.measures = measureCount(s, s.length)
  s.chords ??= []
  return s
}
export function meterAt(s, t) {
  return s.meters.findLast(m => m.t <= t)?.meter ?? s.meter
}
export function measureOf(s, t) {
  if (s.bars) return s.bars.filter(start => start <= t).length
  if (s.pickup) return t < s.pickup ? 0 : 1 + Math.floor((t - s.pickup) / s.measureTicks)
  return Math.floor(t / s.measureTicks)
}
export function measureStart(s, m) {
  if (s.bars) return m === 0 ? 0 : s.bars[m - 1] ?? s.length
  if (s.pickup) return m === 0 ? 0 : s.pickup + (m - 1) * s.measureTicks
  return m * s.measureTicks
}
function measureCount(s, length) {
  return length ? measureOf(s, length - 1) + 1 : 1
}
// Printed measure number: the pickup is measure 0.
export const measureNumber = (s, m) => s.pickup ? m : m + 1

// Check that every voice fills its measures. Returns readable problems.
export function validate(s) {
  const problems = []
  for (const v of s.voiceOrder) {
    const notes = s.parsed[v]
    for (const n of notes) {
      const m = measureOf(s, n.t), end = measureStart(s, m + 1)
      if (n.tie && (n.rest || !notes[notes.indexOf(n) + 1] || notes[notes.indexOf(n) + 1].midi !== n.midi)) problems.push((VOICE_NAMES[v] ?? v) + ': ligadura sem nota de mesma altura no compasso ' + measureNumber(s, m))
      if (n.t + n.d > end) problems.push(VOICE_NAMES[v] + ': nota atravessa a barra no compasso ' + measureNumber(s, m))
    }
    const total = notes.length ? notes.at(-1).t + notes.at(-1).d : 0
    if (total !== s.length) problems.push(VOICE_NAMES[v] + ': ' + (total < s.length ? 'faltam ' : 'sobram ') + Math.abs(s.length - total) / 3 + ' semicolcheias no fim')
  }
  return problems
}

// ---- Transposition -------------------------------------------------------
// Interval as [diatonic steps, semitones].
export const INSTRUMENTS = {
  hinario:   {name:'Piano', interval:[0,0]},
  saxalto:   {name:'Sax alto em Mi♭', interval:[5,9], clef:'treble', range:[58,89], sax:true},
  saxtenor:  {name:'Sax tenor em Si♭', interval:[8,14], clef:'treble', range:[58,89], sax:true},
  clarinete: {name:'Clarinete em Si♭', interval:[1,2], clef:'treble', range:[52,84]},
  trompete:  {name:'Trompete em Si♭', interval:[1,2], clef:'treble', range:[54,84]},
  flauta:    {name:'Flauta', interval:[0,0], clef:'treble', range:[60,93]},
  violino:   {name:'Violino', interval:[0,0], clef:'treble', range:[55,93]},
  viola:     {name:'Viola de arco', interval:[0,0], clef:'alto', range:[48,81]},
  violoncelo:{name:'Violoncelo', interval:[0,0], clef:'bass', range:[36,69]},
  violao:    {name:'Violão', interval:[7,12], clef:'treble', range:[52,83], fretted:true},
  baixo:     {name:'Baixo elétrico', interval:[7,12], clef:'bass', range:[40,67], fretted:true}
}
export function transposePitch(p, [steps, semis]) {
  const st = step(p) + steps
  const letter = LETTERS[((st % 7) + 7) % 7], oct = Math.floor(st / 7)
  const natural = SEMI[letter] + 12 * (oct + 1)
  const diff = p.midi + semis - natural
  const acc = {'-2':'bb','-1':'b','0':'','1':'#','2':'##'}[diff]
  if (acc === undefined) throw Error('Transposição impossível para ' + pitchText(p))
  return {letter, acc, oct, midi: p.midi + semis}
}
export function transposeKey(key, [steps, semis]) {
  if (!steps && !semis) return key
  const minor = key.endsWith('m'), tonic = key.replace(/m$/, '')
  const p = transposePitch(parsePitch(tonic + '4'), [steps, semis])
  let name = p.letter + p.acc + (minor ? 'm' : '')
  try { fifths(name) } catch {
    // Too many accidentals: use the enharmonic key.
    const alt = transposePitch(parsePitch(tonic + '4'), [steps + (p.acc.startsWith('#') ? 1 : -1), semis])
    name = alt.letter + alt.acc + (minor ? 'm' : '')
  }
  return name
}
// The whole score as an instrument reads it: every voice stays, transposed to its key.
// The followed voice (and whoever shares its staff) moves by octaves to fit the range,
// and its staff takes the instrument's clef.
export function part(s, voice, instrumentId, octave = null) {
  const inst = INSTRUMENTS[instrumentId]
  const [steps, semis] = inst.interval
  const written = s.parsed[voice].filter(n => !n.rest)
  let best = 0
  if (octave === null) {
    let score = Infinity
    for (const k of [0, -1, 1, -2, 2]) {
      const out = written.filter(n => n.midi + semis + 12 * k < inst.range[0] || n.midi + semis + 12 * k > inst.range[1]).length
      if (out < score) { score = out; best = k }
    }
  } else best = octave
  const followed = s.staves.find(st => st.voices.includes(voice))
  // A note that would need a triple accidental is written with its neighbour's name.
  const move = (p, k) => {
    for (const extra of [0, 1, -1]) try { return transposePitch(p, [steps + 7 * k + extra, semis + 12 * k]) } catch (error) {
      if (extra === -1) throw error
    }
  }
  const parsed = Object.fromEntries(s.voiceOrder.map(v => {
    const k = followed.voices.includes(v) ? best : 0
    return [v, s.parsed[v].map(n => n.rest ? {...n}
      : {...n, ...move(n, k), ...(n.also && {also: n.also.map(p => move(p, k))}), concert: n.midi})]
  }))
  const p = {...s, key: transposeKey(s.key, [steps, semis]), parsed, octave: best, instrument: instrumentId,
    staves: s.staves.map(st => st === followed ? {...st, clef: inst.clef} : st)}
  p.outOfRange = parsed[voice].filter(n => !n.rest && (n.midi < inst.range[0] || n.midi > inst.range[1])).map(n => measureNumber(s, measureOf(s, n.t)))
  // Chords follow the instrument's written key.
  if (steps || semis) p.chords = s.chords.map(c => ({...c, c: transposeChord(c.c, [steps, semis])}))
  return p
}
export function transposeChord(chord, interval) {
  return chord.replace(/([A-G](?:#|b)?)/g, root => {
    const p = transposePitch(parsePitch(root + '4'), interval)
    return p.letter + p.acc
  })
}

// ---- Verses --------------------------------------------------------------
// The same music is repeated once per verse, one timeline.
export function arrange(s, selection = 'all') {
  const verses = s.lyrics?.length ? s.lyrics : null
  const count = verses?.length || s.verseCount || 0
  const parts = count ? (selection === 'all' ? Array.from({length: count}, (_, i) => i) : [Number(selection)]) : [0]
  const passes = parts.length, L = s.length
  const out = {...s, passes, firstVerse: parts[0] + 1, measuresPerPass: s.measures, parsed: {}}
  for (const v of Object.keys(s.parsed))
    out.parsed[v] = parts.flatMap((_, k) => s.parsed[v].map(n => ({...n, t: n.t + k * L, pass: k})))
  out.chords = parts.flatMap((_, k) => s.chords.map(c => ({...c, t: c.t + k * L})))
  if (verses) {
    const sung = s.parsed[s.melody].filter(n => !n.rest)
    out.words = parts.flatMap(i => {
      const verse = verses[i]
      if (verse.length !== sung.length) throw Error('Estrofe ' + (i + 1) + ': ' + verse.length + ' sílabas para ' + sung.length + ' notas')
      return verse
    })
  }
  out.totalMeasures = passes * s.measures
  return out
}
// Measure index inside the arranged timeline → measure inside one pass.
export function passMeasure(a, m) { return m % a.measuresPerPass }
export function arrangedMeasureStart(a, m) {
  return Math.floor(m / a.measuresPerPass) * a.length + measureStart(a, m % a.measuresPerPass)
}

// ---- ABC rendering -------------------------------------------------------
const abcClef = {treble:'treble', bass:'bass', alto:'alto'}
function abcPitch(n) {
  const base = n.oct >= 5 ? n.letter.toLowerCase() : n.letter
  return base + (n.oct > 5 ? "'".repeat(n.oct - 5) : n.oct < 4 ? ','.repeat(4 - n.oct) : '')
}
function abcLength(ticks) {
  const sixteenths = ticks / 3
  if (sixteenths === 1) return ''
  if (Number.isInteger(sixteenths)) return String(sixteenths)
  // All editor durations are multiples of half a tick. ABC needs integer fractions.
  const numerator = ticks * 2
  return numerator + '/6'
}
// Lines for display: [first measure, end measure, first tick, end tick].
// lineSize measures per line, the pickup joins the first line. With a pickup, a line
// ends before the last beats of its measure and the next line starts with them, as in
// the hymnal, so each phrase starts its own line (unless a note would be cut).
export function lines(a, lineSize = 4) {
  const result = []
  const all = a.voiceOrder.flatMap(v => a.parsed[v])
  const cuts = t => all.some(n => n.t < t && n.t + n.d > t)
  const measureAt = t => measureOfArranged(a, t)
  for (let k = 0; k < a.passes; k++) {
    const base = k * a.measuresPerPass, total = a.measuresPerPass, passEnd = (k + 1) * a.length
    let m = 0, t0 = k * a.length
    while (m < total) {
      const size = m === 0 && a.pickup ? lineSize + 1 : lineSize
      const next = Math.min(total, m + size)
      let t1 = next >= total ? passEnd : arrangedMeasureStart(a, base + next)
      if (next < total && a.pickup) {
        const shifted = t1 - a.pickup
        if (shifted > t0 && !cuts(shifted)) t1 = shifted
      }
      result.push([measureAt(t0), measureAt(t1 - 1) + 1, t0, t1])
      t0 = t1
      m = next
    }
  }
  return result
}
// Build ABC for a list of lines [[from, to), ...] of an arranged score.
// Returns {abc, map} where map lists, per voice, the notes in rendering order.
export function toAbc(a, ranges, {chords = true, lyrics = true, verses = null} = {}) {
  const keyAcc = keyAccidentals(a.key)
  const head = ['X:1', 'M:' + a.meter, 'L:1/16', 'K:' + a.key]
  const staffSpec = a.staves.map(st => st.voices.length > 1 ? '(' + st.voices.join(' ') + ')' : st.voices[0])
  head.push('%%score ' + (a.staves.length > 1 ? '{' + staffSpec.join(' | ') + '}' : staffSpec[0]))
  for (const st of a.staves) st.voices.forEach((v, i) => {
    const stem = st.voices.length > 1 ? (i === 0 ? ' stem=up' : ' stem=down') : ''
    head.push('V:' + v + ' clef=' + abcClef[st.clef] + stem)
  })
  const chordAt = new Map()
  if (chords) for (const c of a.chords) chordAt.set(c.t, c.c)
  // Chords go on the first voice (in score order) that starts a note at that tick.
  const owner = new Map()
  for (const t of chordAt.keys())
    owner.set(t, a.voiceOrder.find(v => a.parsed[v].some(n => !n.rest && n.t === t)) ?? a.melody)
  const map = Object.fromEntries(a.voiceOrder.map(v => [v, []]))
  const sung = a.parsed[a.melody].filter(n => !n.rest)
  const body = []
  const written = Object.fromEntries(a.voiceOrder.map(v => [v, a.meter]))
  for (const [from, to, t0, t1] of ranges) {
    const inLine = t0 === undefined
      ? n => { const m = measureOfArranged(a, n.t); return m >= from && m < to }
      : n => n.t >= t0 && n.t < t1
    // A line that ends inside a measure (before a phrase's pickup) has no barline.
    const midMeasure = t1 !== undefined && t1 !== arrangedMeasureStart(a, measureOfArranged(a, t1))
    // A change right at the start of a line goes on its own field line: abcjs crashes on an
    // inline [M:] that opens a line of a score with more than one voice.
    const first = a.parsed[a.voiceOrder[0]].find(inLine)
    if (first) {
      const meter = meterAt(a, first.t % a.length)
      if (a.voiceOrder.some(v => written[v] !== meter)) {
        body.push('M:' + meter)
        for (const v of a.voiceOrder) written[v] = meter
      }
    }
    for (const v of a.voiceOrder) {
      const notes = a.parsed[v].filter(inLine)
      map[v].push(...notes)
      let out = '', lastM = null, acc = {}, prev = null, tuplet = 0
      for (const n of notes) {
        const m = measureOfArranged(a, n.t)
        if (lastM !== null && m !== lastM) out += ' |'
        const meter = meterAt(a, n.t % a.length)
        const beat = meter.endsWith('/8') ? 18 : TICKS
        if (meter !== written[v]) { out += ' [M:' + meter + ']'; written[v] = meter }
        if (m !== lastM) acc = {}
        // Notes shorter than a beat share a beam inside the same beat.
        const offset = t => t - arrangedMeasureStart(a, measureOfArranged(a, t))
        const beamed = prev && m === lastM && prev.d < beat && n.d < beat && !prev.rest && !n.rest &&
          Math.floor(offset(prev.t) / beat) === Math.floor(offset(n.t) / beat)
        lastM = m
        let txt = ''
        if (chordAt.has(n.t) && owner.get(n.t) === v) txt += '"' + chordAt.get(n.t) + '"'
        const written1 = p => {
          const k = p.letter + p.oct
          const now = acc[k] ?? keyAcc[p.letter] ?? ''
          const sign = p.acc !== now ? {'#':'^','##':'^^','b':'_','bb':'__','':'='}[p.acc] : ''
          acc[k] = p.acc
          return sign + abcPitch(p)
        }
        if (n.rest) txt += n.hidden ? 'x' : 'z'
        else txt += n.also ? '[' + [n, ...n.also].map(written1).join('') + ']' : written1(n)
        // Triplets: durations that are not whole sixteenths (eighth triplet = 4 ticks)
        // are written as "(3" groups of three, at 3/2 of their real length.
        if (!tuplet && n.d % 3) { txt = '(3' + txt; tuplet = 3 }
        txt += abcLength(tuplet ? n.d * 3 / 2 : n.d) + (n.tie ? '-' : '')
        if (tuplet) tuplet--
        out += (beamed ? '' : ' ') + txt
        prev = n
      }
      body.push('[V:' + v + ']' + out + (to >= a.totalMeasures && !midMeasure ? ' |]' : midMeasure ? '' : ' |'))
      // One lyric line per verse (stacked, as in the hymnal), or the arranged words.
      const texts = verses ?? (a.words ? [a.words] : [])
      if (lyrics && texts.length && v === a.melody) {
        const first = sung.findIndex(inLine)
        const count = notes.filter(n => !n.rest).length
        if (first >= 0 && count) for (const words of texts)
          body.push('w: ' + words.slice(first, first + count).map(w => w || '*').join(' ').replaceAll('- ', '-'))
      }
    }
  }
  return {abc: head.join('\n') + '\n' + body.join('\n'), map}
}
export function measureOfArranged(a, t) {
  const pass = Math.floor(t / a.length)
  return pass * a.measuresPerPass + measureOf(a, t - pass * a.length)
}

// ---- Editing helpers -----------------------------------------------------
// Spell a MIDI pitch inside a key: notes of the scale use the key's spelling,
// other notes use sharps in sharp keys and flats in flat keys.
export function spellMidi(midi, key = 'C') {
  const acc = keyAccidentals(key), oct = Math.floor(midi / 12) - 1, pc = ((midi % 12) + 12) % 12
  for (const letter of LETTERS) {
    const a = acc[letter] ?? ''
    if ((SEMI[letter] + ACC[a] + 12) % 12 === pc) {
      const o = oct + (letter === 'C' && a === 'b' ? 1 : letter === 'B' && a === '#' ? -1 : 0)
      return parsePitch(letter + a + o)
    }
  }
  const names = fifths(key) < 0 ? ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'] : ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
  return parsePitch(names[pc] + oct)
}
// Back to JSON: tokens per voice, ready to save.
export function toJson(s) {
  const json = {...s.source}
  for (const k of ['beats','measureTicks','parsed','voiceOrder','length','measures','source']) delete json[k]
  json.voices = Object.fromEntries(Object.entries(s.parsed).map(([v, notes]) => [v, notes.map(noteToken)]))
  return json
}
export function retime(notes) {
  let t = 0
  for (const n of notes) { n.t = t; t += n.d }
  return notes
}
