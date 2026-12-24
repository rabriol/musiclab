// 3D violin, clarinet and trumpet in the same studio style as the sax (model.js stays untouched).
// Models are built from Three.js geometry; fingering points are named "touch_<id>" like the sax.
import * as T from './three.js'
import {RGBELoader} from './RGBELoader.js'

// ---- Fingerings ------------------------------------------------------------
// Clarinet (Boehm), written pitch. Basic fingerings from the Woodwind Fingering Guide
// (wfg.woodwind.org, clarinet basic chart): T thumb, R register key, L1–L3 / R1–R3 holes,
// A and G# top keys, LE/LF#/LC# left little finger, RF/RG# right little finger, S4 lowest side key.
const CL_LOW = {
  52: ['T','L1','L2','L3','LE','R1','R2','R3'], 53: ['T','L1','L2','L3','R1','R2','R3','RF'],
  54: ['T','L1','L2','L3','LF#','R1','R2','R3'], 55: ['T','L1','L2','L3','R1','R2','R3'],
  56: ['T','L1','L2','L3','R1','R2','R3','RG#'], 57: ['T','L1','L2','L3','R1','R2'],
  58: ['T','L1','L2','L3','R1'], 59: ['T','L1','L2','L3','R2'], 60: ['T','L1','L2','L3'],
  61: ['T','L1','L2','L3','LC#'], 62: ['T','L1','L2'], 63: ['T','L1','L2','S4'], 64: ['T','L1'],
  65: ['T'], 66: ['L1'], 67: [], 68: ['G#'], 69: ['A'], 70: ['R','A']
}
function clarinet(m) {
  if (CL_LOW[m]) return CL_LOW[m]
  if (m >= 71 && m <= 82) return ['R', ...CL_LOW[m - 19]] // clarion: a twelfth above the chalumeau
  return {81: ['R','T','L1','L2'], 82: ['R','T','L1','L2','S4'], 83: ['R','T','L1'], 84: ['R','T']}[m] ?? null
}
const CL_KEYS = {
  T: ['P', 'Orifício do polegar', 'Polegar esquerdo'], R: ['Reg.', 'Chave de registro', 'Polegar esquerdo'],
  A: ['Lá', 'Chave do Lá', 'Indicador esquerdo'], 'G#': ['Sol♯', 'Chave do Sol♯', 'Indicador esquerdo'],
  L1: ['1', 'Orifício 1', 'Indicador esquerdo'], L2: ['2', 'Orifício 2', 'Médio esquerdo'], L3: ['3', 'Orifício 3', 'Anelar esquerdo'],
  R1: ['4', 'Orifício 4', 'Indicador direito'], R2: ['5', 'Orifício 5', 'Médio direito'], R3: ['6', 'Orifício 6', 'Anelar direito'],
  LE: ['Mi', 'Chave Mi/Si', 'Mínimo esquerdo'], 'LF#': ['Fá♯', 'Chave Fá♯/Dó♯', 'Mínimo esquerdo'], 'LC#': ['Dó♯', 'Chave Dó♯/Sol♯', 'Mínimo esquerdo'],
  RF: ['Fá', 'Chave Fá/Dó', 'Mínimo direito'], 'RG#': ['Sol♯', 'Chave Sol♯/Ré♯', 'Mínimo direito'],
  S4: ['Mi♭', 'Chave lateral Mi♭/Si♭', 'Lateral do indicador direito']
}
// Trumpet in Bb, written pitch: valves pressed (standard chart).
const TP = {54:[1,2,3],55:[1,3],56:[2,3],57:[1,2],58:[1],59:[2],60:[],61:[1,2,3],62:[1,3],63:[2,3],64:[1,2],65:[1],66:[2],
  67:[],68:[2,3],69:[1,2],70:[1],71:[2],72:[],73:[1,2],74:[1],75:[2],76:[],77:[1],78:[2],79:[],80:[2,3],81:[1,2],82:[1],83:[2],84:[]}
// Violin, first position: open strings G3, D4, A4, E5.
const STRING_SETS = {
  violino: [['G', 'Sol', 55], ['D', 'Ré', 62], ['A', 'Lá', 69], ['E', 'Mi', 76]],
  viola: [['C', 'Dó', 48], ['G', 'Sol', 55], ['D', 'Ré', 62], ['A', 'Lá', 69]],
  violoncelo: [['C', 'Dó', 36], ['G', 'Sol', 43], ['D', 'Ré', 50], ['A', 'Lá', 57]],
  // Open strings in written pitch (an octave above the sound), lowest string first.
  violao: [['E', 'Mi', 52], ['A', 'Lá', 57], ['D', 'Ré', 62], ['G', 'Sol', 67], ['B', 'Si', 71], ['E', 'Mi agudo', 76]],
  baixo: [['E', 'Mi', 40], ['A', 'Lá', 45], ['D', 'Ré', 50], ['G', 'Sol', 55]]
}
const FRETTED = ['violao', 'baixo']
// Lowest position: the highest string that reaches the note.
function fretted(m) {
  for (let i = STRINGS.length - 1; i >= 0; i--) if (m >= STRINGS[i][2]) return {string: i, fret: m - STRINGS[i][2]}
  return null
}
let STRINGS = STRING_SETS.violino
const BOWED = ['violino', 'viola', 'violoncelo']
function violin(m) {
  for (let i = 3; i >= 0; i--) {
    const [, , open] = STRINGS[i]
    if (m >= open && (m - open <= 6 || i === 3)) return {string: i, step: m - open}
  }
  return null
}
const FINGER = ['Corda solta', '1 (baixo)', '1', '2 (baixo)', '2 (alto)', '3', '3 (alto)', '4']
// Cello first position: the hand spans a minor third; extensions reach the rest.
const FINGER_CELLO = ['Corda solta', '1 (extensão para trás)', '1', '2', '3', '4', '4 (extensão)']
// Flute (Boehm, closed G#), concert pitch. Basic fingerings from the Woodwind Fingering Guide
// (wfg.woodwind.org, flute basic chart). T is the thumb B key.
const FL_LOW = {60: ['T','L1','L2','L3','R1','R2','R3','C'], 61: ['T','L1','L2','L3','R1','R2','R3','C#'],
  62: ['T','L1','L2','L3','R1','R2','R3'], 63: ['T','L1','L2','L3','R1','R2','R3','Eb'], 64: ['T','L1','L2','L3','R1','R2','Eb'],
  65: ['T','L1','L2','L3','R1','Eb'], 66: ['T','L1','L2','L3','R3','Eb'], 67: ['T','L1','L2','L3','Eb'], 68: ['T','L1','L2','L3','G#','Eb'],
  69: ['T','L1','L2','Eb'], 70: ['T','L1','R1','Eb'], 71: ['T','L1','Eb'], 72: ['L1','Eb'], 73: ['Eb']}
const FL_HIGH = {74: ['T','L2','L3','R1','R2','R3'], 75: ['T','L2','L3','R1','R2','R3','Eb'],
  86: ['T','L2','L3','Eb'], 87: ['T','L1','L2','L3','G#','R1','R2','R3','Eb'], 88: ['T','L1','L2','R1','R2','Eb'], 89: ['T','L1','L3','R1','Eb'],
  90: ['T','L1','L3','R3','Eb'], 91: ['L1','L2','L3','Eb'], 92: ['L2','L3','G#','Eb'], 93: ['T','L2','R1','Eb']}
