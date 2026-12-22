// Score editor: create and edit scores, then save them as JSON files in dist/scores.
import {load, toJson, retime, validate, spellMidi, parsePitch, pitchText, arrange, lines, toAbc,
  measureOf, measureNumber, keyAccidentals, KEYS, VOICE_NAMES, TICKS} from './score.js?v=208'

const LAYOUTS = {
  melodia: {name: 'Melodia (uma pauta)', staves: [{clef: 'treble', voices: ['S']}]},
  hino: {name: 'Hino a 4 vozes (duas pautas)', staves: [{clef: 'treble', voices: ['S','A']}, {clef: 'bass', voices: ['T','B']}]},
  piano: {name: 'Piano (mão direita e esquerda)', staves: [{clef: 'treble', voices: ['R']}, {clef: 'bass', voices: ['L']}]}
}
const DURATIONS = [[48,'Semibreve','𝅝'],[24,'Mínima','𝅗𝅥'],[12,'Semínima','♩'],[6,'Colcheia','♪'],[3,'Semicolcheia','𝅘𝅥𝅯']]
const METERS = ['2/4','3/4','4/4','2/2','3/8','6/8','9/8','12/8']
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'partitura'

let root, s, voice, sel = 0, verse = 0, opts, dirHandle = null, groups = [], inputDuration = 12

function blank() {
  return {title: 'Nova partitura', key: 'C', meter: '4/4', tempo: 90, pickup: 0,
    staves: LAYOUTS.melodia.staves, melody: 'S', voices: {S: Array(4).fill('r:48')}, chords: [], lyrics: []}
}
function layoutOf(json) {
  const v = json.staves.flatMap(st => st.voices).join('')
  return v === 'SATB' ? 'hino' : v === 'RL' ? 'piano' : 'melodia'
}

export function open(json, options) {
  opts = options
  const source = structuredClone(json ?? blank())
  source.lyrics ??= []
  s = load(source); s.source = source
  voice = s.melody; sel = 0; verse = 0
  build()
  draw()
}

