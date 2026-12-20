// One bar per string, eighth-note units. Lowercase starts at C5.
const opening=['D3 E F2 E2','G2 F2 EC D2','B2 A2 G2 F2','E2 FD A4']
const star=['C2 C2 G2 G2','A2 A2 G4','F2 F2 E2 E2','D2 D2 C4']
const middle=['G2 G2 F2 F2','E2 E2 D4']
// Nettleton. Each printed line splits a 3/4 bar into a pickup and a half note.
const refrain=['G F','E2 E2 G B','F2 F2 G B','c2 B2 G F','E4']
const bridge=['B c/d/','e2 d2 c B','cB G2 B c/d/','e2 d2 c B','d4']
export const songs=[
 ['1 · Altamente os céus proclamam · Louvores ao Rei','D',[...opening,...opening,
 'E2 F2 EC A,2','G2 F2 EC A,2','A2 G2 F3 F','^G3 G A4',
 'd3 c B2 A2','B3 A AG F2','E2 FG AB GE','D2 FE D4']],
 // Louvores ao Rei, nº 2 (Leoni), written as in the hymnal (G major, like hymn 1).
 // Pickup of one beat; the last bar keeps the remaining three.
 ['2 · Ao Deus de Abraão louvai · Louvores ao Rei','G',[
 'B,2','E2 F2 G2 A2','B6 G2','A2 B2 c2 d2','B6 F2',
 'G2 A2 B2 c2','d2 F2 G2 c2','B4 A4','G6 G2',
 'B2 B2 B2 B2','A6 GF','EF GA B2 E2','F6 B,2',
 'E2 F2 G2 A2','B2 AB c2 BA','G4 F4','E6'],4,2],
 ['126 · Fonte de toda bênção','Eb',[...refrain,...refrain,...bridge,...refrain],3],
 ['Ode à alegria','C',['E2 E2 F2 G2','G2 F2 E2 D2','C2 C2 D2 E2','E3 D D4',
 'E2 E2 F2 G2','G2 F2 E2 D2','C2 C2 D2 E2','D3 C C4']],
 ['Brilha, brilha, estrelinha','C',[...star,...middle,...middle,...star]],
 ['Escala de Dó maior','C',['C2 D2 E2 F2','G2 A2 B2 c2','B2 A2 G2 F2','E2 D2 C4']]
].map(([title,key,bars,beats=4,pickup=0])=>{
 const events=bars.flatMap((bar,m)=>{
  const signature={D:{F:1,C:1},G:{F:1},Eb:{B:-1,E:-1,A:-1},C:{}}[key]
  const accidentals=new Map()
  const notes=Array.from(bar.matchAll(/([=^_]?)([A-Ga-g])([,']*)([2346/]?)/g),([,sign,p,octaves,d])=>{
   const letter=p.toUpperCase(),pitch=p+octaves
   if(sign)accidentals.set(pitch,{'=':0,'^':1,'_':-1}[sign])
   const offset=accidentals.get(pitch)??signature[letter]??0
   const midi={C:60,D:62,E:64,F:65,G:67,A:69,B:71}[letter]+12*((octaves.startsWith(',')?-octaves.length:octaves.length)+Number(p!==letter))+offset
   return {midi,m,duration:d==='/'?.5:Number(d||1)}
  })
  const expected=beats===3?[2,6,6,6,4][m%5]:pickup&&m===0?pickup:pickup&&m===bars.length-1?beats*2-pickup:beats*2
  if(notes.reduce((a,b)=>a+b.duration,0)!==expected)throw Error(title+' '+m)
  return notes
 })
 return {title,key,bars,events,beats,pickup}
})

// Louvores ao Rei, nº 1. Add chord labels only after parsing the solo voice.
songs[0].bpm=105
// The bass changes halfway through the sustained G in bar 11.
songs[0].passingChord={bar:10,beat:2,label:'A7'}
const harmony=[
 ['D','A7/D','D','A'],['A7/C#','D','A7',null,'D'],
 ['G','D/F#','A7/C#','D'],['G','E7/G#',null,'A']
]
const chords=[...harmony,...harmony,
 ['A','D/A','A'],['A7/C#','D','A'],['F#m','Em/G','Bm'],['E7',null,'A'],
 ['D/F#',null,'G','D'],['G','D/F#','A/E',null,'D'],
 ['A','A/G',null,'D/F#',null,'G'],['D/A','A7',null,'D']
]
function addChords(score,chords){
 score.bars=score.bars.map((bar,m)=>{
  let i=0
  return bar.replace(/[=^_]?[A-Ga-g]/g,note=>{
   const chord=chords[m][i++]
   return chord?'"'+chord+'"'+note:note
  })
 })
}
addChords(songs[0],chords)

// Louvores ao Rei, nº 2. Chords as printed in the hymnal.
songs[1].bpm=100
// B7 enters on the last beat of the penultimate bar, under the held F#.
songs[1].passingChord={bar:15,beat:3,label:'B7'}
addChords(songs[1],[
 ['Em'],[null,'B/D#','Em','C'],['B','G/B'],['C','E/B','Am','D'],['G','B'],
 ['Em','D','G','C/E'],['G/B','D7','Em','C'],['G/D','D7'],['G',null],
 [null,'B7/D#','Em','G/B'],['D','B7/D#',null],['Em',null,'C',null,'G','Am6'],['B',null],
 ['Em/G','B','Em','D'],['G','Am/C',null,'E/B','Am','D7/A'],['Em/B','B'],['Em']
])

// Asterisk sustains the preceding syllable. Tilde joins words on one note.
songs[0].verses=[
 ['Al- ta- men- te~os','céus pro- cla- * mam','Seu di- vi- no','Cri- a- * dor',
  'A- nun- ci- a~o','fir- ma- men- * to','Tu- as o- bras,','ó Se- * nhor!',
  'In- ces- san- * tes,','noi- te~e di- * a','Dão si- nais do','Teu po- der,',
  'Sem pa- la- vras','pro- cla- man- * do:','“Deus é ex- cel- * so *','no sa- * ber”.'],
 ['Ma- jes- to- so,~o','Sol ca- mi- * nha','Pe- los céus com','res- plen- * dor,',
  'E- xul- tan- do~em','seu per- cur- * so','En- che~o mun- do','de ca- * lor!',
  'Tu- a lei, * quão','pre- ci- o- * sa!','Bri- lha mais que~a','cla- ra luz.',
  'Es- cla- re- ce~as','nos- sas men- * tes,','Gui- a as al- * mas *','a Je- * sus.'],
 ['Eis as fon- tes','cris- ta- li- * nas','D’á- guas vi- vas','a jor- * rar',
  'Ne- las po- dem','vir teus fi- * lhos','Su- a se- de','sa- ci- * ar.',
  'Que fe- li- * zes','ha- bi- tan- * tes','Vi- ve- rão p’ra','sem- pre~a- li!',
  'Ó, que paz que','a- le- gri- * a','Há de * ser, * Si- *','ão, em * Ti!']
].map(verse=>verse.flatMap(bar=>bar.split(' ')))

songs[2].verses=[
 ['Ma- nan- cial de to- da ben- ção, Vem o can- to me~ins- pi- rar;',
  'Dons de Deus, que nun- ca ces- sam, Que- ro~em al- to som lou- var;',
  'Oh, en- * si- na~o no- vo can- * to Dos re- * mi- dos lá da luz',
  'Ao Teu ser- vo~e~ao po- vo san- to, P’ra lou- var- mos- Te,~ó Je- sus!'],
 ['Cá meu E- BE- NE- ZER er- go, Pois Je- sus me so- cor- reu;',
  'E por Su- a gra- ça,~es- pe- ro Trans- por- tar- me pa- ra~o céu.',
  'Eu, per- * di- do, pro- cu- rou- * me, Lon- ge * do meu Deus, sem luz;',
  'Ma- cu- la- do~e vil, la- vou- me, Com Seu san- gue,~o bom Je- sus!'],
 ['De- ve- dor à Tu- a gra- ça, Ca- da di- a~e ho- ra sou;',
  'Teu des- ve- lo sem- pre fa- ça Com que~eu a- me~a Ti, Se- nhor.',
  'Eis mi- nha al- ma va- ci- lan- * te, To- ma- a, pren- de~a com a- mor,',
  'Se- la~o co- ra- ção vo- lan- te Pa- ra~o céu, meu Sal- va- dor!']
].map(lines=>lines.flatMap((line,i)=>{
 const words=line.split(' ')
 const count=songs[2].events.filter(e=>Math.floor(e.m/5)===i).length
 if(words.length!==count)throw Error(line+' '+words.length+' / '+count)
 return words
}))

// Letra do hino 2: preencha cada estrofe com um texto por compasso, uma sílaba por nota.
// Notas por compasso: 1 | 4 2 4 2 | 4 4 2 2 | 4 3 6 2 | 4 6 2 1  (53 no total)
// Hífen junta sílabas da mesma palavra (A- braão), * prolonga a sílaba anterior
// e ~ junta duas palavras na mesma nota (no~a). Estrofes vazias ficam sem letra.
const hymn2=[
 ['Ao','Deus de~A- braão lou-','vai; Do','vas- to Céu Se-','nhor; E-',
  'ter- no~e po- de-','ro- so Pai, e','Deus de~a-','mor. Au-',
  'gus- to Deus Jeo-','vá, Que *','Ter- * ra~e * Céu cri-','ou; Mi-',
  'nh’al- ma~o no- me','lou- va- * rá, Do *','gran- de~Eu','Sou.'],
 ['Ao','Deus de~A- braão lou-','vai; Eis,','por man- da- do','Seu, Dei-',
  'xan- do es- te','mun- do de~ais, i-','rei ao','Céu. O',
  'mun- do des- pre-','zei, Seu *','lu- * cro~e * seu lou-','vor, E',
  'Deus por meu qui-','nhão to- * mei E *','pro- te-','tor.'],
 ['Meu','Deus por Si ju-','rou; E','nE- le con- fi-','ei, E',
  'pa- ra~o Céu que','pre- pa- rou eu','su- bi-','rei. Seu',
  'ros- to hei de','ver, Fir- *','ma- * do~em * Seu a-','mor, E',
  'pa- ra sem- pre~en-','gran- de ce- rei Meu *','Re- den-','tor.']
]
if(hymn2.some(verse=>verse.length)){
 const perBar=songs[1].bars.map((_,m)=>songs[1].events.filter(e=>e.m===m).length)
 songs[1].verses=hymn2.map((verse,v)=>{
  if(verse.length!==perBar.length)throw Error('Hino 2, estrofe '+(v+1)+': '+verse.length+' compassos, esperado '+perBar.length)
  return verse.flatMap((bar,m)=>{
   const words=bar.trim().split(/\s+/)
   if(words.length!==perBar[m])throw Error('Hino 2, estrofe '+(v+1)+', compasso '+m+': '+words.length+' sílabas, esperado '+perBar[m])
   return words
  })
 })
}

// Full written range of the alto saxophone (Bb3–F6), up and back down.
// Spell accidentals as flats, matching the default note names in the guide.
const chromaticPitches=[...Array.from({length:32},(_,i)=>58+i),
 ...Array.from({length:31},(_,i)=>88-i)]
const chromaticNames=['C','_D','D','_E','E','F','_G','G','_A','A','_B','B']
const chromaticEvents=chromaticPitches.map((midi,i)=>({
 midi,m:Math.floor(i/4),duration:i===chromaticPitches.length-1?4:2
}))
const chromaticBars=[]
for(let m=0;m<Math.ceil(chromaticEvents.length/4);m++){
 const accidentals=new Map()
 chromaticBars.push(chromaticEvents.filter(e=>e.m===m).map(({midi,duration})=>{
  const octave=Math.floor(midi/12)-1
  const [letter,flat]=[chromaticNames[midi%12].slice(-1),chromaticNames[midi%12].startsWith('_')]
  const pitch=octave<5?letter+','.repeat(4-octave):letter.toLowerCase()+"'".repeat(octave-5)
  const prefix=flat?'_':accidentals.get(pitch)?'=':''
  accidentals.set(pitch,flat)
  return prefix+pitch+duration
 }).join(' '))
}
songs.push({title:'Escala cromática completa · Si♭ grave a Fá agudo',key:'C',
 bars:chromaticBars,events:chromaticEvents,beats:4})

// Each verse follows the same melody. Keep a single timeline across verses.
export function arrangement(score,selection='all'){
 if(!score.verses)return score
 const {bars,events,verses}=score
 const parts=selection==='all'?verses:[verses[Number(selection)]]
 return {
  ...score,
  bars:parts.flatMap(()=>bars),
  events:parts.flatMap((_,v)=>events.map(e=>({...e,m:e.m+v*bars.length}))),
  lyrics:parts.flat(),
  barsPerVerse:bars.length,
  firstVerse:selection==='all'?1:Number(selection)+1
 }
}