function flute(m) {
  if (FL_LOW[m]) return FL_LOW[m]
  if (FL_HIGH[m]) return FL_HIGH[m]
  if (m >= 76 && m <= 85) return FL_LOW[m - 12] // second octave E5–C#6: same as the first, overblown
  return null
}
const FL_KEYS = {
  T: ['P', 'Chave do polegar (Si)', 'Polegar esquerdo'], L1: ['1', 'Chave 1', 'Indicador esquerdo'], L2: ['2', 'Chave 2', 'Médio esquerdo'],
  L3: ['3', 'Chave 3', 'Anelar esquerdo'], 'G#': ['Sol♯', 'Chave do Sol♯', 'Mínimo esquerdo'], R1: ['4', 'Chave 4', 'Indicador direito'],
  R2: ['5', 'Chave 5', 'Médio direito'], R3: ['6', 'Chave 6', 'Anelar direito'], Eb: ['Mi♭', 'Chave do Mi♭', 'Mínimo direito'],
  'C#': ['Dó♯', 'Rolete do Dó♯ (pé)', 'Mínimo direito'], C: ['Dó', 'Rolete do Dó (pé)', 'Mínimo direito']
}

// ---- Scene -----------------------------------------------------------------
let el, scene, cam, renderer, group, anchors = {}, current = [], marks = [], hidden = false
let currentLabels = {}
let yaw, pitch, tilt, zoom = 1, kind = null, extras = [], offset = 0, pivot
const VIEW = {violao: [-.3, .1], baixo: [-.3, .1], hinario: [0, -.72], violino: [-.32, .12], viola: [-.32, .12], violoncelo: [-.34, .1], clarinete: [-.55, .06], trompete: [-.38, .32], flauta: [-.25, .5]}
// Perfil / Chaves / Verso, as on the sax: [yaw, pitch] of each preset.
const SIDE = Math.PI / 2, BACK = Math.PI
const STRING_VIEWS = {profile: [-SIDE, 0], keys: [0, 0], back: [BACK, 0]}
const PRESETS = {violao: STRING_VIEWS, baixo: STRING_VIEWS, hinario: {profile: [-1.15, -.5], keys: [0, 0], back: [BACK, 0]}, violino: STRING_VIEWS, viola: STRING_VIEWS, violoncelo: STRING_VIEWS,
  clarinete: {profile: [-SIDE, 0], keys: [0, 0], back: [BACK, 0]},
  trompete: {profile: [0, 0], keys: [-.25, 1.05], back: [BACK, 0]},
  flauta: {profile: [0, 0], keys: [0, .8], back: [BACK, 0]}}
const TILT = {violao: -.1, baixo: -.1, hinario: 0, violino: -.1, viola: -.1, violoncelo: -.06, clarinete: -.22, trompete: 0, flauta: -.36}
const M = {}
function materials() {
  const std = (o) => new T.MeshStandardMaterial(o)
  M.brass = std({color: 0xe0ad4f, metalness: 1, roughness: .2})
  M.silver = std({color: 0xdcd8d1, metalness: .96, roughness: .16})
  M.pearl = std({color: 0xf8efdc, metalness: .15, roughness: .28})
  M.ebonite = std({color: 0x141416, metalness: .2, roughness: .3})
  M.wood = new T.MeshPhysicalMaterial({color: 0x6a250b, roughness: .32, clearcoat: 1, clearcoatRoughness: .14})
  M.top = new T.MeshPhysicalMaterial({color: 0x8f3c12, roughness: .34, clearcoat: 1, clearcoatRoughness: .12})
  M.ebony = std({color: 0x101011, roughness: .45})
  M.dark = std({color: 0x050505, roughness: .9})
  M.gut = std({color: 0xc9b07a, metalness: .6, roughness: .35})
  M.steel = std({color: 0xe9e9ee, metalness: 1, roughness: .2})
  M.reed = std({color: 0xd8b56a, roughness: .7})
  M.pad = std({color: 0x3a2412, roughness: .7})
  M.mint = std({color: 0x3affbf, emissive: 0x007044, roughness: .24})
  M.gold = std({color: 0xffc255, emissive: 0x854400, roughness: .25})
}
export async function mount(container) {
  el = container
  scene = new T.Scene()
  cam = new T.OrthographicCamera(-14, 14, 14, -14, .1, 200)
  cam.position.set(0, 0, 60)
  renderer = new T.WebGLRenderer({antialias: true, alpha: true})
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = .78
  const env = await new RGBELoader().loadAsync('./studio.hdr')
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.add(new T.HemisphereLight(0xfff9eb, 0x666a77, .38))
  pivot = new T.Group(); scene.add(pivot)
  materials()
  el.prepend(renderer.domElement)
  new ResizeObserver(() => { renderer.setSize(el.clientWidth, el.clientHeight, false); draw() }).observe(el)
  // Drag to turn, like the sax.
  let last
  const c = renderer.domElement
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); last = e }
  c.onpointermove = e => {
    if (!last) return
    yaw += (e.clientX - last.clientX) * .013
    const d = e.clientY - last.clientY
    // Zoomed in, dragging up and down moves along the instrument, like the sax.
    if (zoom > 1.01) offset = Math.min(12, Math.max(-12, offset - d * 28 / zoom / el.clientHeight))
    else pitch = Math.max(-1.3, Math.min(1.3, pitch + d * .009))
    last = e; draw()
  }
  c.onpointerup = c.onpointercancel = () => last = null
  el.querySelector('.i3-plus').onclick = () => { zoom = Math.min(4, zoom * 1.3); draw() }
  el.querySelector('.i3-minus').onclick = () => { zoom = Math.max(.7, zoom / 1.3); if (zoom <= 1.01) offset = 0; draw() }
  el.querySelector('.i3-reset').onclick = () => { [yaw, pitch] = VIEW[kind]; tilt = TILT[kind]; zoom = 1; offset = 0; draw() }
  for (const b of el.querySelectorAll('[data-view]')) b.onclick = () => {
    [yaw, pitch] = PRESETS[kind][b.dataset.view]
    tilt = kind === 'flauta' ? TILT[kind] : 0 // the flute stays slanted so it fits the panel
    zoom = kind === 'flauta' || kind === 'trompete' ? .7 : 1 // long ones would be cut at the sides
    offset = 0; draw()
  }
  el.querySelector('.i3-pins').onclick = e => {
    hidden = !hidden
    e.currentTarget.textContent = hidden ? 'Mostrar dedos' : 'Ocultar dedos'
    highlight(current, currentLabels)
  }
}
export function setInstrument(id) {
  if (id === kind) return
  kind = id
  if (group) {
    pivot.remove(group)
    group.traverse(o => { if (o.isMesh) o.geometry.dispose() })
  }
  anchors = {}; extras = []
  if (BOWED.includes(id) || FRETTED.includes(id)) STRINGS = STRING_SETS[id]
  group = {violao: () => buildFretted(), baixo: () => buildFretted(true), hinario: () => buildKeyboard(), violino: () => buildViolin(), viola: () => buildViolin({viola: true}), violoncelo: () => buildViolin({cello: true}),
    clarinete: buildClarinet, trompete: buildTrumpet, flauta: buildFlute}[id]()
  group.traverse(o => { if (o.isMesh && o.name.startsWith('touch_')) anchors[o.name.slice(6)] = {o, m: o.material} })
  pivot.add(group)
  ;[yaw, pitch] = VIEW[id]; tilt = TILT[id]; zoom = 1; offset = 0
  el.querySelector('.i3-name').textContent = {violao: 'Violão', baixo: 'Baixo elétrico', hinario: 'Piano', violino: 'Violino', viola: 'Viola de arco', violoncelo: 'Violoncelo', clarinete: 'Clarinete', trompete: 'Trompete', flauta: 'Flauta'}[id]
  el.querySelector('.i3-sub').textContent = {violao: 'Nylon · Mi, Lá, Ré, Sol, Si, Mi', baixo: 'Quatro cordas · Mi, Lá, Ré, Sol', hinario: 'Teclado · som de piano', violino: '4/4 · cordas Sol, Ré, Lá, Mi', viola: 'Clave de dó · cordas Dó, Sol, Ré, Lá',
    violoncelo: 'Clave de fá · cordas Dó, Sol, Ré, Lá', clarinete: 'Si♭ · sistema Boehm', trompete: 'Si♭ · três pistões', flauta: 'Em dó · sistema Boehm'}[id]
  el.querySelector('[data-view="keys"]').textContent = id === 'hinario' ? 'De cima' : FRETTED.includes(id) ? 'Frente' : 'Chaves'
  highlight([])
}

