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
group.traverse(o=>{if(o.isMesh){
 o.material.side=T.DoubleSide; if(o.material.name==="Prata")o.material.roughness=.136
 if(o.name.startsWith('touch_'))anchors[o.name.slice(6)]={o,m:o.material}
}})
scene.add(group,new T.HemisphereLight(0xfff9eb,0x666a77,.38))
let yaw=-.48,pitch=.105,tilt=-.18,zoom=1,marks=[],offset=0,hidden=false,current=[]
el.replaceChildren(renderer.domElement)
function draw(){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const r=Math.max(13.95,8.9*h/w)/zoom
 cam.left=-r*w/h;cam.right=-cam.left;cam.top=r;cam.bottom=-r;cam.updateProjectionMatrix()
 group.rotation.set(pitch,yaw,tilt,'ZXY');group.position.set(tilt===0?1.38:.53,-.38+offset,0);renderer.render(scene,cam)
 const used=[]
 for(let {o,pin,line,id} of marks){
 let p=o.getWorldPosition(new T.Vector3()).project(cam),a=(1+p.x)*w/2,b=(1-p.y)*h/2
 let side=['O','1','2','3','5','6','7','c','D','F'].includes(id)?-1:1
 let dx=side*(w<420?42:62),dy=id==='O'?-22:0
 for(let j=0;j<12&&used.some(([x,y])=>Math.abs(x-a-dx)<32&&Math.abs(y-b-dy)<27);j++)dy+=id==='O'||id==='D'?-28:28
 used.push([a+dx,b+dy]);pin.style.left=a+dx+'px';pin.style.top=b+dy+'px'
 line.style.cssText='position:absolute;height:1.5px;pointer-events:none;background:#68efc4;transform-origin:left;left:'+a+'px;top:'+b+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
 }
}
new ResizeObserver(()=>{renderer.setSize(el.clientWidth,el.clientHeight,false);draw()}).observe(el)
for(let b of document.querySelectorAll('[data-yaw]'))b.onclick=()=>{yaw=Number(b.dataset.yaw);tilt=0;pitch=.04;zoom=1;offset=0;draw()}
let last;const canvas=renderer.domElement
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e}
canvas.onpointermove=e=>{if(last){yaw+=(e.clientX-last.clientX)*.013;let d=e.clientY-last.clientY;if(zoom>1.01)offset=Math.min(12,Math.max(-12,offset-d*28/zoom/el.clientHeight));else pitch=Math.max(-1.3,Math.min(1.3,pitch+d*.009));last=e;draw()}}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
function scale(v){zoom=Math.max(.8,Math.min(4.5,zoom*v));if(zoom<=1.01)offset=0;draw()}
document.querySelector('#plus').onclick=()=>scale(1.3)
document.querySelector('#minus').onclick=()=>scale(1/1.3)
document.querySelector('#reset').onclick=()=>{pitch=.105;tilt=-.18;yaw=-.48;zoom=1;offset=0;draw()}
document.querySelector('#pins').onclick=e=>{hidden=!hidden;e.currentTarget.textContent=hidden?'Mostrar dedos':'Ocultar dedos';highlight(current)}
export function highlight(ids){
 current=ids
 marks.forEach(a=>{a.pin.remove();a.line.remove()});marks=[]
 for(let [id,{o,m}] of Object.entries(anchors)){
 let on=!hidden&&ids.includes(id);o.material=on?mint:m
 if(on){let pin=document.createElement('div');pin.className='pin';pin.innerText=({O:'8ª',G:4,C:4,B:4,b:4,c:8,e:8,bis:1,D:'Ré',E:'Mi♭',F:'Fá',s:'Mi'})[id]||id;let line=document.createElement('i');pin.style.zIndex=1;el.append(line,pin);marks.push({o,pin,line,id})}}
 draw()
}
