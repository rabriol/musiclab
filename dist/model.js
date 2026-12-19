import {keys as aux} from './guia.js'
import * as T from './three.js'
import {GLTFLoader} from './GLTFLoader.js'
import {RGBELoader} from './RGBELoader.js'
const el=document.querySelector('#model'),scene=new T.Scene(),cam=new T.OrthographicCamera(-14,14,14,-14,.1,150),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.78
cam.position.set(0,0,50)
const [asset,env]=await Promise.all([new GLTFLoader().loadAsync('./alto.glb'),new RGBELoader().loadAsync('./studio.hdr')])
env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
const group=asset.scene,anchors={},mint=new T.MeshStandardMaterial({color:0x3affbf,emissive:0x007044,roughness:.24})
const lacquer=[];let silverFinish
group.traverse(o=>{if(o.isMesh){
 o.material.side=T.DoubleSide; if(o.material.name==="Prata")o.material.roughness=.136
 if(o.material.name==='Ouro')lacquer.push([o,o.material])
 if(o.material.name==='Prata')silverFinish=o.material
 if(o.name.startsWith('touch_'))anchors[o.name.slice(6)]={o,m:o.material}
}})
scene.add(group,new T.HemisphereLight(0xfff9eb,0x666a77,.38))
let yaw=-.48,pitch=.105,tilt=-.18,zoom=1,marks=[],offset=0,hidden=false,current=[]
el.replaceChildren(renderer.domElement)
let focused=null,saved=null
const gold=new T.MeshStandardMaterial({color:0xffc255,emissive:0x854400,roughness:.25})
function clearFocus(restore=true){
 if(saved&&restore)[yaw,pitch,tilt,zoom,offset]=saved
 focused=saved=null
 document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed','false'))
}
export function focusKey(id){
 if(id===focused){clearFocus();highlight(current);return}
 if(!saved)saved=[yaw,pitch,tilt,zoom,offset]
 focused=id;tilt=0;pitch=0;yaw=aux[id][2];zoom=3.85;offset=0
 hidden=false;document.querySelector('#pins').textContent='Ocultar dedos'
 document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.focus===id)))
 highlight(current,true)
}
function draw(){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const r=Math.max(13.95,8.9*h/w)/zoom
 cam.left=-r*w/h;cam.right=-cam.left;cam.top=r;cam.bottom=-r;cam.updateProjectionMatrix()
 for(const [key,{o,m}] of Object.entries(anchors))o.material=!hidden&&current.includes(key)&&(!focused||key===focused)?(aux[key]?gold:mint):m
 group.rotation.set(pitch,yaw,tilt,'ZXY');group.position.set(tilt===0?1.38:.53,-.38+offset,0);if(focused){
 group.position.set(0,0,0)
 let pos=anchors[focused].o.getWorldPosition(new T.Vector3())
 group.position.set(-pos.x,-pos.y+offset,0)
 }
 renderer.render(scene,cam)
 const used=[]

 for(let {o,pin,line,id} of marks){
 let p=o.getWorldPosition(new T.Vector3()).project(cam),a=(1+p.x)*w/2,b=(1-p.y)*h/2
 if(aux[id])pin.setAttribute('aria-label',(focused===id?'Voltar de ':'Ampliar ')+aux[id].slice(0,2).join(' · '))
 pin.classList.toggle('focused',id===focused);pin.hidden=line.hidden=!!focused&&focused!==id
 if(pin.hidden)continue
 let side=['O','1','2','3','5','6','7','c','D','F','s'].includes(id)?-1:1
 let dx=side*((w<420?42:62)+(aux[id]?20:0)),dy=id==='O'?-23:0
 if(current.includes('D')&&id==='O'){dy=38;dx=-70}
 if(current.includes('D')&&id==='F'){dy=26;dx=70}
 if(current.includes('D')&&id==='D'){dy=-15}
 if(focused){dx=side*Math.min(126,w*.29);dy=-34}
 if(a+dx<36||a+dx>w-36)dx=-dx
 for(let j=0;j<12&&used.some(([x,y])=>Math.abs(x-a-dx)<62&&Math.abs(y-b-dy)<27);j++)dy+=id==='O'||id==='D'?-28:28
 used.push([a+dx,b+dy]);pin.style.left=a+dx+'px';pin.style.top=b+dy+'px'
 line.style.cssText='position:absolute;height:1.5px;pointer-events:none;background:'+(aux[id]?'#ffd187':'#68efc4')+';transform-origin:left;left:'+a+'px;top:'+b+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
 }
}
new ResizeObserver(()=>{renderer.setSize(el.clientWidth,el.clientHeight,false);draw()}).observe(el)
for(let b of document.querySelectorAll('[data-yaw]'))b.onclick=()=>{clearFocus();yaw=Number(b.dataset.yaw);tilt=0;pitch=.04;zoom=1;offset=0;draw()}
let last;const canvas=renderer.domElement
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e}
canvas.onpointermove=e=>{if(last){yaw+=(e.clientX-last.clientX)*.013;let d=e.clientY-last.clientY;if(zoom>1.01)offset=Math.min(12,Math.max(-12,offset-d*28/zoom/el.clientHeight));else pitch=Math.max(-1.3,Math.min(1.3,pitch+d*.009));last=e;draw()}}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
function scale(v){if(focused&&zoom*v<1.35){clearFocus();draw();return}zoom=Math.max(.8,Math.min(4.5,zoom*v));if(zoom<=1.01)offset=0;draw()}
document.querySelector('#plus').onclick=()=>scale(1.3)
document.querySelector('#minus').onclick=()=>scale(1/1.3)
document.querySelector('#reset').onclick=()=>{clearFocus();pitch=.105;tilt=-.18;yaw=-.48;zoom=1;offset=0;draw()}
document.querySelector('#pins').onclick=e=>{hidden=!hidden;e.currentTarget.textContent=hidden?'Mostrar dedos':'Ocultar dedos';highlight(current)}
export function highlight(ids,keep=false){
 if(!keep)clearFocus()
 current=ids
 marks.forEach(a=>{a.pin.remove();a.line.remove()});marks=[]
 for(let [id,{o,m}] of Object.entries(anchors)){
 let on=!hidden&&ids.includes(id);o.material=on?(aux[id]?gold:mint):m
 if(on){let pin=document.createElement(aux[id]?'button':'div'),line=document.createElement('i')
 pin.className='pin';pin.innerText=aux[id]?.[0]||id
 if(aux[id]){
 pin.classList.add('extra');line.className='extra'
 pin.title=aux[id][1];pin.setAttribute('aria-label','Ampliar '+aux[id][0]+' · '+aux[id][1])
 pin.onclick=()=>focusKey(id)
 }
 pin.style.zIndex=1;el.append(line,pin);marks.push({o,pin,line,id})}}
 draw()
}

for(const id of ['two','silver']){
 document.getElementById(id).onclick=()=>{
  for(const [part,original] of lacquer)part.material=id==='two'?original:silverFinish
  for(const b of document.querySelectorAll('#finish button'))b.setAttribute('aria-pressed',String(b.id===id))
  draw()
 }
}