function draw() {
  if (!renderer || !group) return
  const w = el.clientWidth, h = el.clientHeight
  if (!w || !h) return
  // The keyboard is wide and low: it fills the panel's width instead of its height.
  const r = (kind === 'hinario' ? 12.2 * h / w : Math.max(13.6, 9 * h / w)) / zoom
  cam.left = -r * w / h; cam.right = -cam.left; cam.top = r; cam.bottom = -r
  cam.updateProjectionMatrix()
  group.rotation.set(pitch, yaw, tilt, 'ZXY')
  pivot.position.y = offset
  // Zoomed in, the keyboard slides sideways to keep the played keys in the middle.
  const lit = kind === 'hinario' && zoom > 1.01 ? current.map(id => anchors[id]?.o.position.x).filter(x => x !== undefined) : []
  pivot.position.x = lit.length ? -lit.reduce((a, b) => a + b, 0) / lit.length * Math.cos(yaw) : 0
  renderer.render(scene, cam)
  const used = []
  for (const {o, pin, line, side} of marks) {
    const p = o.getWorldPosition(new T.Vector3()).project(cam)
    const a = (1 + p.x) * w / 2, b = (1 - p.y) * h / 2
    // Keys sit side by side: their labels go above the keyboard instead of beside it.
    const above = kind === 'hinario'
    let dx = above ? 0 : side * (w < 420 ? 44 : 64), dy = above ? -Math.min(76, h * .17) : 0
    if (a + dx < 30 || a + dx > w - 30) dx = -dx
    for (let j = 0; j < 14 && used.some(([x, y]) => Math.abs(x - a - dx) < 58 && Math.abs(y - b - dy) < 26); j++) dy += above ? -27 : 27
    used.push([a + dx, b + dy])
    pin.style.left = a + dx + 'px'; pin.style.top = b + dy + 'px'
    line.style.cssText = 'position:absolute;height:1.5px;pointer-events:none;background:' + (pin.classList.contains('extra') ? '#ffd187' : '#68efc4') +
      ';transform-origin:left;left:' + a + 'px;top:' + b + 'px;width:' + Math.hypot(dx, dy) + 'px;transform:rotate(' + Math.atan2(dy, dx) + 'rad)'
  }
}
// ids: anchors to light up; labels: [text, extra?, side]
function highlight(ids, labels = {}) {
  current = ids
  currentLabels = labels
  for (const x of extras) x.visible = !hidden && ids.includes('finger')
  for (const m of marks) { m.pin.remove(); m.line.remove() }
  marks = []
  for (const [id, {o, m}] of Object.entries(anchors)) {
    const on = !hidden && ids.includes(id)
    o.material = on ? (labels[id]?.[1] ? M.gold : M.mint) : m
    if (!on) continue
    const [text, extra, side] = labels[id] ?? [id, false, 1]
    const pin = document.createElement('div'), line = document.createElement('i')
    pin.className = 'pin' + (extra ? ' extra' : '')
    if (extra) line.className = 'extra'
    pin.textContent = text
    el.append(line, pin)
    marks.push({o, pin, line, side})
  }
  draw()
}

// ---- Geometry helpers --------------------------------------------------------
const V = (x, y, z = 0) => new T.Vector3(x, y, z)
function mesh(geo, mat, name) { const m = new T.Mesh(geo, mat); if (name) m.name = name; return m }
// Tube through points with rounded corners of radius r.
function pipe(points, radius, mat, bend = .9) {
  const path = new T.CurvePath()
  let prev = points[0]
  for (let i = 1; i < points.length; i++) {
    const p = points[i], next = points[i + 1]
    if (!next) { path.add(new T.LineCurve3(prev, p)); break }
    const a = p.clone().sub(prev), b = next.clone().sub(p)
    const k = Math.min(bend, a.length() / 2, b.length() / 2)
    const p1 = p.clone().sub(a.normalize().multiplyScalar(k)), p2 = p.clone().add(b.normalize().multiplyScalar(k))
    if (prev.distanceTo(p1) > 1e-4) path.add(new T.LineCurve3(prev, p1))
    path.add(new T.QuadraticBezierCurve3(p1, p, p2))
    prev = p2
  }
  const segs = Math.max(24, Math.round(path.getLength() * 6))
  return mesh(new T.TubeGeometry(path, segs, radius, 20, false), mat)
}
function cylinder(a, b, r, mat, seg = 24, r2 = r) {
  const d = b.clone().sub(a)
  const m = mesh(new T.CylinderGeometry(r2, r, d.length(), seg), mat)
  m.position.copy(a).add(d.multiplyScalar(.5))
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
  return m
}
function ring(center, axis, r, tube, mat) {
  const m = mesh(new T.TorusGeometry(r, tube, 12, 48), mat)
  m.position.copy(center)
  m.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize())
  return m
}
function lathe(profile, mat, seg = 64) {
  return mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), seg), mat)
}
function disk(center, axis, r, h, mat, name) {
  const m = mesh(new T.CylinderGeometry(r, r, h, 32), mat, name)
  m.position.copy(center)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), axis.clone().normalize())
  return m
}

// ---- Keyboard ----------------------------------------------------------------
// G1 to C6 covers every note of the hymns. Each key is its own anchor: touch_<midi>.
const KEY_LOW = 31, KEY_HIGH = 84
const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12)
function buildKeyboard() {
  const g = new T.Group(), W = .55, length = 3.9
  const whites = []
  for (let m = KEY_LOW; m <= KEY_HIGH; m++) if (!isBlack(m)) whites.push(m)
  const left = -whites.length * W / 2
  const key = (m, x, w, h, d, y, z, mat) => {
    const k = mesh(new T.BoxGeometry(w, h, d), mat, 'touch_' + m)
    k.position.set(x, y, z); g.add(k)
  }
  let n = 0
  for (let m = KEY_LOW; m <= KEY_HIGH; m++) {
    if (isBlack(m)) key(m, left + n * W, W * .6, length * .62, .42, length * .19, .46, M.ebony)
    else { key(m, left + (n + .5) * W, W * .93, length, .4, 0, 0, M.pearl); n++ }
  }
  const width = whites.length * W
  const box = (w, h, d, x, y, z, mat) => { const b = mesh(new T.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); g.add(b) }
  box(width + .9, length + 1.5, .5, 0, .4, -.5, M.ebonite) // case under the keys
  box(width + .9, .95, 1.1, 0, length / 2 + .65, -.05, M.wood) // back rail
  for (const x of [-1, 1]) box(.45, length + 1.5, 1.0, x * (width / 2 + .23), .4, -.1, M.wood) // side cheeks
  box(width, .1, .12, 0, length / 2 + .08, .24, M.brass)
  return g
}

