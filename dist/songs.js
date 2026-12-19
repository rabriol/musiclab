// One bar per string, eighth-note units. Lowercase starts at C5.
const opening=['F3 G A2 G2','B2 A2 GE F2','d2 c2 B2 A2','G2 AF c4']
const star=['C2 C2 G2 G2','A2 A2 G4','F2 F2 E2 E2','D2 D2 C4']
const middle=['G2 G2 F2 F2','E2 E2 D4']
export const songs=[
 ['1 · Altamente os céus proclamam','F',[...opening,...opening,
 'G2 A2 GE C2','B2 A2 GE C2','c2 B2 A3 A','=B3 B c4',
 'f3 e d2 c2','d3 c cB A2','G2 AB cd BG','F2 AG F4']],
 ['Ode à alegria','C',['E2 E2 F2 G2','G2 F2 E2 D2','C2 C2 D2 E2','E3 D D4',
 'E2 E2 F2 G2','G2 F2 E2 D2','C2 C2 D2 E2','D3 C C4']],
 ['Brilha, brilha, estrelinha','C',[...star,...middle,...middle,...star]]
].map(([title,key,bars])=>{
 const events=bars.flatMap((bar,m)=>{
  let natural=false
  const notes=Array.from(bar.matchAll(/(=?)([CDEFGABcdef])([234]?)/g),([,sign,p,d])=>{
   if(sign)natural=true
   const midi=[60,62,64,65,67,69,71,72,74,76,77]['CDEFGABcdef'.indexOf(p)]-(key==='F'&&p==='B'&&!natural?1:0)
   return {midi,m,duration:Number(d||1)}
  })
  if(notes.reduce((a,b)=>a+b.duration,0)!==8)throw Error(title+' '+m)
  return notes
 })
 return {title,key,bars,events}
})