// ---- Layout ---------------------------------------------------------------
function build() {
  root?.remove()
  root = document.createElement('section')
  root.id = 'editor'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-label', 'Editor de partitura')
  root.innerHTML = `
  <header>
    <h2>Editor de partitura</h2>
    <div class="ed-actions">
      <button id="ed-import">Abrir arquivo</button>
      <button id="ed-download">Baixar arquivo</button>
      <button id="ed-folder" title="Grava em dist/scores no seu projeto (Chrome e Edge)">Salvar no projeto</button>
      <button id="ed-use" class="primary">Usar no MusicLab</button>
      <button id="ed-close" aria-label="Fechar editor">×</button>
      <input type="file" id="ed-file" accept=".json,application/json" hidden>
    </div>
  </header>
  <div class="ed-meta">
    <label>Título <input id="ed-title"></label>
    <label>Número <input id="ed-number" type="number" min="1" style="width:5em"></label>
    <label>Livro <input id="ed-book" placeholder="Louvores ao Rei"></label>
    <label class="wide">Créditos <input id="ed-credits"></label>
    <label>Tom <select id="ed-key"></select></label>
    <label>Compasso <select id="ed-meter"></select></label>
    <label>Anacruse <select id="ed-pickup"></select></label>
    <label>Andamento <input id="ed-tempo" type="number" min="40" max="200" style="width:5em"> BPM</label>
    <label>Pautas <select id="ed-layout"></select></label>
  </div>
  <div class="ed-tools" role="toolbar" aria-label="Nota selecionada">
    <label>Voz <select id="ed-voice"></select></label>
    <span class="ed-group" aria-label="Altura">
      <button data-act="down" title="Meio tom abaixo (↓)">↓</button>
      <button data-act="up" title="Meio tom acima (↑)">↑</button>
      <button data-act="octdown" title="Oitava abaixo (Shift+↓)">8↓</button>
      <button data-act="octup" title="Oitava acima (Shift+↑)">8↑</button>
    </span>
    <span class="ed-group" aria-label="Acidente">
      <button data-acc="" title="Natural">♮</button><button data-acc="#" title="Sustenido">♯</button><button data-acc="b" title="Bemol">♭</button><button data-acc="##" title="Dobrado sustenido">𝄪</button><button data-acc="bb" title="Dobrado bemol">𝄫</button>
    </span>
    <span class="ed-group" aria-label="Duração" id="ed-durations"></span>
    <span class="ed-group">
      <button data-act="dot" title="Ponto de aumento (.)">•</button>
      <button data-act="rest" title="Nota ou pausa (R)">Pausa</button>
      <button data-act="tie" title="Ligadura com a próxima (L)">Ligar</button>
    </span>
    <span class="ed-group">
      <button data-act="insert" title="Inserir nota depois (Enter)">+ Nota</button>
      <button data-act="measure" title="Inserir compasso de pausa depois">+ Compasso</button>
      <button data-act="delete" title="Apagar (Delete)">Apagar</button>
    </span>
  </div>
  <div class="ed-fields">
    <label>Cifra <input id="ed-chord" placeholder="ex.: G7, D/F#" style="width:8em"></label>
    <label>Letra <select id="ed-verse"></select> <input id="ed-lyric" placeholder="sílaba" style="width:9em"></label>
    <button id="ed-add-verse">+ Estrofe</button>
    <span id="ed-current" aria-live="polite"></span>
  </div>
  <div id="ed-staff"></div>
  <ul id="ed-problems" aria-live="polite"></ul>
  <p class="ed-help">Clique numa nota para selecionar. Teclas: ← → mudam de nota, ↑ ↓ mudam meio tom (Shift: oitava), letras A–G escolhem a nota, 1 2 4 8 6 a duração (semibreve a semicolcheia), ponto, R pausa, L ligadura, Enter insere, Delete apaga. Na letra, hífen junta sílabas (A- braão), * prolonga a sílaba anterior e ~ junta palavras na mesma nota.</p>`
  document.body.append(root)
  document.body.classList.add('editing')
  const q = id => root.querySelector('#' + id)
  q('ed-key').replaceChildren(...KEYS.flatMap(k => [new Option(k + ' maior', k), new Option(minorOf(k) + ' menor', minorOf(k) + 'm')]))
  q('ed-meter').replaceChildren(...METERS.map(m => new Option(m, m)))
  q('ed-layout').replaceChildren(...Object.entries(LAYOUTS).map(([id, l]) => new Option(l.name, id)))
  q('ed-durations').replaceChildren(...DURATIONS.map(([d, name, sym]) => {
    const b = document.createElement('button'); b.dataset.dur = d; b.title = name; b.textContent = sym; return b
  }))
  // Meta fields
  const meta = {title: 'ed-title', number: 'ed-number', book: 'ed-book', credits: 'ed-credits', tempo: 'ed-tempo'}
  for (const [k, id] of Object.entries(meta)) {
    q(id).value = s.source[k] ?? ''
    q(id).onchange = () => {
      const v = q(id).value.trim()
      if (k === 'number' || k === 'tempo') v ? s.source[k] = Number(v) : delete s.source[k]
      else v ? s.source[k] = v : delete s.source[k]
      reload()
    }
  }
  q('ed-key').value = s.source.key
  q('ed-key').onchange = () => { s.source.key = q('ed-key').value; reload() }
  q('ed-meter').value = s.source.meter
  q('ed-meter').onchange = () => { s.source.meter = q('ed-meter').value; fillPickup(); reload() }
  fillPickup()
  q('ed-pickup').onchange = () => { s.source.pickup = Number(q('ed-pickup').value); reload() }
  q('ed-layout').value = layoutOf(s.source)
  q('ed-layout').onchange = () => changeLayout(q('ed-layout').value)
  q('ed-voice').onchange = () => { voice = q('ed-voice').value; sel = 0; draw() }
  q('ed-verse').onchange = () => { verse = Number(q('ed-verse').value); draw() }
  q('ed-add-verse').onclick = () => {
    const sung = s.parsed[s.melody].filter(n => !n.rest).length
    s.source.lyrics.push(Array(sung).fill(''))
    verse = s.source.lyrics.length - 1
    reload()
  }
  q('ed-chord').onchange = () => setChord(q('ed-chord').value.trim())
  q('ed-lyric').onchange = () => setLyric(q('ed-lyric').value.trim())
  root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act))
  root.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => accidental(b.dataset.acc))
  root.querySelectorAll('[data-dur]').forEach(b => b.onclick = () => duration(Number(b.dataset.dur)))
  q('ed-close').onclick = close
  q('ed-use').onclick = () => { const json = finish(); if (json) { opts.onSave(json); close() } }
  q('ed-download').onclick = download
  q('ed-folder').onclick = saveToFolder
  q('ed-folder').hidden = !window.showDirectoryPicker
  q('ed-import').onclick = () => q('ed-file').click()
  q('ed-file').onchange = async () => {
    const file = q('ed-file').files[0]
    if (!file) return
    try { open(JSON.parse(await file.text()), opts) } catch (e) { alert('Arquivo inválido: ' + e.message) }
  }
  root.addEventListener('keydown', keys)
}
function minorOf(major) {
  const order = ['Cb','Gb','Db','Ab','Eb','Bb','F','C','G','D','A','E','B','F#','C#']
  return ['Abm','Ebm','Bbm','Fm','Cm','Gm','Dm','Am','Em','Bm','F#m','C#m','G#m','D#m','A#m'][order.indexOf(major)].replace(/m$/, '')
}
function fillPickup() {
  const q = root.querySelector('#ed-pickup')
  const [beats, unit] = s.source.meter.split('/').map(Number)
  const beat = unit === 8 && beats % 3 === 0 ? TICKS * 1.5 : TICKS * 4 / unit
  const total = beats * TICKS * 4 / unit
  const options = [new Option('Sem anacruse', 0)]
  for (let t = beat / 2; t < total; t += beat / 2) options.push(new Option((t / beat) + (t === beat ? ' tempo' : ' tempos'), t))
  q.replaceChildren(...options)
  q.value = String(s.source.pickup ?? 0)
}
function changeLayout(id) {
  const old = s.source.staves.flatMap(st => st.voices)
  const next = LAYOUTS[id].staves.flatMap(st => st.voices)
  const melody = s.source.voices[s.source.melody]
  const voices = {}
  // Keep the melody in the first voice; other voices start as rests.
  next.forEach((v, i) => {
    voices[v] = i === 0 ? melody : s.source.voices[v] ?? s.source.voices[old[i]] ?? restsLike(melody)
  })
  s.source.voices = voices
  s.source.staves = LAYOUTS[id].staves
  s.source.melody = next[0]
  voice = next[0]; sel = 0
  const src = s.source
  s = load(src); s.source = src
  draw()
}
function restsLike(tokens) {
  const total = tokens.reduce((t, k) => t + Number(k.split(':')[1].replace('~', '')), 0)
  const m = s.measureTicks, out = []
  let left = total
  if (s.pickup) { out.push('r:' + s.pickup); left -= s.pickup }
  while (left > 0) { const d = Math.min(m, left); out.push('r:' + d); left -= d }
  return out
}