// ---- Trumpet -----------------------------------------------------------------
function buildTrumpet() {
  const g = new T.Group()
  const bellY = 1.9, rr = .23
  // Bell flare along -x
  const profile = []
  for (let d = 0; d <= 8; d += .1) profile.push([.24 + .025 * d + 2.1 * (d / 8) ** 5.2, d])
  const bell = lathe(profile, M.brass, 80)
  bell.material = M.brass.clone(); bell.material.side = T.DoubleSide
  bell.rotation.z = Math.PI / 2
  bell.position.set(-3, bellY, 0)
  g.add(bell, ring(V(-11, bellY, 0), V(1, 0, 0), 2.6, .07, M.brass))
  // Bell pipe and bow back to the third valve
  g.add(pipe([V(-3.02, bellY, 0), V(6.6, bellY, 0), V(7.9, bellY - .2, 0), V(7.9, -.9, 0), V(6.6, -1.05, 0), V(3.2, -1.05, 0)], rr, M.brass, 1.2))
  // Leadpipe from the mouthpiece, main tuning slide crook, into the first valve
  g.add(pipe([V(10.4, .55, .62), V(-2.2, .55, .62), V(-3.1, -.35, .5), V(-2.2, -1.3, .32), V(.3, -1.3, 0)], .19, M.brass, .85))
  const mp = lathe([[0, 0], [.12, .02], [.17, .7], [.2, 1.4], [.32, 1.75], [.5, 1.95], [.52, 2.05], [.36, 2.1], [0, 2.1]], M.silver, 40)
  mp.rotation.z = -Math.PI / 2; mp.position.set(10.3, .55, .62)
  g.add(mp)
  // Valve casings, caps, stems and pearl buttons
  ;[.55, 1.75, 2.95].forEach((x, i) => {
    g.add(cylinder(V(x, -2.45, 0), V(x, 1.2, 0), .43, M.silver, 40))
    g.add(cylinder(V(x, 1.15, 0), V(x, 1.45, 0), .5, M.silver, 40), cylinder(V(x, -2.7, 0), V(x, -2.4, 0), .5, M.silver, 40))
    g.add(cylinder(V(x, 1.45, 0), V(x, 2.35, 0), .07, M.silver, 16))
    g.add(cylinder(V(x, 2.33, 0), V(x, 2.46, 0), .42, M.silver, 40))
    g.add(disk(V(x, 2.53, 0), V(0, 1, 0), .37, .14, M.pearl, 'touch_' + (i + 1)))
  })
  // First, second and third valve slides
  g.add(pipe([V(.55, -1.95, -.2), V(-1.5, -1.95, -.2), V(-1.5, -2.9, -.2), V(.55, -2.9, -.2)], .15, M.brass, .45))
  g.add(pipe([V(1.75, -2.55, -.25), V(1.75, -3.35, -.25), V(2.35, -3.35, -.25), V(2.35, -2.55, -.25)], .14, M.brass, .3))
  g.add(pipe([V(2.95, -1.9, -.3), V(5.4, -1.9, -.3), V(5.4, -2.85, -.3), V(2.95, -2.85, -.3)], .15, M.brass, .45))
  g.add(ring(V(5.0, -3.1, -.3), V(0, 0, 1), .26, .05, M.brass))
  // Braces and finger hook
  g.add(cylinder(V(-1.2, bellY, 0), V(-1.2, .55, .62), .07, M.brass), cylinder(V(5.3, bellY, 0), V(5.3, .55, .62), .07, M.brass))
  g.add(ring(V(4.0, .95, .62), V(0, 0, 1), .25, .06, M.brass))
  g.position.set(-.3, 0, 0); g.scale.setScalar(1.18)
  return g
}

// ---- Clarinet ----------------------------------------------------------------
function buildClarinet() {
  const g = new T.Group(), R = .35
  const body = (y0, y1, r) => cylinder(V(0, y0), V(0, y1), r, M.ebonite, 48)
  g.add(body(2.4, 10.4, .34), body(-7.4, 2.4, .35))
  g.add(lathe([[.36, 10.35], [.42, 10.6], [.43, 11.2], [.38, 11.6]], M.ebonite))
  g.add(lathe([[.3, 11.55], [.31, 12.2], [.27, 12.9], [.2, 13.35], [.12, 13.5], [0, 13.5]], M.ebonite))
  const reed = mesh(new T.BoxGeometry(.46, 2.0, .05), M.reed); reed.position.set(0, 12.55, -.27); reed.rotation.x = .08
  g.add(reed, ring(V(0, 11.95, 0), V(0, 1, 0), .33, .05, M.silver), ring(V(0, 12.25, 0), V(0, 1, 0), .32, .05, M.silver))
  const bell = []
  for (let d = 0; d <= 5.3; d += .1) bell.push([.37 + .05 * d + 1.0 * (d / 5.3) ** 4, -7.4 - d])
  const b = lathe(bell.map(([r, y]) => [r, y]), M.ebonite, 64); b.material = M.ebonite.clone(); b.material.side = T.DoubleSide
  g.add(b, ring(V(0, -12.7, 0), V(0, 1, 0), 1.48, .05, M.silver))
  for (const y of [10.4, 11.6, 2.4, -7.4]) g.add(ring(V(0, y, 0), V(0, 1, 0), .4, .035, M.silver))
  // Holes on the front (+z) with rings; thumb hole and register key on the back.
  const front = (angle) => V(Math.sin(angle), 0, Math.cos(angle))
  const hole = (id, y, angle, r = .15, rr = R) => {
    const n = front(angle), c = n.clone().multiplyScalar(rr).setY(y)
    g.add(ring(c.clone().add(n.clone().multiplyScalar(.02)), n, r + .03, .03, M.silver))
    g.add(disk(c.clone().add(n.clone().multiplyScalar(.015)), n, r, .03, M.dark, 'touch_' + id))
  }
  hole('L1', 8.1, 0); hole('L2', 7.05, 0); hole('L3', 6.0, 0)
  hole('R1', .9, 0); hole('R2', -.2, 0); hole('R3', -1.3, 0)
  hole('T', 8.55, Math.PI, .14, .34)
  // Key paddles: a pad/lever touching point plus a rod along the body.
  const key = (id, y, angle, w = .2, h = .42, rod = null, mat = M.silver) => {
    const n = front(angle), c = n.clone().multiplyScalar(R + .08).setY(y)
    const k = mesh(new T.BoxGeometry(w, h, .07), mat, id ? 'touch_' + id : undefined)
    k.position.copy(c); k.lookAt(c.clone().add(n)); g.add(k)
    if (rod) g.add(cylinder(n.clone().multiplyScalar(R + .05).setY(rod[0]), n.clone().multiplyScalar(R + .05).setY(rod[1]), .035, M.silver, 10))
    return k
  }
  key('R', 9.45, Math.PI, .16, .5, [9.0, 10.0])
  key('A', 9.85, .15, .18, .34, [9.6, 10.2])
  key('G#', 9.2, .75, .14, .32, [8.9, 9.6])
  key('LC#', 5.35, -.75, .2, .34, [3.4, 5.6])
  key('LF#', 4.85, -.85, .2, .36, [3.4, 5.1])
  key('LE', 4.35, -.95, .22, .38, [3.4, 4.6])
  key('S4', .3, 1.1, .16, .46, [-.2, .9])
  key(null, .85, 1.0, .14, .32); key(null, 1.35, 1.0, .14, .32)
  key('RG#', -2.55, .6, .2, .36, [-3.4, -2.2])
  key('RF', -3.15, .35, .22, .4, [-3.6, -2.7])
  key(null, -3.25, .85, .2, .4); key(null, -3.7, .55, .22, .4)
  // Long axles and pad cups to give the keywork its look.
  for (const [a, y0, y1] of [[.95, 3.0, 9.4], [-.95, 3.0, 9.4], [.95, -5.5, 1.8], [-.6, -5.5, 1.8]])
    g.add(cylinder(front(a).multiplyScalar(R + .06).setY(y0), front(a).multiplyScalar(R + .06).setY(y1), .03, M.silver, 10))
  for (const [y, a] of [[3.3, -1.2], [-4.6, .9], [-5.3, .2], [-6.0, -.4], [4.0, .9], [9.7, -1.4]]) {
    const n = front(a), c = n.clone().multiplyScalar(R + .05).setY(y)
    g.add(disk(c, n, .2, .09, M.silver))
  }
  g.scale.setScalar(.95); g.position.y = -.3
  return g
}

