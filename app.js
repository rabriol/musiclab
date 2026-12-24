import {keys as aux,natural,sharp} from './guia.js'
const $=s=>document.querySelector('#'+s)
function icon(path){return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+path+'"/></svg>'}
for(let [id,d] of Object.entries({listen:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17h.01',reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',drag:'M5 7C-2 10 1 16 12 16s14-6 7-9 M9 12l4 4-4 4 M12 3v6',explore:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',train:'M9 17V5l11-2v12 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'}))$(id).insertAdjacentHTML('afterbegin',icon(d))
$('help').onclick=()=>document.querySelector('dialog').showModal();$('close').onclick=()=>document.querySelector('dialog').close()
const themeButton = $('theme')
function updateTheme(light, persist = false) {
 document.documentElement.dataset.theme = light ? 'light' : 'dark'
 themeButton.setAttribute('aria-pressed', String(light))
 themeButton.title = light ? 'Ativar tema escuro' : 'Ativar tema claro'
 themeButton.querySelector('.theme-icon').innerHTML = light
  ? icon('M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z')
  : icon('M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z')
 if (persist) {
  try { localStorage.setItem('musiclab-theme', light ? 'light' : 'dark') } catch {}
 }
}
updateTheme(document.documentElement.dataset.theme === 'light')
themeButton.onclick = () => updateTheme(document.documentElement.dataset.theme !== 'light', true)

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
 $('listen').disabled=false
 // Notes outside the alto sax range show the same note one or more octaves inside it.
 const alt=scoring&&(n<58||n>89)?n+12*(n<58?Math.ceil((58-n)/12):-Math.ceil((n-89)/12)):null
 const m=alt??n
 let f=fing(m),hint=tips[m]||['Use só o dedo médio da mão esquerda nas chaves principais.','Deixe livres todas as chaves principais. Mantenha os dedos perto das pérolas.','Feche as seis chaves principais com as pontas dos dedos, sem fazer força.','Pressione também a chave de Mi♭ com o mínimo direito.','Deixe o anelar direito livre e mantenha os outros dedos relaxados.','Na mão direita, pressione apenas a chave do indicador.','Na mão direita, use apenas o dedo médio. Deixe o indicador solto.','Pressione as três chaves principais da mão esquerda. Deixe a mão direita relaxada.','Acione a chave de Sol♯ com o mínimo esquerdo.','Pressione o indicador e o médio da mão esquerda. Mantenha o anelar livre.','Cubra a chave de Si e a pequena chave bis com o mesmo indicador esquerdo.','Use apenas o indicador esquerdo nas chaves principais.'][m%12]
 if(alt!==null)hint='Essa nota fica fora da extensão do sax alto. A digitação mostra '+name(alt)+oct(alt)+', '+(alt>n?'uma oitava acima':'uma oitava abaixo')+'.'
 $('label').textContent=alt!==null?'DIGITAÇÃO ALTERNATIVA · '+name(alt).toUpperCase()+oct(alt):scoring?'NOTA ATUAL':quiz?'QUAL É A NOTA?':'NOTA SELECIONADA'
 $('note').innerHTML=quiz&&!done?'?':name(n)+'<span>'+oct(n)+'</span>'
 $('hands').innerHTML=['esquerda','direita'].map((h,j)=>'<div class="hand"><strong>Mão<br>'+h+'</strong>'+['Indicador','Médio','Anelar','Mínimo'].map((d,i)=>{
 let k=i+1+j*4,on=k===4?/[GCBb]/.test(f.replace('bis','')):k===8?/[ce]/.test(f):f.includes(k)||k===5&&f.includes('s')&&!f.includes('bis')
 return '<div class="finger '+(on?'on':'')+'" aria-label="'+d+(on?' pressionado':' livre')+'"><b>'+k+'</b>'+(k===5&&m>=88?'Ind. lateral':d)+'</div>'}).join('')+'</div>').join('')
 $('oct').className=f.includes('O')?'on':'';$('oct').textContent=f.includes('O')?'Use o polegar esquerdo':'Solta'
 $('tip').innerHTML=icon('M9 18h6M10 21h4M9 15c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8z')+(quiz&&!done?'Observe os dedos em destaque e a chave de oitava. Escolha a nota correspondente.':hint)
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
function mode(q){hooks.leave();quiz=q;done=false;$('explore').className='active';$('train').setAttribute('aria-checked',String(q));q?random():show()}
// One page for the instrument: the Praticar switch turns the quiz on and off.
$('explore').onclick=()=>mode(quiz);$('train').onclick=()=>mode(!quiz)
const hooks={leave(){audioRequest++;silence()},pause(){audioRequest++;silence()},sounding(){return null}}
let audio,wave,scoring=false,audioRequest=0
const voices=new Set()
function audioStatus(message=''){
 for(const id of ['audio-status','player-status']){
  const el=$(id)
  el.textContent=message
  el.hidden=!message||(id==='player-status')!==scoring
 }
}
// Recorded samples every minor third; the notes between are the nearest one retuned.
// Each instrument is [folder, lowest, highest sounding note]; 'hinario' is the id of the piano.
const banks={hinario:['piano',33,84],saxalto:['sons/alto_sax',49,80],saxtenor:['sons/tenor_sax',44,75],
 clarinete:['sons/clarinet',50,82],trompete:['sons/trumpet',52,82],flauta:['sons/flute',60,93],
 violino:['sons/violin',55,93],viola:['sons/viola',48,81],violoncelo:['sons/cello',36,69],
 violao:['sons/guitar',40,71],baixo:['sons/bass',28,55]}
const noteFiles=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']
const loaded={},loading={}
// The guide shows the alto sax; in Partituras the selected instrument sounds.
const bankName=()=>scoring?$('instrument').value:'saxalto'
function loadBank(name){
 const [folder,low,high]=banks[name],samples=loaded[name]??=new Map(),jobs=[]
 for(let midi=Math.floor(low/3)*3;midi<=Math.floor((high+2)/3)*3;midi+=3){
  // The piano files name the sharps (Ds4), the others the flats (Eb4).
  const note=noteFiles[midi%12],file=(name==='hinario'?note.replace('Eb','Ds').replace('Gb','Fs'):note)+(Math.floor(midi/12)-1)
  jobs.push({midi,url:folder+'/'+file+'.mp3'})
 }
 return loading[name]??=Promise.all(jobs.map(async({midi,url})=>{
  try{
   if(samples.has(midi))return
   const response=await fetch(url)
   if(!response.ok)throw Error(response.status)
   const data=await response.arrayBuffer()
   const buffer=await new Promise((done,fail)=>audio.decodeAudioData(data,done,fail))
   const wave=buffer.getChannelData(0)
   let peak=0
   for(let i=0;i<wave.length;i+=10)peak=Math.max(peak,Math.abs(wave[i]))
   samples.set(midi,{buffer,peak:peak||1})
  }catch(error){console.warn('MusicLab: som',url,error)}
 // A missing sample is tried again on the next tap.
 })).then(()=>{if(samples.size<jobs.length)delete loading[name]})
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
 // On a slow network, play the synthesized tone instead of making the person wait.
 await Promise.race([loadBank(bankName()),new Promise(done=>setTimeout(done,4000))])
}
function silence(){
 for(const o of voices){o.disconnect();try{o.stop()}catch(e){}}
 voices.clear()
}
function audioError(error){
 console.warn('MusicLab: áudio',error)
 audioStatus('Não foi possível ativar o áudio. Verifique o volume e o modo silencioso e toque novamente.')
}
$('listen').onclick=async()=>{
 hooks.pause()
 silence()
 // In Partituras the note sounds at the real pitch of the followed voice; in the guide, as the sax sounds.
 const request=++audioRequest,midi=hooks.sounding()??n-9
 audioStatus()
 try{
  await prepareAudio()
  if(request!==audioRequest)return
  sound(midi,audio.currentTime+.04,1.4)
 }catch(error){if(request===audioRequest)audioError(error)}
}
function sound(midi,t,seconds,level=1){
 const samples=loaded[bankName()]
 let near
 for(const m of samples?.keys()??[])if(near===undefined||Math.abs(m-midi)<Math.abs(near-midi))near=m
 if(near!==undefined)return sampleSound(samples.get(near),near,midi,t,seconds,level)
 const o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=440*2**((midi-69)/12)
 o.setPeriodicWave(wave)
 g.gain.setValueAtTime(0,t)
 g.gain.linearRampToValueAtTime(.24*level,t+Math.min(.012,seconds*.25))
 g.gain.linearRampToValueAtTime(.18*level,t+seconds*.78)
 g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
 o.connect(g).connect(audio.destination)
 voices.add(o)
 o.onended=()=>{voices.delete(o);g.disconnect()}
 o.start(t)
 o.stop(t+seconds)
}
function sampleSound({buffer,peak},near,midi,t,seconds,level){
 const piano=bankName()==='hinario'
 // The instruments were recorded at different volumes: level them by their peak.
 const volume=piano?level:.24*level/peak,release=piano?.25:.12
 const o=audio.createBufferSource(),g=audio.createGain()
 o.buffer=buffer
 o.playbackRate.value=2**((midi-near)/12)
 g.gain.setValueAtTime(volume,t)
 g.gain.setValueAtTime(volume,t+seconds)
 g.gain.exponentialRampToValueAtTime(.0001,t+seconds+release)
 o.connect(g).connect(audio.destination)
 voices.add(o)
 o.onended=()=>{voices.delete(o);g.disconnect()}
 o.start(t)
 o.stop(t+seconds+release)
}
show()
import('./model.js').then(m=>{highlight=m.highlight;focusKey=m.focusKey;show()}).catch(e=>{console.error(e);$('model').innerHTML='<p style="padding:90px 25px">Ative o WebGL no navegador para ver o sax 3D. O guia de dedos continua disponível.</p>'})

import('./player.js?v=341').then(p=>p.start({$,show,spelling:useFlats=>{flats=useFlats},state:{get n(){return n},set n(v){n=v},get range(){return range},set range(v){range=v},get flats(){return flats},set flats(v){flats=v},get scoring(){return scoring},set scoring(v){scoring=v},get quiz(){return quiz},set quiz(v){quiz=v},get done(){return done},set done(v){done=v}},ranges,name,oct,prepareAudio,sound,silence,cancelAudition:()=>{audioRequest++},clearGuide:()=>{$('listen').disabled=true;highlight([]);$('hands').replaceChildren();$('extras').replaceChildren();$('note').textContent='—';$('alias').textContent='';$('oct').textContent='—';$('tip').textContent='Nenhuma nota nesta voz.'},audioStatus,audioError,audio:()=>audio,leaveHooks:hooks})).catch(e=>console.error('MusicLab: player',e))

// Close the "more options" menu when tapping outside it or pressing Escape.
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('details.more[open]'))if(!d.contains(e.target))d.open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const d of document.querySelectorAll('details.more[open]'))d.open=false})