// ---- Rendering ------------------------------------------------------------
function reload() {
  const json = toJson(s)
  s = load(json); s.source = json
  draw()
}
function draw() {
  const q = id => root.querySelector('#' + id)
  q('ed-voice').replaceChildren(...s.voiceOrder.map(v => new Option(VOICE_NAMES[v] ?? v, v)))
  if (!s.voiceOrder.includes(voice)) voice = s.melody
  q('ed-voice').value = voice
  q('ed-verse').replaceChildren(...(s.source.lyrics.length ? s.source.lyrics.map((_, i) => new Option((i + 1) + 'ª', i)) : [new Option('—', 0)]))
  verse = Math.min(verse, Math.max(0, s.source.lyrics.length - 1))
  q('ed-verse').value = String(verse)
  const notes = s.parsed[voice]
  sel = Math.max(0, Math.min(sel, notes.length - 1))
  let a
  try { a = arrange(s, s.source.lyrics.length ? String(verse) : 'all') } catch (e) { a = arrange({...s, lyrics: []}) }
  const {abc, map} = toAbc(a, lines(a))
  const tunes = ABCJS.renderAbc('ed-staff', abc, {add_classes: true, responsive: 'resize', staffwidth: Math.max(400, q('ed-staff').clientWidth - 30),
    formatting: {vocalfont: 'Arial 14'}, foregroundColor: 'currentColor', paddingleft: 6, paddingright: 6})
  const per = Object.fromEntries(a.voiceOrder.map(v => [v, []]))
  for (const line of tunes[0].lines) line.staff?.forEach((st, si) => st.voices.forEach((els, vi) => {
    const v = a.staves[si]?.voices[vi]
    if (v) per[v].push(...els.filter(e => e.el_type === 'note').map(e => e.abselem?.elemset?.[0]))
  }))
  groups = per
  for (const v of a.voiceOrder) per[v].forEach((g, k) => {
    if (!g) return
    g.style.cursor = 'pointer'
    g.onclick = () => { voice = v; sel = k; draw(); root.querySelector('#ed-staff').focus() }
  })
  per[voice][sel]?.classList.add('ed-selected')
  q('ed-staff').tabIndex = 0
  // Current note info
  const n = notes[sel]
  const m = n ? measureOf(s, n.t) : 0
  q('ed-current').textContent = n ? (VOICE_NAMES[voice] ?? voice) + ' · compasso ' + measureNumber(s, m) + ' · ' + (n.rest ? 'pausa' : pitchText(n)) + ' · ' + durationName(n.d) : ''
  q('ed-chord').value = n ? (s.chords.find(c => c.t === n.t)?.c ?? '') : ''
  const k = lyricIndex()
  q('ed-lyric').disabled = k < 0 || !s.source.lyrics.length
  q('ed-lyric').value = k >= 0 ? (s.source.lyrics[verse]?.[k] ?? '') : ''
  root.querySelectorAll('[data-dur]').forEach(b => b.setAttribute('aria-pressed', n && (n.d === Number(b.dataset.dur) || n.d === Number(b.dataset.dur) * 1.5)))
  const problems = validate(s)
  q('ed-problems').replaceChildren(...problems.slice(0, 8).map(p => Object.assign(document.createElement('li'), {textContent: p})))
}
function durationName(d) {
  for (const [base, name] of DURATIONS) {
    if (d === base) return name.toLowerCase()
    if (d === base * 1.5) return name.toLowerCase() + ' pontuada'
  }
  return d / 3 + ' semicolcheias'
}
function lyricIndex() {
  if (voice !== s.melody) return -1
  const notes = s.parsed[voice]
  if (!notes[sel] || notes[sel].rest) return -1
  return notes.slice(0, sel).filter(n => !n.rest).length
}