// ---- Flute -------------------------------------------------------------------
function buildFlute() {
  const g = new T.Group(), R = .33
  const tube = (x0, x1, r) => cylinder(V(x0, 0), V(x1, 0), r, M.silver, 40)
  g.add(tube(-13.2, -6.4, .35), tube(-6.4, 6.6, R), tube(6.6, 11.8, .32))
  for (const x of [-6.4, 6.6, 11.8]) g.add(ring(V(x, 0, 0), V(1, 0, 0), .37, .04, M.silver))
  const crown = lathe([[0, 0], [.38, 0], [.4, .25], [.3, .45], [0, .5]], M.silver, 40); crown.rotation.z = Math.PI / 2; crown.position.x = -13.2
  g.add(crown)
  // Lip plate and embouchure hole, turned toward the player (+z, slightly up)
  const plate = mesh(new T.SphereGeometry(.62, 32, 12), M.silver); plate.scale.set(1.1, .8, .14); plate.position.set(-11.2, .12, .34); plate.rotation.x = -.35
  g.add(plate)
  const hole = mesh(new T.SphereGeometry(.26, 24, 10), M.dark); hole.scale.set(1.25, .8, .1); hole.position.set(-11.2, .14, .43); hole.rotation.x = -.35
  g.add(hole)
  const n = a => V(0, Math.sin(a), Math.cos(a)) // direction around the tube: 0 = front, π/2 = top
  const cup = (x, a, name, r = .3) => {
    const d = n(a), c = d.clone().multiplyScalar(R + .1).setX(x)
    g.add(disk(c, d, r, .12, M.silver, name ? 'touch_' + name : undefined))
    g.add(ring(c.clone().add(d.clone().multiplyScalar(.06)), d, r - .04, .025, M.silver))
  }
  const lever = (x, a, name, w = .5, h = .18) => {
    const d = n(a), c = d.clone().multiplyScalar(R + .2).setX(x)
    const k = mesh(new T.BoxGeometry(w, h, .08), M.silver, name ? 'touch_' + name : undefined)
    k.position.copy(c); k.lookAt(c.clone().add(d)); g.add(k)
  }
  // Left hand
  lever(-3.6, Math.PI, 'T', .55, .22)
  cup(-4.1, .15, 'L1'); cup(-3.2, .25); cup(-2.3, .15, 'L2'); cup(-1.4, .15, 'L3')
  cup(-.5, .5); lever(-.45, 1.1, 'G#', .45, .16)
  // Trill keys, right hand, foot joint
  cup(.45, .55, null, .22); cup(1.2, .55, null, .22)
  cup(2.2, .15, 'R1'); cup(3.15, .15, 'R2'); cup(4.1, .15, 'R3')
  cup(5.05, .5); lever(5.55, 1.1, 'Eb', .5, .16)
  cup(7.7, .45); cup(8.9, .3); lever(8.0, 1.05, 'C#', .45, .16); lever(9.0, 1.05, 'C', .45, .16)
  // Axles along the keys
  for (const [x0, x1] of [[-4.6, -.1], [.1, 5.8], [7.3, 9.4]]) {
    const d = n(.95).multiplyScalar(R + .14)
    g.add(cylinder(d.clone().setX(x0), d.clone().setX(x1), .045, M.silver, 10))
  }
  g.scale.setScalar(1.12)
  return g
}

