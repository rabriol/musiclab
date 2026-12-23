// Score player: loads JSON scores, renders them with abcjs, plays the followed voice
// and drives the sax guide with the voice the student follows.
import {load, arrange, lines, toAbc, part, INSTRUMENTS, VOICE_NAMES, measureOfArranged, passMeasure,
  measureNumber, fifths, TICKS, validate} from './score.js?v=208'

const VERSION = 305
export function start(app) {
  const {$, show, state, ranges, prepareAudio, sound, silence, audioStatus, audioError} = app
  let catalog = [], base = null, view = null, concert = null, a = null, events = []
  // d: the music once, with every verse stacked below it; toDisplay maps a played note to it.
  let d = null, toDisplay = new Map()
  let index = 0, playing = false, pending = false, ended = false, remaining = 0, audioRequest = 0
  let frame, page = '', groups = new Map(), lyricOwner = []
  let lastUnit, firstTime, scoreRequest = 0
  const ends = [], starts = []
  const local = new Map() // scores created or edited in this browser session

  // ---- Catalog --------------------------------------------------------
  async function fetchJson(url) {
    const r = await fetch(url, {cache: 'no-cache'})
    if (!r.ok) throw Error(url + ': ' + r.status)
    return r.json()
  }
  async function loadCatalog() {
    catalog = await fetchJson('scores/index.json?v=' + VERSION)
    for (const [id, json] of local) if (!catalog.some(c => c.id === id)) catalog.push({id, title: titleOf(json)})
    fillSongs()
  }
  const titleOf = j => (j.number ? j.number + ' · ' : '') + j.title + (j.book ? ' · ' + j.book : '')
  function fillSongs(selected) {
    $('song').replaceChildren(...catalog.map(c => new Option(c.title, c.id)))
    if (selected) $('song').value = selected
  }
  async function openScore(id) {
    const request = ++scoreRequest
    $('play').disabled = true
    const json = local.get(id) ?? await fetchJson('scores/' + id + '.json?v=' + VERSION)
    if (request !== scoreRequest) return
    base = load(json)
    base.source = json
    // Verses
    const verses = base.lyrics?.length ?? 0
    $('verse').replaceChildren(...(verses ? [new Option('Hino inteiro', 'all'), ...base.lyrics.map((_, i) => new Option((i + 1) + 'ª estrofe', String(i)))] : []))
    $('verse').hidden = !verses
    // Voices
    $('voice').replaceChildren(...base.voiceOrder.map(v => new Option(VOICE_NAMES[v] ?? v, v)))
    $('voice').value = base.melody
    $('voice').parentElement.hidden = base.voiceOrder.length < 2
    $('tempo').value = base.tempo ?? 90
    updateTempo()
    build()
  }

  // ---- View: voice, instrument, verse -----------------------------------
  function build(keep = false) {
    if (!base) return
    const at = keep && events[index] ? events[index].t : null
    pause()
    const voice = $('voice').value || base.melody
    const inst = $('instrument').value
    view = inst === 'hinario' ? base : part(base, voice, inst)
    const verse = $('verse').hidden ? 'all' : $('verse').value
    a = arrange(view, verse)
    concert = arrange(base, verse)
    a.follow = voice
    events = a.parsed[voice].filter(n => !n.rest)
    d = arrange({...view, lyrics: [], verseCount: 0}, 'all')
    d.verses = view.lyrics?.length ? view.lyrics : null
    toDisplay = new Map()
    for (const v of a.voiceOrder) {
      const once = d.parsed[v], L = once.length
      a.parsed[v].forEach((n, j) => toDisplay.set(n, once[j % L]))
    }
    index = at === null ? 0 : Math.max(0, events.findIndex(e => e.t + e.d > at))
    remaining = 0; ended = false; page = ''
    if (!state.scoring) return
    const info = INSTRUMENTS[inst]
    const has3d = ['violino', 'viola', 'violoncelo', 'clarinete', 'trompete', 'flauta'].includes(inst)
    // The tenor sax has the same keys and written fingerings as the alto: it uses the sax panel.
    const label = document.querySelector('#viewer > .instrument')
    label.querySelector('span').textContent = inst === 'saxtenor' ? 'Sax tenor' : 'Sax alto'
    label.querySelector('small').textContent = inst === 'saxtenor' ? 'Si♭ · mesmas chaves do alto' : 'Mi♭ · Série 480'
    document.body.classList.toggle('no-sax', inst !== 'hinario' && !info.sax && !has3d)
    document.body.classList.toggle('inst3d', has3d)
    $('other3d').hidden = !has3d
    $('inst-info').hidden = !has3d
    if (has3d) instrument3d().catch(instrumentError)
    const warn = $('range-warning')
    if (view.outOfRange?.length) {
      const bars = [...new Set(view.outOfRange)]
      warn.textContent = 'Fora da extensão do instrumento nos compassos ' + bars.join(', ')
      warn.hidden = false
    } else if (inst !== 'hinario' && view.octave) {
      warn.textContent = 'Transposto ' + (view.octave > 0 ? view.octave + ' oitava acima' : -view.octave + ' oitava abaixo') + ' para caber no instrumento'
      warn.hidden = false
    } else warn.hidden = true
    display()
    controls()
  }

  // ---- Drawing ----------------------------------------------------------
  const onlyScore = () => document.body.classList.contains('score-only')
  // With the instrument on screen, only the current line of the hymn is shown;
  // "Só partitura" shows the whole score. Narrow screens get two measures per line.
  function visibleLines() {
    const narrow = $('staff').clientWidth < (d.verses ? 740 : 580)
    const all = lines(d, narrow ? 2 : 4)
    if (onlyScore()) return all
    const m = measureOfArranged(d, toDisplay.get(events[index])?.t ?? 0)
    const current = Math.max(0, all.findIndex(([f, t]) => m >= f && m < t))
    return all.slice(current, current + 1)
  }
  // Verse being sung now (0-based), for the stacked lyrics.
  const currentVerse = () => (a.firstVerse - 1) + Math.floor(events[index].t / a.length)
  function render() {
    const ranges = visibleLines()
    const width = Math.min(1000, Math.max(420, $('staff').clientWidth)) - 20
    const key = ranges.map(r => r.join('-')).join(',') + ':' + width + (onlyScore() ? 'f' : '')
    if (key === page) return
    page = key
    const {abc, map} = toAbc(d, ranges, {verses: d.verses})
    const notation = abc.replace('\nK:', '\n%%stretchlast 1\nK:')
    const tunes = ABCJS.renderAbc('staff', notation, {responsive: 'resize', add_classes: true, staffwidth: width,
      formatting: {vocalfont: 'Arial 15'}, paddingtop: 6, paddingbottom: 9, paddingleft: 6, paddingright: 6, foregroundColor: 'currentColor'})
    // Map rendered note groups to score notes, voice by voice.
    groups = new Map()
    const perVoice = Object.fromEntries(d.voiceOrder.map(v => [v, []]))
    for (const line of tunes[0].lines) line.staff?.forEach((st, si) => st.voices.forEach((elements, vi) => {
      const v = d.staves[si]?.voices[vi]
      if (v) perVoice[v].push(...elements.filter(e => e.el_type === 'note').map(e => e.abselem?.elemset?.[0]))
    }))
    for (const v of d.voiceOrder) map[v].forEach((note, k) => { if (perVoice[v][k]) groups.set(note, perVoice[v][k]) })
    alignChords()
    for (const [note, g] of groups) {
      if (note.rest) continue
      const voice = d.voiceOrder.find(v => d.parsed[v].includes(note))
      const head = g.querySelector('.abcjs-notehead') ?? g
      const b = head.getBBox(), x = b.x + b.width / 2
      const hit = document.createElementNS(g.namespaceURI, 'rect')
      for (const [k, val] of Object.entries({x: x - 14, y: b.y - 11, width: 28, height: 31, rx: 7, class: 'halo'})) hit.setAttribute(k, val)
      g.prepend(hit)
      g.setAttribute('role', 'button')
      g.setAttribute('tabindex', '0')
      g.setAttribute('aria-label', (VOICE_NAMES[voice] ?? voice) + ', ' + note.letter + note.acc.replace('#', '♯').replace('b', '♭') + note.oct + ', ' + position(measureOfArranged(d, note.t)).toLowerCase())
      const go = () => {
        // Stay in the verse being sung: the same spot of the music, in the current pass.
        const pass = Math.floor((events[index]?.t ?? 0) / a.length)
        const resume = playing || pending
        if (voice !== a.follow) { $('voice').value = voice; build(true) }
        const at = note.t + pass * a.length
        seek(events.findIndex(e => e.t + e.d > at), resume)
      }
      g.onclick = go
      g.onkeydown = e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); go() } }
    }
  }
  // Chord symbols attached to lower voices are lifted to the chord row of the top staff.
  function alignChords() {
    const svg = $('staff').querySelector('svg')
    if (!svg) return
    const rows = new Map()
    for (const c of svg.querySelectorAll('.abcjs-chord')) {
      const line = [...c.closest('.abcjs-note')?.classList ?? []].find(k => /^abcjs-l\d+$/.test(k))
      const box = c.getBBox()
      if (!rows.has(line)) rows.set(line, [])
      rows.get(line).push([c, box])
    }
    for (const list of rows.values()) {
      const top = Math.min(...list.map(([, b]) => b.y))
      for (const [c, b] of list) if (b.y - top > 20) c.setAttribute('transform', 'translate(0 ' + (top - b.y) + ')')
    }
  }
  const position = m => {
    const k = passMeasure(a, m)
    return a.pickup && k === 0 ? 'Anacruse' : 'Compasso ' + measureNumber(a, k)
  }
  function highlight() {
    const staff = $('staff')
    staff.querySelectorAll('.current').forEach(e => e.classList.remove('current'))
    staff.querySelectorAll('.sung').forEach(e => e.classList.remove('sung'))
    const note = events[index]
    const g = groups.get(toDisplay.get(note))
    g?.classList.add('current')
    if (d.verses && note) {
      // Light the verse being sung; its syllable belongs to the melody note sounding now.
      const verse = currentVerse()
      staff.dataset.verse = verse + 1
      const words = d.verses[verse]
      const sung = d.parsed[d.melody].filter(n => !n.rest)
      const t = toDisplay.get(note).t
      let k = sung.findLastIndex(n => n.t <= t)
      while (k > 0 && (words[k] === '*' || !words[k])) k--
      groups.get(sung[k])?.querySelector('.abcjs-lyric tspan:nth-child(' + (verse + 1) + ')')?.classList.add('sung')
    } else delete staff.dataset.verse
  }
  // Violin, clarinet and trumpet in 3D are loaded only when chosen.
  let i3 = null
  function instrument3d() {
    i3 ??= import('./instruments3d.js?v=' + VERSION).then(async m => { await m.mount($('other3d')); return m })
    return i3
  }
  function instrumentError(error) {
    console.error('MusicLab: instrumento 3D', error)
    if (document.body.classList.contains('inst3d')) $('i3-tip').textContent = 'Não foi possível carregar o instrumento 3D.'
  }
  function display() {
    const note = events[index]
    if (!note) {
      render()
      highlight()
      $('progress').textContent = 'Voz sem notas'
      $('now').textContent = 'Pausas'
      $('prev').disabled = $('forward').disabled = $('restart').disabled = true
      $('play').disabled = true
      app.clearGuide()
      $('i3-note').textContent = '—'
      $('i3-title').textContent = 'Voz sem notas'
      $('i3-lines').replaceChildren()
      $('i3-tip').textContent = ''
      return
    }
    $('play').disabled = $('restart').disabled = false
    if (document.body.classList.contains('inst3d')) instrument3d().then(m => {
      if (!state.scoring || !document.body.classList.contains('inst3d') || events[index] !== note) return
      m.setInstrument($('instrument').value)
      const info = m.showNote(note.midi)
      const names = {C:'Dó',D:'Ré',E:'Mi',F:'Fá',G:'Sol',A:'Lá',B:'Si'}
      $('i3-note').innerHTML = names[note.letter] + note.acc.replace('##', '𝄪').replace('#', '♯').replace('bb', '𝄫').replace('b', '♭') + '<span>' + note.oct + '</span>'
      $('i3-title').textContent = info?.title ?? ''
      $('i3-lines').replaceChildren(...(info?.lines ?? []).map(([k, v]) => {
        const row = document.createElement('div'); row.className = 'i3-row'
        row.append(Object.assign(document.createElement('b'), {textContent: k}), Object.assign(document.createElement('span'), {textContent: v}))
        return row
      }))
      $('i3-tip').textContent = info?.tip ?? ''
    }).catch(instrumentError)
    state.flats = note.acc.includes('b') || (!note.acc && fifths(a.key) < 0)
    state.n = note.midi
    state.range = Math.max(0, ranges.findIndex(([lo, hi]) => note.midi >= lo && note.midi <= hi))
    show()
    render()
    highlight()
    const m = measureOfArranged(a, note.t)
    const stanza = base.lyrics?.length ? (a.firstVerse + Math.floor(note.t / a.length)) + 'ª estrofe · ' : ''
    const last = measureNumber(a, a.measuresPerPass - 1)
    $('progress').textContent = stanza + position(m) + (position(m) !== 'Anacruse' ? ' de ' + last : '')
    const name = note.letter + note.acc.replace('##', '𝄪').replace('#', '♯').replace('bb', '𝄫').replace('b', '♭')
    const pt = {C:'Dó',D:'Ré',E:'Mi',F:'Fá',G:'Sol',A:'Lá',B:'Si'}[note.letter] + name.slice(1)
    $('now').textContent = (a.voiceOrder.length > 1 ? (VOICE_NAMES[a.follow] ?? a.follow) + ' · ' : '') + pt + note.oct + (ended ? ' · Fim' : '')
    $('prev').disabled = index === 0
    $('forward').disabled = index === events.length - 1
  }
  function controls() {
    const label = pending ? 'Cancelar' : playing ? 'Pausar' : ended ? 'Repetir' : 'Tocar'
    $('play').innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + (pending ? 'M6 6h12v12H6z' : playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : ended ? 'M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z' : 'M7 4l13 8-13 8z') + '"/></svg>'
    $('play').setAttribute('aria-label', label)
    $('play').title = label
  }

  // ---- Playback ---------------------------------------------------------
  const tickSeconds = () => 60 / Number($('tempo').value) / TICKS
  function audibleTime() {
    const audio = app.audio()
    const stamp = audio.getOutputTimestamp?.()
    const now = audio.currentTime
    if (stamp?.performanceTime > 0 && stamp.contextTime > 0) {
      const age = (performance.now() - stamp.performanceTime) / 1000
      if (Math.abs(age) < .25) return Math.min(now, stamp.contextTime + age)
    }
    return now - (audio.outputLatency || 0) - (audio.baseLatency || 0)
  }
  function pause() {
    audioRequest++
    app.cancelAudition()
    pending = false
    audioStatus()
    if (playing) {
      const before = index
      const time = Math.max(firstTime, audibleTime())
      while (index + 1 < events.length && starts[index + 1] <= time) index++
      if (time >= ends[index] && index + 1 < events.length) index++
      remaining = Math.max(0, ends[index] - Math.max(time, starts[index])) / lastUnit
      if (index !== before) display()
    }
    playing = false
    cancelAnimationFrame(frame)
    silence()
    controls()
  }
  function tick() {
    const time = audibleTime(), previous = index
    while (index + 1 < events.length && starts[index + 1] <= time) index++
    if (previous !== index) display()
    if (index === events.length - 1 && time >= ends[index]) { pause(); ended = true; remaining = 0; controls(); display(); return }
    frame = requestAnimationFrame(tick)
  }
  async function play() {
    if (!events.length) return
    app.cancelAudition()
    const request = ++audioRequest
    pending = true
    audioStatus('Ativando áudio…')
    controls()
    try { await prepareAudio() } catch (error) {
      if (request === audioRequest) { pending = false; controls(); audioError(error) }
      return
    }
    if (request !== audioRequest) return
    pending = false
    audioStatus()
    silence()
    if (ended) { index = 0; remaining = 0; ended = false }
    playing = true
    lastUnit = tickSeconds()
    const audio = app.audio()
    firstTime = audio.currentTime + .05
    const note = events[index]
    const from = note.t + (remaining ? note.d - remaining : 0)
    // Only the followed voice sounds, at its real pitch.
    const voices = [a.follow]
    const level = 1
    for (const v of voices) for (const n of concert.parsed[v]) {
      if (n.rest || n.t + n.d <= from) continue
      // Tied notes sound as one.
      const previous = concert.parsed[v][concert.parsed[v].indexOf(n) - 1]
      if (previous?.tie && previous.midi === n.midi && n.t > from) continue
      let d = n.d, k = concert.parsed[v].indexOf(n)
      while (concert.parsed[v][k]?.tie && concert.parsed[v][k + 1]?.midi === n.midi) d += concert.parsed[v][++k].d
      const start = Math.max(n.t, from)
      sound(n.midi, firstTime + (start - from) * lastUnit, (n.t + d - start) * lastUnit, level)
    }
    ends.length = starts.length = events.length
    for (let j = index; j < events.length; j++) {
      starts[j] = firstTime + (events[j].t - from) * lastUnit
      ends[j] = firstTime + (events[j].t + events[j].d - from) * lastUnit
    }
    remaining = 0
    display()
    controls()
    frame = requestAnimationFrame(tick)
  }
  function seek(j, resume = playing || pending) {
    if (!events.length) return
    if (j < 0) j = 0
    pause(); index = Math.min(j, events.length - 1); remaining = 0; ended = false
    if (resume) play()
    else { display(); controls() }
  }
  app.leaveHooks.pause = pause
  app.leaveHooks.sounding = () => state.scoring && events[index] ? (events[index].concert ?? events[index].midi) : null

  // ---- Controls ---------------------------------------------------------
  $('play').onclick = () => playing || pending ? pause() : play()
  $('restart').onclick = () => seek(0)
  $('prev').onclick = () => seek(index - 1)
  $('forward').onclick = () => seek(index + 1)
  $('verse').onchange = () => { const resume = playing || pending; build(); if (resume) play() }
  const rebuild = () => { const resume = playing || pending; build(true); if (resume) play() }
  $('voice').onchange = rebuild
  $('instrument').replaceChildren(...Object.entries(INSTRUMENTS).map(([id, i]) => new Option(i.name, id)))
  $('instrument').onchange = rebuild
  $('song').onchange = async () => { pause(); try { await openScore($('song').value) } catch (error) { console.error(error); $('play').disabled = !events.length; audioStatus('Não foi possível carregar a partitura.') } }
  function updateTempo() {
    const tempo = $('tempo'), value = Number(tempo.value)
    $('bpm').textContent = value + ' BPM'
    $('tempo-down').disabled = value <= Number(tempo.min)
    $('tempo-up').disabled = value >= Number(tempo.max)
  }
  function changeTempo(delta) {
    const tempo = $('tempo'), previous = Number(tempo.value)
    tempo.value = String(Math.min(Number(tempo.max), Math.max(Number(tempo.min), previous + delta)))
    if (Number(tempo.value) !== previous) tempo.oninput()
  }
  $('tempo').oninput = () => { updateTempo(); if (playing) { pause(); play() } }
  $('tempo-down').onclick = () => changeTempo(-1)
  $('tempo-up').onclick = () => changeTempo(1)
  // Score-only view: the whole score without the instrument (button and key P).
  let scoreOnly = false
  try { scoreOnly = localStorage.getItem('musiclab-score-layout') === 'full' } catch {}
  // In score-only view no instrument is shown, so Hinário is the only choice;
  // the instrument picked before comes back when the view is turned off.
  let instrumentBefore = null
  function applyLayout() {
    document.body.classList.toggle('score-only', scoreOnly)
    $('score-only-toggle').setAttribute('aria-pressed', String(scoreOnly))
    const select = $('instrument')
    for (const o of select.options) o.disabled = scoreOnly && o.value !== 'hinario'
    select.title = scoreOnly ? 'Em Só partitura, a partitura fica como no hinário' : ''
    if (scoreOnly && select.value !== 'hinario') { instrumentBefore = select.value; select.value = 'hinario'; return true }
    if (!scoreOnly && instrumentBefore) { select.value = instrumentBefore; instrumentBefore = null; return true }
    return false
  }
  function toggleScoreOnly() {
    scoreOnly = !scoreOnly
    try { localStorage.setItem('musiclab-score-layout', scoreOnly ? 'full' : 'above') } catch {}
    if (state.scoring && d) {
      const changed = applyLayout()
      page = ''
      if (changed) rebuild()
      else display()
    }
  }
  $('score-only-toggle').onclick = toggleScoreOnly

  // ---- Quick search by hymn number or name -------------------------------
  const find = $('find'), list = $('find-list')
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const numberOf = c => (c.title.match(/^(\d+) ·/) ?? [])[1]
  let matches = [], active = -1
  function search(q) {
    q = plain(q.trim())
    if (!q) return []
    const scored = []
    for (const c of catalog) {
      const n = numberOf(c), title = plain(c.title)
      let rank = null
      if (/^\d+$/.test(q)) rank = n === q ? 0 : n?.startsWith(q) ? 1 : null
      else if (title.includes(q)) rank = title.split(' · ').some(part => part.startsWith(q)) ? 2 : 3
      if (rank !== null) scored.push([rank, Number(n ?? 1e9), c])
    }
    return scored.sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, 8).map(x => x[2])
  }
  function setActive(i) {
    active = i
    ;[...list.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)))
    find.setAttribute('aria-activedescendant', i >= 0 ? 'find-opt-' + i : '')
    list.children[i]?.scrollIntoView({block: 'nearest'})
  }
  function closeList() {
    list.hidden = true
    find.setAttribute('aria-expanded', 'false')
    find.removeAttribute('aria-activedescendant')
  }
  function renderList() {
    const q = find.value.trim()
    matches = search(q)
    list.replaceChildren()
    if (!q) return closeList()
    if (!matches.length) {
      const li = Object.assign(document.createElement('li'), {className: 'empty', textContent: /^\d+$/.test(q) ? 'O hino ' + q + ' ainda não está no MusicLab' : 'Nenhum hino encontrado'})
      list.append(li)
    }
    matches.forEach((c, i) => {
      const li = document.createElement('li'), n = numberOf(c)
      li.id = 'find-opt-' + i
      li.setAttribute('role', 'option')
      const rest = n ? c.title.slice(n.length + 3).replace(/ · Louvores ao Rei$/, '') : c.title
      li.innerHTML = (n ? '<b>' + n + '</b>' : '<b>♪</b>') + '<span></span>'
      li.querySelector('span').textContent = rest
      li.onmousedown = e => { e.preventDefault(); choose(c) }
      list.append(li)
    })
    list.hidden = false
    find.setAttribute('aria-expanded', 'true')
    setActive(matches.length ? 0 : -1)
  }
  function choose(c) {
    closeList()
    find.value = ''
    find.blur()
    if ($('song').value !== c.id) { $('song').value = c.id; $('song').onchange() }
    const n = numberOf(c)
    try { history.replaceState(null, '', '#' + (n ?? c.id)) } catch {}
  }
  find.oninput = renderList
  find.onfocus = () => { if (find.value.trim()) renderList() }
  find.onblur = closeList
  find.onkeydown = e => {
    if (e.key === 'ArrowDown' && matches.length) { e.preventDefault(); setActive((active + 1) % matches.length) }
    else if (e.key === 'ArrowUp' && matches.length) { e.preventDefault(); setActive((active - 1 + matches.length) % matches.length) }
    else if (e.key === 'Enter') { e.preventDefault(); if (matches[active]) choose(matches[active]) }
    else if (e.key === 'Escape') { find.value = ''; closeList(); find.blur() }
  }
  // ---- Number pad: type a hymn number with one hand, near the thumb -------
  const np = $('numpad'), npButton = $('numpad-open')
  let typed = '', npFound = []
  function npRender() {
    $('np-value').textContent = typed
    npFound = typed ? search(typed).slice(0, 3) : []
    const exact = npFound.some(c => numberOf(c) === typed)
    $('np-hint').textContent = !typed ? 'Digite o número' : exact ? 'Toque em Abrir'
      : npFound.length ? npFound.length + (npFound.length > 1 ? ' hinos começam assim' : ' hino começa assim')
      : 'Não está no MusicLab'
    $('np-matches').replaceChildren(...npFound.map((c, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), n = numberOf(c)
      b.type = 'button'
      b.className = i === 0 ? 'first' : ''
      b.innerHTML = '<b></b><span></span>'
      b.querySelector('b').textContent = n ?? '♪'
      b.querySelector('span').textContent = n ? c.title.slice(n.length + 3).replace(/ · Louvores ao Rei$/, '') : c.title
      b.onclick = () => { npClose(); choose(c) }
      li.append(b)
      return li
    }))
    $('np-go').disabled = !npFound.length
  }
  function npOpen(first = '') {
    closeList()
    typed = first
    np.hidden = false
    npButton.setAttribute('aria-expanded', 'true')
    document.querySelector('details.more[open]')?.removeAttribute('open')
    npRender()
  }
  function npClose() {
    np.hidden = true
    npButton.setAttribute('aria-expanded', 'false')
  }
  function npPress(key) {
    if (/^\d$/.test(key)) { if (typed.length < 3) typed += key }
    else if (key === 'back') typed = typed.slice(0, -1)
    else if (key === 'go') { if (npFound[0]) { const c = npFound[0]; npClose(); choose(c) } return }
    npRender()
  }
  npButton.onclick = () => np.hidden ? npOpen() : npClose()
  np.querySelector('.np-keys').onclick = e => { const k = e.target.closest('[data-key]'); if (k) npPress(k.dataset.key) }
  $('np-close').onclick = npClose
  document.addEventListener('click', e => {
    if (!np.hidden && !e.composedPath().some(el => el === np || el === npButton)) npClose()
  })
  // Left or right hand: the pad moves to that side and remembers it.
  function npSide(left, persist) {
    document.body.classList.toggle('np-left', left)
    $('np-side').textContent = left ? 'Lado direito →' : '← Lado esquerdo'
    if (persist) try { localStorage.setItem('musiclab-numpad-side', left ? 'left' : 'right') } catch {}
  }
  try { npSide(localStorage.getItem('musiclab-numpad-side') === 'left') } catch { npSide(false) }
  $('np-side').onclick = () => npSide(!document.body.classList.contains('np-left'), true)

  // Shortcuts in Partituras: "/" searches, "P" toggles the score-only view,
  // a digit opens the number pad with it.
  document.addEventListener('keydown', e => {
    if (!state.scoring || e.metaKey || e.ctrlKey || e.altKey) return
    if (!np.hidden) {
      if (/^\d$/.test(e.key)) npPress(e.key)
      else if (e.key === 'Backspace') npPress('back')
      else if (e.key === 'Enter') npPress('go')
      else if (e.key === 'Escape') npClose()
      else return
      e.preventDefault()
      return
    }
    if (e.target.closest?.('input,select,textarea,[contenteditable],#editor')) return
    if (e.key === '/') { e.preventDefault(); find.focus() }
    else if (e.key === 'p' || e.key === 'P') toggleScoreOnly()
    else if (/^\d$/.test(e.key)) { e.preventDefault(); npOpen(e.key) }
  })
  $('edit-score').onclick = () => { if (base) openEditor(base.source) }
  $('new-score').onclick = () => openEditor(null)
  async function openEditor(json) {
    pause()
    const editor = await import('./editor.js?v=' + VERSION)
    editor.open(json, {
      onSave(saved) {
        local.set(saved.id, saved)
        const entry = catalog.find(c => c.id === saved.id)
        if (entry) entry.title = titleOf(saved)
        else catalog.push({id: saved.id, title: titleOf(saved)})
        fillSongs(saved.id)
        openScore(saved.id)
      },
      catalog: () => catalog
    })
  }

  $('scores').onclick = () => {
    if (state.scoring || !base) return
    app.savedFlats = state.flats
    state.quiz = state.done = false
    state.scoring = true
    document.body.classList.add('reading')
    applyLayout()
    $('player').hidden = false
    $('explore').className = ''
    $('scores').className = 'active'
    if ($('pins').textContent === 'Mostrar dedos') $('pins').click()
    $('reset').click()
    if (base) build(true)
  }
  app.leaveHooks.leave = () => {
    if (!state.scoring) { app.cancelAudition(); silence(); return }
    pause()
    state.scoring = false
    state.flats = app.savedFlats ?? state.flats
    if (state.n < 58 || state.n > 89) state.n = 67
    document.body.classList.remove('reading', 'score-only', 'no-sax', 'inst3d')
    $('other3d').hidden = $('inst-info').hidden = true
    document.querySelector('#viewer > .instrument span').textContent = 'Sax alto'
    document.querySelector('#viewer > .instrument small').textContent = 'Mi♭ · Série 480'
    $('scores').className = ''
    npClose()
    $('player').hidden = true
  }
  new ResizeObserver(() => { if (state.scoring && d) { page = ''; render(); highlight() } }).observe($('staff'))
  document.addEventListener('visibilitychange', () => { if (document.hidden && (playing || pending)) pause() })

  // Initial score: #1, #2, #126 open a hymn by number; #<id> opens any score.
  ;(async () => {
    await loadCatalog()
    let hash = location.hash.slice(1)
    try { hash = decodeURIComponent(hash) } catch {}
    const byNumber = catalog.find(c => c.title.startsWith(hash + ' ·'))
    const byId = catalog.find(c => c.id === hash)
    const first = byNumber ?? byId ?? catalog[0]
    if (!first) throw Error('Catálogo vazio')
    $('song').value = first.id
    await openScore(first.id)
    if (byNumber || byId) $('scores').click()
  })().catch(e => { console.error(e); audioStatus('Não foi possível carregar as partituras.') })
}