// ---- Editing --------------------------------------------------------------
const current = () => s.parsed[voice][sel]
// Keep lyrics aligned with the melody's sung notes.
function lyricsInsert(k) { for (const v of s.source.lyrics) v.splice(k, 0, '') }
function lyricsRemove(k) { for (const v of s.source.lyrics) v.splice(k, 1) }
function moveChords(from, delta) { for (const c of s.chords) if (c.t > from) c.t += delta }
function commit() {
  retime(s.parsed[voice])
  s.source.chords = s.chords
  reload()
}
function setPitch(midi, spelled) {
  const n = current()
  if (!n) return
  const p = spelled ?? spellMidi(midi, s.key)
  if (n.rest) {
    if (voice === s.melody) lyricsInsert(lyricIndexFor(sel))
    delete n.rest
  }
  Object.assign(n, p)
  commit()
}
function lyricIndexFor(i) { return s.parsed[voice].slice(0, i).filter(n => !n.rest).length }
function act(what) {
  const notes = s.parsed[voice], n = current()
  if (!n) return
  const previousMidi = notes.slice(0, sel).reverse().find(x => !x.rest)?.midi ?? defaultMidi()
  switch (what) {
    case 'up': return setPitch((n.rest ? previousMidi : n.midi) + 1)
    case 'down': return setPitch((n.rest ? previousMidi : n.midi) - 1)
    case 'octup': if (!n.rest) setPitch(n.midi + 12, {...n, oct: n.oct + 1, midi: n.midi + 12}); return
    case 'octdown': if (!n.rest) setPitch(n.midi - 12, {...n, oct: n.oct - 1, midi: n.midi - 12}); return
    case 'dot': {
      const base = DURATIONS.find(([d]) => d === n.d || d * 1.5 === n.d)
      if (!base) return
      return duration(n.d === base[0] ? base[0] * 1.5 : base[0])
    }
    case 'rest':
      if (n.rest) return setPitch(previousMidi)
      if (voice === s.melody) lyricsRemove(lyricIndexFor(sel))
      for (const k of ['letter','acc','oct','midi']) delete n[k]
      n.rest = true; n.tie = false
      return commit()
    case 'tie': if (!n.rest) { n.tie = !n.tie; commit() } return
    case 'insert': {
      // The new note takes its time from what follows, so measures stay full.
      const copy = {...n, tie: false}
      notes.splice(sel + 1, 0, copy)
      if (voice === s.melody && !copy.rest) lyricsInsert(lyricIndexFor(sel + 1))
      const last = sel + 2 >= notes.length
      consume(sel + 2, copy.d)
      if (last && voice === s.voiceOrder[0]) moveChords(n.t + n.d - 1, copy.d)
      sel++
      return commit()
    }
    case 'measure': {
      const m = measureOf(s, n.t)
      const end = notes.findIndex(x => measureOf(s, x.t) > m)
      const at = end < 0 ? notes.length : end
      // Add a measure of rests to every voice at the same place, so voices stay aligned.
      const tick = at < notes.length ? notes[at].t : s.length
      for (const v of s.voiceOrder) {
        const list = s.parsed[v]
        const i = list.findIndex(x => x.t >= tick)
        list.splice(i < 0 ? list.length : i, 0, {rest: true, d: s.measureTicks, t: 0})
        retime(list)
      }
      for (const c of s.chords) if (c.t >= tick) c.t += s.measureTicks
      sel = at
      return commit()
    }
    case 'delete': {
      // Removing a pitch leaves its rhythmic space intact in the other voices.
      if (n.rest) return
      if (voice === s.melody) lyricsRemove(lyricIndexFor(sel))
      notes[sel] = {rest: true, d: n.d, t: n.t}
      if (notes[sel - 1]) notes[sel - 1].tie = false
      return commit()
    }
  }
}
function defaultMidi() {
  const clef = s.staves.find(st => st.voices.includes(voice))?.clef
  return clef === 'bass' ? 50 : clef === 'alto' ? 60 : 67
}
function accidental(acc) {
  const n = current()
  if (!n || n.rest) return
  const p = parsePitch(n.letter + (acc || 'n') + n.oct)
  setPitch(p.midi, p)
}
// Durations keep the voice in step: a shorter note leaves a rest behind it,
// a longer note takes its time from the notes and rests that follow.
function duration(d) {
  inputDuration = d
  const notes = s.parsed[voice], n = current()
  if (!n || d === n.d) return
  const old = n.d
  n.d = d
  if (d < old) notes.splice(sel + 1, 0, ...restsFor(old - d))
  else consume(sel + 1, d - old)
  commit()
}
// Take `need` ticks from the notes starting at index i.
function consume(i, need) {
  const notes = s.parsed[voice]
  {
    while (need > 0 && i < notes.length) {
      const next = notes[i]
      if (next.d <= need) {
        need -= next.d
        if (voice === s.melody && !next.rest) lyricsRemove(lyricIndexFor(i))
        notes.splice(i, 1)
      } else {
        next.d -= need
        need = 0
        // ABC supports fractional lengths. Keep the remaining pitch and lyric.
      }
    }
  }
}
const validDuration = d => DURATIONS.some(([b]) => d === b || d === b * 1.5)
function restsFor(ticks) {
  const out = []
  for (const [b] of DURATIONS) while (ticks >= b) { out.push({rest: true, d: b, t: 0}); ticks -= b }
  if (ticks > 0) out.push({rest: true, d: ticks, t: 0})
  return out
}
function letter(L) {
  // Typing over a rest writes a note of the chosen duration, like note input in notation programs.
  if (current()?.rest && current().d > inputDuration && validDuration(inputDuration)) {
    const n = current(), rest = n.d - inputDuration
    n.d = inputDuration
    s.parsed[voice].splice(sel + 1, 0, ...restsFor(rest))
    retime(s.parsed[voice])
  }
  const n = current()
  const ref = n && !n.rest ? n.midi : s.parsed[voice].slice(0, sel).reverse().find(x => !x.rest)?.midi ?? defaultMidi()
  // Nearest octave to the previous pitch, with the key's accidental.
  const acc = keyAccidentals(s.key)[L] ?? ''
  let best = null
  for (let o = 1; o <= 7; o++) {
    const p = parsePitch(L + (acc || 'n') + o)
    if (!best || Math.abs(p.midi - ref) < Math.abs(best.midi - ref)) best = p
  }
  setPitch(best.midi, best)
  if (sel < s.parsed[voice].length - 1) { sel++; draw() }
}
function setChord(text) {
  const n = current()
  if (!n) return
  s.chords = s.chords.filter(c => c.t !== n.t)
  if (text) s.chords.push({t: n.t, c: text})
  s.chords.sort((a, b) => a.t - b.t)
  s.source.chords = s.chords
  reload()
}
function setLyric(text) {
  const k = lyricIndex()
  if (k < 0) return
  s.source.lyrics[verse][k] = text.replace(/\s+/g, '~')
  reload()
  // Move on to the next sung note, like typing lyrics under a staff.
  const notes = s.parsed[voice]
  let i = sel + 1
  while (i < notes.length && notes[i].rest) i++
  if (i < notes.length) { sel = i; draw(); root.querySelector('#ed-lyric').focus() }
}
function keys(e) {
  if (e.target.matches('input, select')) {
    if (e.key === 'Escape') e.target.blur()
    return
  }
  const notes = s.parsed[voice]
  const k = e.key
  let handled = true
  if (k === 'ArrowRight') { sel = Math.min(notes.length - 1, sel + 1); draw() }
  else if (k === 'ArrowLeft') { sel = Math.max(0, sel - 1); draw() }
  else if (k === 'ArrowUp') act(e.shiftKey ? 'octup' : 'up')
  else if (k === 'ArrowDown') act(e.shiftKey ? 'octdown' : 'down')
  else if (/^[a-gA-G]$/.test(k) && !e.metaKey && !e.ctrlKey) letter(k.toUpperCase())
  else if (k === '1') duration(48)
  else if (k === '2') duration(24)
  else if (k === '4') duration(12)
  else if (k === '8') duration(6)
  else if (k === '6') duration(3)
  else if (k === '.') act('dot')
  else if (k === 'r' || k === 'R') act('rest')
  else if (k === 'l' || k === 'L') act('tie')
  else if (k === 'Enter') act('insert')
  else if (k === 'Delete' || k === 'Backspace') act('delete')
  else if (k === 'Escape') close()
  else handled = false
  if (handled) e.preventDefault()
}