// ---- Violin ------------------------------------------------------------------
function violinShape(k = 1) {
  // Right half, bottom to top: lower bout, C-bout between the two corners, upper bout.
  const lower = [[1.7, -6.85], [3.05, -6.05], [3.92, -4.75], [4.12, -3.3], [4.0, -2.0], [3.86, -.88]]
  const cbout = [[3.3, -.5], [2.55, -.08], [2.12, .62], [2.3, 1.38], [2.9, 1.86], [3.36, 2.08]]
  const upper = [[3.42, 2.9], [3.45, 3.95], [3.22, 5.15], [2.58, 6.22], [1.5, 6.86], [0, 7]]
  const P = pts => pts.map(([x, y]) => new T.Vector2(x * k, y * k))
  const M = pts => pts.map(([x, y]) => [-x, y])
  const s = new T.Shape()
  s.moveTo(0, -7 * k)
  s.splineThru(P(lower)); s.splineThru(P(cbout)); s.splineThru(P(upper))
  s.splineThru(P(M([[2.58, 6.22], [3.22, 5.15], [3.45, 3.95], [3.42, 2.9], [3.36, 2.08]].slice(0))).slice(0))
  s.splineThru(P(M([[2.9, 1.86], [2.3, 1.38], [2.12, .62], [2.55, -.08], [3.3, -.5], [3.86, -.88]])))
  s.splineThru(P(M([[4.0, -2.0], [4.12, -3.3], [3.92, -4.75], [3.05, -6.05], [1.7, -6.85]])))
  s.splineThru([new T.Vector2(0, -7 * k)])
  return s
}
// Height of the arched top at (x, y) in body coordinates.
function archFunction(H = .5) {
  const pts = violinShape().getSpacedPoints(600), half = new Map()
  for (let y = -7; y <= 7.001; y += .05) {
    const near = pts.filter(p => Math.abs(p.y - y) < .08)
    half.set(Math.round(y * 20), near.length ? Math.max(...near.map(p => Math.abs(p.x))) : .01)
  }
  const width = y => half.get(Math.round(Math.max(-7, Math.min(7, y)) * 20)) ?? .01
  return (x, y) => {
    const u = Math.min(1, Math.abs(x) / (width(y) * .985)), v = Math.min(1, Math.abs(y) / 7)
    return H * Math.max(0, 1 - u * u) ** 1.35 * Math.max(0, 1 - v ** 6) ** .8
  }
}
function archedPlate(arch, cy, z0, mat) {
  const step = .07, pos = [], idx = [], id = new Map()
  const shape = violinShape(.985), outline = shape.getSpacedPoints(400)
  const inside = (x, y) => { // even–odd test against the outline
    let c = false
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i], b = outline[j]
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c
    }
    return c
  }
  const vertex = (i, j) => {
    const key = i + ',' + j
    if (!id.has(key)) { const x = i * step, y = j * step; id.set(key, pos.length / 3); pos.push(x, y + cy, z0 + arch(x, y)) }
    return id.get(key)
  }
  const ins = new Map(), isIn = (a, b) => { const k = a + ',' + b; if (!ins.has(k)) ins.set(k, inside(a * step, b * step)); return ins.get(k) }
  for (let i = -61; i < 61; i++) for (let j = -101; j < 101; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
    if (!c.every(([a, b]) => isIn(a, b))) continue
    const [a, b, c2, d] = c.map(([x, y]) => vertex(x, y))
    idx.push(a, b, c2, a, c2, d)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(geo, mat)
}
let violinStrings = []
function buildViolin({viola = false, cello = false} = {}) {
  const g = new T.Group()
  const cy = -4.4 // body center
  const ribs = cello ? 2.6 : viola ? 1.15 : 1.0
  // Ribs and back, then an arched top: plates stacked a little smaller each step.
  const body = mesh(new T.ExtrudeGeometry(violinShape(), {depth: ribs, bevelEnabled: true, bevelThickness: .12, bevelSize: .08, bevelSegments: 4, curveSegments: 90}), M.wood)
  body.position.set(0, cy, .5 - ribs)
  g.add(body)
  // Arched top: a grid inside the outline, raised like a real violin top.
  const arch = archFunction()
  g.add(archedPlate(arch, cy, .62, M.top))
  // Purfling: a dark line just inside the edge.
  const edge = violinShape(.955).getSpacedPoints(240).map(p => V(p.x, p.y + cy, .63 + arch(p.x, p.y)))
  g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true), 480, .025, 6, true), M.dark))
  const top = .62 + arch(0, -.55) // front surface z under the bridge
  // f-holes
  for (const sgn of [-1, 1]) {
    const f = new T.Shape()
    const path = [[.0, 1.7], [-.25, 1.1], [-.05, .2], [.25, -.6], [.05, -1.4]]
    f.moveTo(path[0][0] + .05, path[0][1])
    f.splineThru(path.slice(1).map(([x, y]) => new T.Vector2(x + .05, y)))
    f.splineThru([...path].reverse().slice(1).map(([x, y]) => new T.Vector2(x - .05, y)))
    const m = mesh(new T.ShapeGeometry(f, 24), M.dark)
    m.position.set(sgn * 1.55, cy - .6, .64 + arch(1.55, -.6)); m.scale.x = sgn
    g.add(m)
    for (const y of [1.75, -1.45]) { const x = sgn * 1.55 + (y > 0 ? 0 : .1 * sgn); g.add(disk(V(x, cy - .6 + y, .645 + arch(x, y - .6)), V(0, 0, 1), .11, .01, M.dark)) }
  }
  // Neck, fingerboard, pegbox, scroll
  const nutY = 10.6, boardEnd = -.6
  g.add(cylinder(V(0, 2.4, .15), V(0, nutY, .15), .42, M.wood, 24, .48))
  const fb = new T.Shape([new T.Vector2(-.45, nutY), new T.Vector2(.45, nutY), new T.Vector2(.82, boardEnd), new T.Vector2(-.82, boardEnd)])
  const board = mesh(new T.ExtrudeGeometry(fb, {depth: .22, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2}), M.ebony)
  board.position.z = .72
  g.add(board)
  g.add(mesh(new T.BoxGeometry(.95, .12, .26), M.ebony).translateY(nutY + .05).translateZ(.86))
  const box = mesh(new T.BoxGeometry(.7, 2.0, .62), M.wood); box.position.set(0, nutY + 1.05, .3); g.add(box)
  const spiral = []
  for (let a = 0; a <= Math.PI * 3.3; a += .08) {
    const r = .62 * Math.exp(-a * .2)
    spiral.push(V(0, nutY + 2.6 + r * Math.sin(a), .3 - r * Math.cos(a)))
  }
  for (const x of [-.24, .24]) {
    const t = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral.map(p => p.clone().setX(x))), 160, .2, 12), M.wood)
    g.add(t)
  }
  for (const [y, side] of [[nutY + .4, -1], [nutY + .85, 1], [nutY + 1.3, -1], [nutY + 1.75, 1]]) {
    g.add(cylinder(V(-.5 * side, y, .3), V(.95 * side, y, .3), .07, M.ebony, 12))
    const knob = mesh(new T.SphereGeometry(.28, 20, 12), M.ebony); knob.scale.set(.5, 1, 1.2); knob.position.set(1.05 * side, y, .3); g.add(knob)
  }
  // Bridge, tailpiece, chinrest, strings
  const bridgeY = cy - .55, bridgeH = .95
  const bridge = new T.Shape([new T.Vector2(-.85, 0), new T.Vector2(.85, 0), new T.Vector2(.72, .55), new T.Vector2(.55, bridgeH), new T.Vector2(-.55, bridgeH), new T.Vector2(-.72, .55)])
  const br = mesh(new T.ExtrudeGeometry(bridge, {depth: .08, bevelEnabled: false}), M.reed)
  br.rotation.x = Math.PI / 2; br.position.set(0, bridgeY + .04, .6 + arch(0, bridgeY - cy))
  g.add(br)
  const tail = new T.Shape([new T.Vector2(-.28, 0), new T.Vector2(.28, 0), new T.Vector2(.55, 3.3), new T.Vector2(-.55, 3.3)])
  const tp = mesh(new T.ExtrudeGeometry(tail, {depth: .18, bevelEnabled: true, bevelThickness: .06, bevelSize: .06}), M.ebony)
  tp.position.set(0, cy - 6.0, .7 + arch(0, -4.5))
  g.add(tp)
  if (!cello) {
    const chin = mesh(new T.SphereGeometry(1.2, 40, 16), M.ebony); chin.scale.set(1.05, .62, .16); chin.position.set(-1.45, cy - 5.95, .66 + arch(-1.45, -5.95)); g.add(chin)
  } else {
    // Endpin that rests on the floor
    g.add(cylinder(V(0, cy - 6.9, -.8), V(0, cy - 7.9, -.8), .2, M.wood, 20), cylinder(V(0, cy - 7.9, -.8), V(0, cy - 9.6, -.8), .07, M.steel, 12))
  }
  violinStrings = []
  const zNut = .72 + .22 + .1, zBridge = .6 + arch(0, bridgeY - cy) + bridgeH + .02
  STRINGS.forEach(([, , ], i) => {
    const xb = -.54 + i * .36, xn = -.3 + i * .2
    const start = V(-.36 + i * .24, cy - 2.85, .92 + arch(0, -2.85)), b = V(xb, bridgeY, zBridge), n = V(xn, nutY, zNut), end = V(xn * .6, nutY + .6, .5)
    const mat = cello ? M.steel : i === 3 && !viola ? M.steel : M.gut
    for (const [p, q] of [[start, b], [b, n], [n, end]]) {
      const s = cylinder(p, q, i === 0 ? .03 : .022, mat, 8)
      if (p === b) s.name = 'touch_string' + i
      g.add(s)
    }
    violinStrings.push({b, n})
  })
  g.position.y = cello ? .9 : -.2
  if (cello) g.scale.setScalar(.92)
  return g
}
function violinPoint(i, step) {
  const {b, n} = violinStrings[i]
  // Distance from the nut for `step` semitones up: L·(1 − 2^(−step/12)).
  const f = 1 - 2 ** (-step / 12)
  return n.clone().lerp(b, f).add(V(0, 0, .05))
}

