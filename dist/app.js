import {keys as aux,natural,sharp} from './guia.js'
const $=s=>document.querySelector('#'+s)
function icon(path){return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+path+'"/></svg>'}
for(let [id,d] of Object.entries({listen:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17h.01',reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',drag:'M5 7C-2 10 1 16 12 16s14-6 7-9 M9 12l4 4-4 4 M12 3v6',explore:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',train:'M9 17V5l11-2v12 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'}))$(id).insertAdjacentHTML('afterbegin',icon(d))
$('help').onclick=()=>document.querySelector('dialog').showModal();$('close').onclick=()=>document.querySelector('dialog').close()
let flats=true,focusKey=()=>{}
const notes=()=>flats?natural:sharp
const ranges=[[58,71],[72,83],[84,89]], name=n=>notes()[n%12],oct=n=>Math.floor(n/12)-1
const base=['2','','123567','123567e','12356','1235','1236','123','123G','12','1bis','1']
function fing(n){if(n<62)return '123567'+['cb','cB','c','cC'][n-58];if(n>=86)return 'O'+['D','DE','DEs','DEFs'][n-86];return (n>=74?'O':'')+base[n%12]}
const tips={58:'Mínimo esquerdo na chave de Si♭ grave e mínimo direito na de Dó grave.',59:'Mínimo esquerdo na chave de Si grave e mínimo direito na de Dó grave.',60:'Use o mínimo direito na chave de Dó grave. Relaxe a garganta e mantenha o ar constante.',61:'Use o mínimo esquerdo na chave de Dó♯ grave e o mínimo direito na de Dó grave.',86:'Acione a chave de Ré com a palma esquerda.',87:'Pressione as chaves de Ré e Mi♭ com a palma esquerda.',88:'Acione Ré e Mi♭ com a palma esquerda. Use a lateral do indicador direito sem pressionar a pérola 5.',89:'Use as três chaves de palma e o Mi lateral. Deixe a pérola 5 livre.'}
let n=67,range=0,quiz=false,done=false,highlight=()=>{}
function spelling(useFlats){
 flats=useFlats
 for(const [id,value] of [['flat',flats],['sharp',!flats]])$(id).setAttribute('aria-pressed',value)
 const alt=(flats?sharp:natural)[n%12]
 $('alias').textContent=(!quiz||done)&&alt!==name(n)?'Também '+alt+oct(n):''
 if(!quiz||done)$('note').innerHTML=name(n)+'<span>'+oct(n)+'</span>'
 ;[...$('keys').children].forEach((b,j)=>{const i=ranges[range][0]+j;b.innerHTML=name(i)+'<sub>'+oct(i)+'</sub>'})
}
$('flat').onclick=()=>spelling(true)
$('sharp').onclick=()=>spelling(false)
function show(){
 const lowA=scoring&&n===57
 let f=fing(lowA?69:n),hint=tips[n]||['Use só o dedo médio da mão esquerda nas chaves principais.','Deixe livres todas as chaves principais. Mantenha os dedos perto das pérolas.','Feche as seis chaves principais com as pontas dos dedos, sem fazer força.','Pressione também a chave de Mi♭ com o mínimo direito.','Deixe o anelar direito livre e mantenha os outros dedos relaxados.','Na mão direita, pressione apenas a chave do indicador.','Na mão direita, use apenas o dedo médio. Deixe o indicador solto.','Pressione as três chaves principais da mão esquerda. Deixe a mão direita relaxada.','Acione a chave de Sol♯ com o mínimo esquerdo.','Pressione o indicador e o médio da mão esquerda. Mantenha o anelar livre.','Cubra a chave de Si e a pequena chave bis com o mesmo indicador esquerdo.','Use apenas o indicador esquerdo nas chaves principais.'][n%12]
 if(lowA)hint='O Lá3 fica abaixo do alcance do sax alto. A digitação mostra o Lá4 como alternativa.'
 $('label').textContent=lowA?'DIGITAÇÃO ALTERNATIVA · LÁ4':scoring?'NOTA ATUAL':quiz?'QUAL É A NOTA?':'NOTA SELECIONADA'
 $('note').innerHTML=quiz&&!done?'?':name(n)+'<span>'+oct(n)+'</span>'
 $('hands').innerHTML=['esquerda','direita'].map((h,j)=>'<div class="hand"><strong>Mão<br>'+h+'</strong>'+['Indicador','Médio','Anelar','Mínimo'].map((d,i)=>{
 let k=i+1+j*4,on=k===4?/[GCBb]/.test(f.replace('bis','')):k===8?/[ce]/.test(f):f.includes(k)||k===5&&f.includes('s')&&!f.includes('bis')
 return '<div class="finger '+(on?'on':'')+'" aria-label="'+d+(on?' pressionado':' livre')+'"><b>'+k+'</b>'+(k===5&&n>=88?'Ind. lateral':d)+'</div>'}).join('')+'</div>').join('')
 $('oct').className=f.includes('O')?'on':'';$('oct').textContent=f.includes('O')?'Use o polegar esquerdo':'Solta'
 $('tip').innerHTML=icon('M9 18h6M10 21h4M9 15c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8z')+(quiz&&!done?'Observe os dedos em verde e a chave de oitava. Escolha a nota correspondente.':hint)
 $('tabs').replaceChildren();$('keys').replaceChildren();$('feedback').textContent=''
 $('choose').textContent=quiz?'Escolha sua resposta':'Selecione uma nota'
 ;['Graves','Médias','Agudas'].forEach((t,i)=>{let b=document.createElement('button');b.textContent=t;b.className=range===i?'active':'';b.onclick=()=>{range=i;if(quiz)random();else{n=ranges[i][0];show()}};$('tabs').append(b)})
 for(let i=ranges[range][0];i<=ranges[range][1];i++){let b=document.createElement('button');b.className=i===n&&(!quiz||done)?'active':name(i).length>2&&/[♭♯]/.test(name(i))?'sharp':'';b.innerHTML=name(i)+'<sub>'+oct(i)+'</sub>';b.onclick=()=>{
 if(!quiz){n=i;show()}else if(!done){if(i!==n){$('feedback').textContent='Tente de novo. Compare as chaves pressionadas.';b.style.borderColor='#ed886c'}else{done=true;show();$('feedback').innerHTML='Acertou! <button id="next">Próxima nota</button>';$('next').onclick=random}}};$('keys').append(b)}
 spelling(flats)
 const ids=f.replace('bis','').split('').concat(f.includes('bis')?['bis']:[])
 const others=ids.filter(k=>aux[k])
 $('extras').replaceChildren()
 if(others.length){
  let title=document.createElement('strong');title.innerHTML='Chaves auxiliares <small>Toque para ampliar</small>';$('extras').append(title)
  let list=document.createElement('div');$('extras').append(list)
  for(const k of others){
   let b=document.createElement('button'),[label,hand]=aux[k]
   b.dataset.focus=k;b.setAttribute('aria-pressed','false')
   b.title='Toque para ampliar ou voltar';b.innerHTML='<b>'+label+'</b><span>'+hand+'</span>'
   b.onclick=()=>{focusKey(k);if(matchMedia('(max-width:760px)').matches)$('viewer').scrollIntoView({block:'center'})}
   list.append(b)
  }
 }
 highlight(ids)
}
function random(){let [a,b]=ranges[range],old=n;do n=a+Math.floor(Math.random()*(b-a+1));while(n===old);done=false;show()}
function mode(q){leaveScore();quiz=q;done=false;$('explore').className=q?'':'active';$('train').className=q?'active':'';q?random():show()}
$('explore').onclick=()=>mode(false);$('train').onclick=()=>mode(true)
let audio,wave,scoring=false,pending=false,audioRequest=0
const voices=new Set()
function audioStatus(message=''){
 for(const id of ['audio-status','player-status']){
  const el=$(id)
  el.textContent=message
  el.hidden=!message||(id==='player-status')!==scoring
 }
}
async function prepareAudio(){
 // iOS defaults to an ambient session; explicit playback is more appropriate
 // for a music tutor and does not depend on the silent switch where supported.
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)throw Error('Web Audio indisponível')
 audio??=new Context({latencyHint:'interactive'})
 if(audio.state!=='running'){
  // Call resume and start a silent buffer directly in the tap handler,
  // before yielding to the promise (Safari's user-activation requirement).
  const resumed=audio.resume()
  const buffer=audio.createBufferSource()
  buffer.buffer=audio.createBuffer(1,1,audio.sampleRate)
  buffer.connect(audio.destination)
  buffer.onended=()=>buffer.disconnect()
  buffer.start(0)
  let timeout
  try{
   await Promise.race([resumed,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Áudio não ativado')),4000)})])
  }finally{clearTimeout(timeout)}
 }
 if(audio.state!=='running')throw Error('Áudio não ativado')
 wave??=audio.createPeriodicWave(new Float32Array(10),new Float32Array([0,1,.63,.42,.26,.13,.15,.08,.04,.03]))
}
function silence(){
 for(const o of voices){o.disconnect();try{o.stop()}catch(e){}}
 voices.clear()
}
function audioError(error){
 console.warn('SaxLab: áudio',error)
 audioStatus('Não foi possível ativar o áudio. Verifique o volume e o modo silencioso e toque novamente.')
}
$('listen').onclick=async()=>{
 pause()
 const request=audioRequest,midi=n
 audioStatus()
 try{
  await prepareAudio()
  if(request!==audioRequest)return
  sound(midi,audio.currentTime+.04,1.4)
 }catch(error){if(request===audioRequest)audioError(error)}
}
function sound(midi,t,seconds){
 const o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=440*2**((midi-9-69)/12)
 o.setPeriodicWave(wave)
 g.gain.setValueAtTime(0,t)
 g.gain.linearRampToValueAtTime(.24,t+Math.min(.012,seconds*.25))
 g.gain.linearRampToValueAtTime(.18,t+seconds*.78)
 g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
 o.connect(g).connect(audio.destination)
 voices.add(o)
 o.onended=()=>{voices.delete(o);g.disconnect()}
 o.start(t)
 o.stop(t+seconds)
}
show()
import('./model.js').then(m=>{highlight=m.highlight;focusKey=m.focusKey;show()}).catch(e=>{console.error(e);$('model').innerHTML='<p style="padding:90px 25px">Ative o WebGL no navegador para ver o sax 3D. O guia de dedos continua disponível.</p>'})

import {songs,arrangement} from './songs.js?v=135'
let song=arrangement(songs[0]),index=0,playing=false,ended=false,page='',frame,remaining=0,savedFlats
songs.forEach(({title},i)=>$('song').add(new Option(title,i)))
const unit=()=>30/Number($('tempo').value)
function drawScore(){
 const {bars,key,events}=song
 const m=events[index].m
 const verse=song.lyrics
 $('verse').hidden=!verse
 const narrow=$('staff').clientWidth<(verse?740:580)
 const pickup=song.beats===3
 const lineSize=pickup?5:4
 // In 4/4 with a pickup, the first line also carries the pickup bar.
 const lead=song.pickup&&!pickup?1:0
 const local=m%(song.barsPerVerse||Infinity),verseStart=m-local
 const lineStart=lead?verseStart+(local<=lineSize?0:lead+Math.floor((local-lead)/lineSize)*lineSize):m-m%lineSize
 const lineLen=lead&&lineStart===verseStart?lineSize+1:lineSize
 const nextHalf=narrow && m-lineStart>=lineLen-2
 const first=lineStart+(nextHalf?lineLen-2:0)
 const count=narrow?(nextHalf?2:lineLen-2):lineLen
 const measure=k=>pickup?Math.floor(k/5)*4+k%5:song.pickup?k%(song.barsPerVerse||Infinity):k+1
 const position=k=>measure(k)===0?'Anacruse':'Compasso '+measure(k)
 const number=first+':'+count
 if(page!==number){
  page=number
  let abc='X:1\nM:'+song.beats+'/4\nL:1/8\nK:'+key+'\n'+bars.slice(first,first+count).join(' | ')+(first+count===bars.length?' |]':' |')
  if(verse){
   const words=verse.filter((_,j)=>events[j].m>=first&&events[j].m<first+count)
   abc+='\nw: '+words.join(' ').replaceAll('- ','-')
  }
  ABCJS.renderAbc('staff',abc,{responsive:'resize',formatting:{vocalfont:'Arial 15'},staffwidth:narrow?434:868,add_classes:true,paddingtop:6,paddingbottom:9,paddingleft:6,paddingright:6,foregroundColor:'#eef3f5'})
  const start=events.findIndex(e=>e.m===first)
  const groups=[...$('staff').querySelectorAll('.abcjs-note')]
  const boxes=groups.map(g=>g.querySelector('.abcjs-notehead')?.getBBox()||g.getBBox())
  const change=song.passingChord
  if(change){
   const i=groups.findIndex((_,i)=>{
    const e=events[start+i]
    return e.m%(song.barsPerVerse||Infinity)===change.bar &&
     events.slice(start,start+i).filter(x=>x.m===e.m).reduce((t,x)=>t+x.duration,0)===(change.beat-1)*2
   })
   const base=groups[i]?.querySelector('.abcjs-chord')
   if(base&&boxes[i+1]){
    const passing=base.cloneNode(false)
    passing.textContent=change.label
    base.after(passing)
    const a=base.getBBox(),b=passing.getBBox()
    const left=groups[i-1].querySelector('.abcjs-chord').getBBox()
    const right=groups[i+1].querySelector('.abcjs-chord').getBBox()
    const x=left.x+left.width+4
    const scale=Math.min(1,(right.x-x-8)/(a.width+b.width))
    const offset=Math.min(a.x,right.x-8-(a.width+b.width)*scale)
    base.setAttribute('transform','translate('+(offset-a.x*scale)+' 0) scale('+scale+' 1)')
    passing.setAttribute('transform','translate('+(offset+4+(a.width-b.x)*scale)+' 0) scale('+scale+' 1)')
   }
  }
  groups.forEach((g,i)=>{
   const j=start+i, pitch=events[j].midi,b=boxes[i],x=b.x+b.width/2
   const hit=document.createElementNS(g.namespaceURI,'rect')
   for(const [k,v] of Object.entries({x:x-14,y:b.y-11,width:28,height:31,rx:7,class:'halo'}))hit.setAttribute(k,v)
   g.prepend(hit)
   g.dataset.event=j
   g.setAttribute('role','button')
   g.setAttribute('tabindex','0')
   g.setAttribute('aria-label',name(pitch)+oct(pitch)+', '+position(events[j].m).toLowerCase())
   g.onclick=()=>seek(j)
   g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();seek(j)}}
  })
 }
 $('staff').querySelector('.current')?.classList.remove('current')
 $('staff').querySelector('[data-event="'+index+'"]')?.classList.add('current')
 if(verse){
  let syllable=index
  while(verse[syllable]==='*')syllable--
  $('staff').querySelector('.sung')?.classList.remove('sung')
  $('staff').querySelector('[data-event="'+syllable+'"]')?.classList.add('sung')
 }
 const stanza=verse?(song.firstVerse+Math.floor(m/song.barsPerVerse))+'ª estrofe · ':''
 $('progress').textContent=stanza+position(m)+(measure(m)?' de '+measure(bars.length-1):'')
 $('now').textContent=name(n)+oct(n)+(n===57?' · Toque Lá4':'')+(ended?' · Fim':'')
 $('prev').disabled=index===0
 $('forward').disabled=index===events.length-1
}
function display(){
 flats=!['D','G'].includes(song.key)
 n=song.events[index].midi
 range=Math.max(0,ranges.findIndex(([low,high])=>n>=low&&n<=high))
 show()
 drawScore()
}
function controls(){
 $('play').textContent=pending?'Cancelar':playing?'Ⅱ Pausar':ended?'▶ Repetir':'▶ Tocar'
}
// The rendering clock can lead the speakers, especially on wireless outputs.
function audibleTime(){
 const stamp=audio.getOutputTimestamp?.()
 const now=audio.currentTime
 if(stamp?.performanceTime>0 && stamp.contextTime>0){
  const age=(performance.now()-stamp.performanceTime)/1000
  if(Math.abs(age)<.25)return Math.min(now,stamp.contextTime+age)
 }
 return now-(audio.outputLatency||0)-(audio.baseLatency||0)
}
let lastUnit,firstTime
const ends=[]
function pause(){
 audioRequest++
 pending=false
 audioStatus()
 if(playing){
  const before=index
  const time=Math.max(firstTime,audibleTime())
  while(index+1<ends.length && ends[index]<=time)index++
  remaining=Math.max(0,(ends[index]-time)/lastUnit)
  if(index!==before)display()
 }
 playing=false
 cancelAnimationFrame(frame)
 silence()
 controls()
}
function tick(){
 const time=audibleTime()
 const previous=index
 while(index+1<ends.length && ends[index]<=time)index++
 if(previous!==index)display()
 if(time>=ends[index]){
  pause();ended=true;remaining=0;controls();drawScore();return
 }
 frame=requestAnimationFrame(tick)
}
async function start(){
 const request=++audioRequest
 pending=true
 audioStatus('Ativando áudio…')
 controls()
 try{
  await prepareAudio()
 }catch(error){
  if(request===audioRequest){pending=false;controls();audioError(error)}
  return
 }
 if(request!==audioRequest)return
 pending=false
 audioStatus()
 silence()
 if(ended){index=0;remaining=0;ended=false}
 playing=true
 lastUnit=unit()
 ends.length=song.events.length
 firstTime=audio.currentTime+.04
 let at=firstTime
 for(let j=index;j<song.events.length;j++){
  const event=song.events[j]
  const length=(j===index&&remaining?remaining:event.duration)*lastUnit
  sound(event.midi,at,length)
  at+=length
  ends[j]=at
 }
 remaining=0
 display()
 controls()
 frame=requestAnimationFrame(tick)
}
function seek(j,play=playing||pending){
 pause();index=j;remaining=0;ended=false
 if(play)start()
 else{display();controls()}
}
$('play').onclick=()=>playing||pending?pause():start()
$('restart').onclick=()=>seek(0)
$('prev').onclick=()=>seek(index-1)
$('forward').onclick=()=>seek(index+1)
function loadScore(resume){
 pause()
 song=arrangement(songs[$('song').value],$('verse').value)
 page=''
 seek(0,resume)
}
$('verse').onchange=()=>loadScore(playing||pending)
$('song').onchange=()=>{ $('verse').value='all'
 $('tempo').value=songs[$('song').value].bpm??90
 updateTempo()
 loadScore(false) }
function updateTempo(){
 const tempo=$('tempo'),value=Number(tempo.value)
 $('bpm').textContent=value+' BPM'
 $('tempo-down').disabled=value<=Number(tempo.min)
 $('tempo-up').disabled=value>=Number(tempo.max)
}
function changeTempo(delta){
 const tempo=$('tempo'),previous=Number(tempo.value)
 tempo.value=String(Math.min(Number(tempo.max),Math.max(Number(tempo.min),previous+delta)))
 if(Number(tempo.value)!==previous)$('tempo').oninput()
}
$('tempo').oninput=()=>{
 updateTempo()
 if(playing){pause();start()}
}
$('tempo-down').onclick=()=>changeTempo(-1)
$('tempo-up').onclick=()=>changeTempo(1)
$('tempo').value=song.bpm??90
updateTempo()
$('scores').onclick=()=>{
 if(scoring)return
 savedFlats=flats;quiz=done=false;scoring=true
 document.body.classList.add('reading')
 $('player').hidden=false
 $('explore').className=$('train').className=''
 $('scores').className='active'
 if($('pins').textContent==='Mostrar dedos')$('pins').click()
 $('reset').click()
 display()
}
function leaveScore(){
 if(!scoring)return
 pause();scoring=false;flats=savedFlats
 if(n===57)n=69
 document.body.classList.remove('reading')
 $('scores').className=''
 $('player').hidden=true
}
new ResizeObserver(()=>{if(scoring)drawScore()}).observe($('staff'))
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||pending))pause()})

if(['#1','#2','#126'].includes(location.hash)){
 $('song').value=String(songs.findIndex(s=>s.title.startsWith(location.hash.slice(1)+' ·')))
 $('song').onchange()
 $('scores').click()
}