// ---- Saving ---------------------------------------------------------------
function finish() {
  const json = toJson(s)
  if (!json.id) {
    const base = slug((json.number ? json.number + '-' : '') + json.title)
    let id = base, k = 2
    while (opts.catalog().some(c => c.id === id)) id = base + '-' + k++
    json.id = id
  }
  const problems = validate(s)
  if (problems.length && !confirm('A partitura tem avisos:\n\n' + problems.slice(0, 6).join('\n') + '\n\nContinuar mesmo assim?')) return null
  s.source.id = json.id
  return json
}
function serialize(json) { return JSON.stringify(json, null, 1) + '\n' }
function download() {
  const json = finish()
  if (!json) return
  const url = URL.createObjectURL(new Blob([serialize(json)], {type: 'application/json'}))
  const a = Object.assign(document.createElement('a'), {href: url, download: json.id + '.json'})
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  status('Arquivo ' + json.id + '.json baixado. Coloque-o em dist/scores e adicione-o ao index.json.')
}
async function saveToFolder() {
  const json = finish()
  if (!json) return
  try {
    if (!dirHandle) {
      dirHandle = await showDirectoryPicker({id: 'musiclab-scores', mode: 'readwrite'})
    }
    if (dirHandle.name !== 'scores') {
      try { dirHandle = await dirHandle.getDirectoryHandle('scores') }
      catch { try { dirHandle = await (await dirHandle.getDirectoryHandle('dist')).getDirectoryHandle('scores') } catch {} }
    }
    if (dirHandle.name !== 'scores') { status('Escolha a pasta dist/scores do MusicLab.'); dirHandle = null; return }
    await writeFile(dirHandle, json.id + '.json', serialize(json))
    // Update the catalog
    let index = []
    try { index = JSON.parse(await (await (await dirHandle.getFileHandle('index.json')).getFile()).text()) } catch {}
    const title = (json.number ? json.number + ' · ' : '') + json.title + (json.book ? ' · ' + json.book : '')
    const entry = index.find(e => e.id === json.id)
    if (entry) entry.title = title
    else index.push({id: json.id, title})
    await writeFile(dirHandle, 'index.json', JSON.stringify(index, null, 1) + '\n')
    status('Salvo em dist/scores/' + json.id + '.json. Faça commit para publicar.')
    opts.onSave(json)
  } catch (e) {
    if (e.name !== 'AbortError') status('Não foi possível salvar: ' + e.message)
  }
}
async function writeFile(dir, name, text) {
  const handle = await dir.getFileHandle(name, {create: true})
  const w = await handle.createWritable()
  await w.write(text)
  await w.close()
}
function status(text) { root.querySelector('#ed-current').textContent = text }
function close() {
  root?.remove(); root = null
  document.body.classList.remove('editing')
}