// ---- Guitar and bass ----------------------------------------------------------
let frets = []
function buildFretted(bass = false) {
  const g = new T.Group()
  const nutY = bass ? 9.6 : 8.6, bridgeY = bass ? -8.6 : -6.6, L = nutY - bridgeY
  const fretY = f => nutY - L * (1 - 2 ** (-f / 12))
  const count = STRINGS.length, nutW = bass ? .9 : 1.15, bridgeW = bass ? 1.75 : 1.9
  const x = (i, y) => (i / (count - 1) - .5) * (nutW + (bridgeW - nutW) * (nutY - y) / L)
  const shape = pts => {
    const s = new T.Shape(), P = pts.map(([a, b]) => new T.Vector2(a, b))
    s.moveTo(P[0].x, P[0].y); s.splineThru(P.slice(1))
    return s
  }
  const slab = (s, depth, mat, z) => {
    const m = mesh(new T.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 4, curveSegments: 48}), mat)
    m.position.z = z
    g.add(m)
    return m
  }
  // Body: the figure of eight of an acoustic guitar, or the two horns of an electric bass.
  if (!bass) {
    const half = [[0, -10.9], [2.5, -10.6], [4.1, -9.2], [4.45, -7.3], [3.9, -5.5], [2.9, -4.2], [2.75, -3.1], [3.3, -1.9], [3.35, -.6], [2.5, .5], [0, .9]]
    const outline = [...half, ...half.slice(1, -1).reverse().map(([a, b]) => [-a, b]), [0, -10.9]]
    slab(shape(outline), 1.3, M.wood, -.9)
    slab(shape(outline.map(([a, b]) => [a * .94, (b + 5) * .95 - 5])), .06, new T.MeshPhysicalMaterial({color: 0xc98a3d, roughness: .35, clearcoat: 1}), .46)
    g.add(disk(V(0, -2.2, .62), V(0, 0, 1), 1.35, .02, M.dark))
    g.add(ring(V(0, -2.2, .64), V(0, 0, 1), 1.55, .09, M.ebony))
    const br = mesh(new T.BoxGeometry(3.1, .55, .28), M.ebony); br.position.set(0, bridgeY, .72); g.add(br)
  } else {
    slab(shape([[0, -11.4], [2.4, -11.1], [3.7, -9.6], [3.5, -7.6], [2.5, -6], [2.4, -4.6], [3.2, -2.6], [3.0, -1.6], [2.0, -2.0], [1.0, -3.0],
      [-1.0, -2.6], [-2.0, -.9], [-3.2, .9], [-3.9, .3], [-3.4, -2.4], [-2.6, -4.6], [-2.9, -6.4], [-3.9, -8.2], [-3.6, -10.1], [-2.2, -11.2], [0, -11.4]]),
      .7, new T.MeshPhysicalMaterial({color: 0x7a1410, roughness: .3, clearcoat: 1, clearcoatRoughness: .1}), -.3)
    for (const y of [-4.7, -6.8]) { const p = mesh(new T.BoxGeometry(2.3, .75, .3), M.ebony); p.position.set(0, y, .7); g.add(p) }
    const br = mesh(new T.BoxGeometry(2.3, .7, .35), M.steel); br.position.set(0, bridgeY, .72); g.add(br)
    for (const [a, b] of [[2.1, -7.9], [2.45, -9.2]]) g.add(disk(V(a, b, .75), V(0, 0, 1), .38, .4, M.steel))
  }
  // Neck, fingerboard, frets and position marks.
  const boardEnd = fretY(bass ? 20 : 19)
  const boardW = y => nutW + (bridgeW - nutW) * (nutY - y) / L + .34
  const neck = shape([[-boardW(nutY) / 2, nutY], [-boardW(boardEnd) / 2, boardEnd]])
  neck.lineTo(boardW(boardEnd) / 2, boardEnd); neck.lineTo(boardW(nutY) / 2, nutY); neck.closePath()
  slab(neck, .5, M.wood, -.1)
  const board = mesh(new T.ExtrudeGeometry(neck, {depth: .2, bevelEnabled: false}), M.ebony); board.position.z = .56; g.add(board)
  for (let f = 1; f <= (bass ? 20 : 19); f++) g.add(cylinder(V(-boardW(fretY(f)) / 2, fretY(f), .78), V(boardW(fretY(f)) / 2, fretY(f), .78), .035, M.steel, 10))
  for (const f of [3, 5, 7, 9, 12, 15, 17]) for (const a of f === 12 ? [-.3, .3] : [0]) g.add(disk(V(a, (fretY(f) + fretY(f - 1)) / 2, .77), V(0, 0, 1), .11, .02, M.pearl))
  g.add(mesh(new T.BoxGeometry(boardW(nutY), .14, .3), M.pearl).translateY(nutY).translateZ(.8))
  // Headstock with one tuner per string.
  const half = count / 2, headH = bass ? 3.4 : 3
  const head = shape([[-boardW(nutY) / 2, nutY], [-(bass ? .85 : 1.15), nutY + headH]])
  head.lineTo(bass ? .85 : 1.15, nutY + headH); head.lineTo(boardW(nutY) / 2, nutY); head.closePath()
  slab(head, .35, M.wood, .05)
  frets = []
  STRINGS.forEach((_, i) => {
    const side = i < half ? -1 : 1, rank = i < half ? i : count - 1 - i
    const y = nutY + .7 + rank * (bass ? 1.3 : .85), post = V(side * (bass ? .45 : .7), y, .65)
    const b = V(x(i, bridgeY), bridgeY, .98), n = V(x(i, nutY), nutY, .95)
    const r = (bass ? .06 : .03) * (1 - i / count * .55)
    const mat = bass || i < 3 ? M.steel : M.gut
    const string = cylinder(b, n, r, mat, 8); string.name = 'touch_string' + i
    g.add(string, cylinder(n, post, r, mat, 8), disk(post, V(0, 0, 1), .11, .5, M.silver))
    g.add(cylinder(V(post.x, y, .25), V(side * 1.55, y, .25), .07, M.silver, 10))
    const knob = mesh(new T.SphereGeometry(.27, 20, 12), bass ? M.steel : M.pearl); knob.scale.set(.6, 1.1, .8); knob.position.set(side * 1.65, y, .25); g.add(knob)
    frets.push({b, n})
  })
  g.userData.fretY = fretY
  g.scale.setScalar(bass ? .95 : 1.02)
  g.position.y = bass ? -.2 : -.3
  return g
}

// ---- Public: show a written note ---------------------------------------------
// Returns {title, lines, tip} for the info panel, or null when the note is out of the chart.
// chord: for the keyboard, the other voices sounding with the note, as [{midi, hand, name}].
export function showNote(midi, chord = []) {
  if (!group) return null
  if (kind === 'hinario') {
    const notes = chord.length ? chord : [{midi, hand: midi < 60 ? 'Mão esquerda' : 'Mão direita'}]
    const playable = notes.filter(n => n.midi >= KEY_LOW && n.midi <= KEY_HIGH)
    if (!playable.length) { highlight([]); return {title: 'Fora do teclado', lines: [], tip: 'O teclado vai do Sol1 ao Dó6.'} }
    const NAMES = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si']
    const name = m => NAMES[m % 12] + (Math.floor(m / 12) - 1)
    const labels = Object.fromEntries(playable.map(n => [String(n.midi), [name(n.midi), n.hand === 'Mão esquerda', 1]]))
    highlight(playable.map(n => String(n.midi)), labels)
    const hand = h => playable.filter(n => n.hand === h).map(n => (n.name && n.name !== h ? n.name + ': ' : '') + name(n.midi)).join(', ')
    return {title: chord.length ? 'Notas tocadas juntas' : isBlack(midi) ? 'Tecla preta' : 'Tecla branca',
      lines: [['Mão esquerda', hand('Mão esquerda') || 'Livre'], ['Mão direita', hand('Mão direita') || 'Livre']],
      tip: 'O Dó central é o Dó4. Verde: mão direita; dourado: mão esquerda.'}
  }
  if (kind === 'trompete') {
    const v = TP[midi]
    if (!v) { highlight([]); return {title: 'Fora da tabela', lines: [], tip: 'Essa nota fica fora da extensão básica do trompete (Fá♯3 a Dó6 escritos).'} }
    const labels = Object.fromEntries([1, 2, 3].map(k => [String(k), [String(k), false, 1]]))
    highlight(v.map(String), labels)
    return {title: v.length ? 'Pistões ' + v.join(' + ') : 'Pistões soltos',
      lines: [['Mão direita', v.length ? v.map(k => ['Indicador', 'Médio', 'Anelar'][k - 1] + ' (' + k + ')').join(', ') : 'Nenhum pistão']],
      tip: 'A mesma posição serve para várias notas: o que muda é a vibração dos lábios. Pistão 1 fica mais perto da boca.'}
  }
  if (kind === 'clarinete') {
    const keys = clarinet(midi)
    if (!keys) { highlight([]); return {title: 'Fora da tabela', lines: [], tip: 'A tabela básica vai do Mi3 ao Dó6 escritos.'} }
    const labels = {}
    for (const k of keys) labels[k] = [CL_KEYS[k][0], !/^[LR][123]$/.test(k), ['T', 'R', 'LE', 'LF#', 'LC#'].includes(k) || k.startsWith('L') ? -1 : 1]
    highlight(keys, labels)
    const left = keys.filter(k => ['T', 'R', 'A', 'G#', 'L1', 'L2', 'L3', 'LE', 'LF#', 'LC#'].includes(k))
    const right = keys.filter(k => !left.includes(k))
    return {title: keys.length ? (keys.includes('R') ? 'Registro clarim' : 'Registro chalumeau') : 'Todas abertas',
      lines: [['Mão esquerda', left.map(k => CL_KEYS[k][1]).join(', ') || 'Livre'], ['Mão direita', right.map(k => CL_KEYS[k][1]).join(', ') || 'Livre']],
      tip: keys.includes('R') ? 'A chave de registro sobe a nota uma décima segunda: a digitação é a mesma do registro grave.' : 'Cubra bem os orifícios com a polpa dos dedos.'}
  }
  if (kind === 'flauta') {
    const keys = flute(midi)
    if (!keys) { highlight([]); return {title: 'Fora da tabela', lines: [], tip: 'A tabela básica vai do Dó4 ao Lá6.'} }
    const labels = {}
    for (const k of keys) labels[k] = [FL_KEYS[k][0], !/^[LR][123]$/.test(k), 1]
    highlight(keys, labels)
    const left = keys.filter(k => ['T', 'L1', 'L2', 'L3', 'G#'].includes(k)), right = keys.filter(k => !left.includes(k))
    return {title: midi < 74 ? 'Primeira oitava' : midi < 86 ? 'Segunda oitava' : 'Terceira oitava',
      lines: [['Mão esquerda', left.map(k => FL_KEYS[k][1]).join(', ') || 'Livre'], ['Mão direita', right.map(k => FL_KEYS[k][1]).join(', ') || 'Livre']],
      tip: midi < 74 ? 'Sopre com o ar morno e lento. A chave do Mi♭ fica apertada em quase todas as notas.'
        : midi < 86 ? 'Mesma digitação da primeira oitava: dirija o ar um pouco mais para frente e mais rápido.' : 'Notas agudas: lábios mais fechados e ar mais rápido.'}
  }
  if (FRETTED.includes(kind)) {
    for (const x of extras) { group.remove(x); x.geometry.dispose() }
    extras = []
    delete anchors.finger
    const pos = fretted(midi)
    if (!pos || pos.fret > 19) { highlight([]); return {title: 'Fora do braço', lines: [], tip: 'Essa nota fica fora do braço do instrumento.'} }
    const {string, fret} = pos, {b, n} = frets[string], fretY = group.userData.fretY
    // Press just behind the fret; an open string is only plucked, near the body.
    const y = fret ? fretY(fret) + (fretY(fret - 1) - fretY(fret)) * .35 : kind === 'baixo' ? -5.7 : -3.2
    const point = b.clone().lerp(n, (y - b.y) / (n.y - b.y))
    const marker = mesh(new T.SphereGeometry(.24, 20, 12), M.mint, 'touch_finger')
    marker.position.copy(point).add(V(0, 0, .12))
    group.add(marker)
    anchors.finger = {o: marker, m: M.mint}
    extras.push(marker)
    const low = string < STRINGS.length / 2
    highlight(['finger', 'string' + string], {finger: [fret ? 'Casa ' + fret : 'Solta', false, low ? -1 : 1], ['string' + string]: [STRINGS[string][1], true, low ? 1 : -1]})
    const finger = fret > 4 ? 'Mude a mão de posição' : ['Nenhum dedo', 'Dedo 1 (indicador)', 'Dedo 2 (médio)', 'Dedo 3 (anelar)', 'Dedo 4 (mínimo)'][fret]
    return {title: 'Corda ' + STRINGS[string][1] + (fret ? ' · casa ' + fret : ' solta'),
      lines: [['Corda', STRINGS[string][1] + ' (' + STRINGS[string][0] + ')'], ['Casa', fret ? String(fret) : 'Corda solta'], ['Mão esquerda', finger]],
      tip: fret ? 'Aperte logo antes do traste, do lado da cabeça do braço, para a corda não trastejar.' : 'Toque a corda sem apertar nenhuma casa.'}
  }
  if (BOWED.includes(kind)) {
    for (const x of extras) { group.remove(x); x.geometry.dispose() }
    extras = []
    delete anchors.finger
    const pos = violin(midi)
    const lowest = {violino: 'Sol3', viola: 'Dó3', violoncelo: 'Dó2'}[kind]
    if (!pos) { highlight([]); return {title: 'Fora da tabela', lines: [], tip: 'A corda solta mais grave é ' + lowest + '.'} }
    const {string, step} = pos
    // Put a marker on the fingering point.
    const marker = mesh(new T.SphereGeometry(.2, 20, 12), M.mint, 'touch_finger')
    marker.position.copy(step ? violinPoint(string, step) : violinStrings[string].b.clone().lerp(violinStrings[string].n, .55).add(V(0, 0, .05)))
    group.add(marker)
    anchors.finger = {o: marker, m: M.mint}
    const names = kind === 'violoncelo' ? FINGER_CELLO : FINGER, top = names.length - 1
    const finger = step <= top ? names[step].split(' ')[0] : '↑'
    const ids = ['finger', 'string' + string]
    const labels = {finger: [step ? finger : 'Solta', false, string < 2 ? -1 : 1], ['string' + string]: [STRINGS[string][1], true, string < 2 ? 1 : -1]}
    extras.push(marker)
    highlight(ids, labels)
    return {title: 'Corda ' + STRINGS[string][1] + (step ? ' · dedo ' + (step <= top ? names[step] : 'em posição alta') : ' solta'),
      lines: [['Corda', STRINGS[string][1] + ' (' + STRINGS[string][0] + ')'], ['Mão esquerda', step === 0 ? 'Nenhum dedo' : step <= top ? 'Dedo ' + names[step] : 'Posição mais alta']],
      tip: step > top ? 'Essa nota pede uma posição mais alta no espelho.'
        : kind === 'violoncelo' ? 'Primeira posição. Os dedos ficam a um semitom um do outro; na extensão, o 1 recua ou o 4 avança.'
        : 'Primeira posição. Dedo baixo fica mais perto da voluta; alto, mais perto do cavalete.'}
  }
  return null
}
