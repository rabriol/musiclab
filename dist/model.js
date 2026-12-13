import * as T from './three.js'
const el=document.querySelector('#model'), scene=new T.Scene(), cam=new T.OrthographicCamera(-6,6,6,-6,.1,100), renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2));el.append(renderer.domElement);cam.position.set(0,0,24)
let env=document.createElement('canvas');env.width=1024;env.height=512
const c=env.getContext('2d'),g=c.createLinearGradient(0,0,0,512)
;['#eee','#777','#141414','#080808','#555','#111','#ccc'].forEach((v,i)=>g.addColorStop(i/6,v))
c.fillStyle=g;c.fillRect(0,0,1024,512)
for(let [x,w,h] of [[10,80,330],[150,13,450],[225,105,250],[370,30,410],[540,80,320],[680,8,500],[770,93,400],[930,35,340]]){c.fillStyle='#fff';c.fillRect(x,35,w,h)}
let tex=new T.CanvasTexture(env);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;scene.environment=tex
function metal(color,r=.19,m=.92){return new T.MeshStandardMaterial({color,metalness:m,roughness:r,envMapIntensity:1.6,side:T.DoubleSide})}
const gold=metal(0xffb643),pale=metal(0xffd780,.16),dark=metal(0x95500e,.26),black=metal(0x16151b,.22,.6),pearl=metal(0xfff5db,.23,.24),inner=metal(0xba610f,.3),mint=metal(0x52ffc7,.35,.1)
const group=new T.Group();scene.add(group)
function mesh(geo,mat,x=0,y=0,z=0){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o}
const V=(...p)=>new T.Vector3(...p)
function pipe(points,r,m=gold){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*7,r,16,false),m)}
function cone(x,y,z,a,b,h,m=gold){return mesh(new T.CylinderGeometry(a,b,h,48),m,x,y,z)}
function ring(x,y,z,r,w=.035,m=pale){let o=mesh(new T.TorusGeometry(r,w,12,64),m,x,y,z);o.rotation.x=Math.PI/2;return o}
function ball(x,y,z,r,m=pale){return mesh(new T.SphereGeometry(r,24,16),m,x,y,z)}
function disc(x,y,z,r,h,m){let o=cone(x,y,z,r,r,h,m);o.rotation.x=Math.PI/2;return o}
const x=-.8
cone(x,.05,0,.216,.443,7.1)
for(let y of [3.62,3.5,3.38,3.31,2.84,-2.88,-3.32,-3.48])ring(x,y,0,.34-.032*y,.04)
cone(x,3.53,0,.237,.25,.37)
pipe([[x,3.68,0],[-.85,3.98,0],[-1.2,4.27,0],[-1.85,4.43,0],[-2.48,4.46,0]],.177)
pipe([[-.55,3.51,0],[-.56,4.05,0],[-1.1,4.52,0],[-1.59,4.63,0],[-1.84,4.61,0]],.032,pale)
cone(-1.86,4.63,0,.11,.11,.075)
function mouth(x,y,a,b,h,m){let o=cone(x,y,0,a,b,h,m);o.rotation.z=1.44;return o}
mouth(-2.39,4.46,.18,.18,.55,metal(0xd99d62,.7,.1))
mouth(-2.92,4.52,.205,.238,.94,black);mouth(-3.55,4.60,.092,.205,.44,black)
for(let i of [0,.07,.29,.36])mouth(-2.68-i,4.49+.13*i,.246,.246,.04,pale)
pipe([[-3.77,4.505,0],[-3.23,4.345,0],[-2.67,4.26,0]],.032,pearl)
for(let i of [0,.27]){cone(-2.75-i,4.16+.13*i,.04,.044,.044,.23,pale);ball(-2.75-i,4.05+.13*i,.04,.07)}
// Curved expanding bow and rolled bell
function surface(fn,mat,N=64){
 let pos=[],idx=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=72;j++){
 pos.push(...fn(i/N,j*Math.PI/36));let k=i*73+j;if(i*j)idx.push(k-74,k-73,k,k-74,k,k-1)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat)}
surface((t,a)=>{let b=Math.PI*(1+t),r=1.04+(.44+.101*t)*Math.cos(a);return [.24+r*Math.cos(b),-3.48+r*Math.sin(b),(.44+.101*t)*Math.sin(a)]},gold)
const axis=V(.29,.91,.43).normalize(),u=V(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u)
function bell(t,a,d=0){let f=t*t,center=V(1.28+.54*f,-3.48+3.46*t,.8*f),r=.54+.14*t+.66*t**8+d
return center.addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray()}
surface((t,a)=>bell(t,a),gold);surface((t,a)=>bell(t,a,-.037),inner)
for(let t of [.03,.09,.7,.92,1])pipe(Array.from({length:65},(_,i)=>bell(t,i*Math.PI/32)),t===1?.058:.023,pale)
let throat=cone(1.36,-2.1,.13,.56,.56,.02,dark);throat.quaternion.setFromUnitVectors(V(0,1,0),axis)
pipe([[-.48,-1.24,0],[.19,-1.14,0],[.9,-1.43,0]],.086)
for(let i=0;i<2;i++){let y=-2.1-i*.83,z=.79-i*.15;disc(1.34,y,z,.39,.14,dark);disc(1.34,y,z+.09,.365,.11,gold);ball(1.34,y,z+.16,.105);pipe([[.78,y+.4,z-.32],[.95,y+.38,z+.18],[1.48,y+.32,z+.25],[1.76,y,z+.23],[1.51,y-.37,z+.25],[.99,y-.39,z+.14],[.77,y-.45,z-.26]],.041,pale)}
for(let i=-2;i<3;i++)pipe([[1.15+i*.14,-1.66,.95],[1.22+i*.18,-1.36,.98],[1.61+i*.15,-1.13,1.11],[1.49+i*.15,-.96,1.18]],.011,pale)
for(let a of [-1.35,-.92,.87,1.23,1.6,2.3,3.3]){
 let p=y=>[x+(.47-.03*y)*Math.sin(a),y,(.47-.03*y)*Math.cos(a)]
 pipe([p(-3.35),p(2.95)],.034,pale)
 for(let y of [-3.3,-2.56,-1.7,-.68,.2,1.1,2.26,2.9]){let q=p(y);ball(...q,.066);pipe([[x,y,0],q],.043)}
}
let anchors={}
function key(id,X,Y,Z,r=.154,m=pale){
 pipe([[x+.38,Y+.16,.34],[X,Y+.07,Z*.87],[X,Y,Z]],.046,pale)
 disc(X,Y,Z,r+.034,.082,dark);disc(X,Y,Z+.048,r+.03,.052,pale)
 let o=disc(X,Y,Z+.083,r,.044,m);anchors[id]={o,m}
}
for(let [i,y] of [2.25,1.53,.81,-.48,-1.22,-1.96].entries()){
 let z=.39-y*.035,X=x+(i<3?-.022:.05)
 disc(x+.09,y-.14,z,.268,.16,dark);disc(x+.09,y-.14,z+.099,.254,.09,gold)
 let rim=ring(x+.09,y-.14,z+.15,.21,.02);rim.rotation.x=0
 key(i<3?i+1:i+2,X,y,z+.24,.172,pearl)
}
key('bis',-.64,1.89,.66,.095,pearl);key('G',-1.36,.19,.42);key('C',-1.61,-.16,.39);key('B',-1.2,-.24,.46);key('b',-1.42,-.59,.43)
key('e',-.34,-2.45,.61);key('c',-.36,-2.96,.61)
key('D',-1.26,2.97,.16,.12);key('E',-1.48,2.56,.14,.12);key('F',-1.68,2.16,.11,.12);key('s',-.15,.34,.23,.12)
for(let i=0;i<3;i++)pipe([[-.52,-1.2,.13],[-.28,-.77,.22],[-.17+i*.09,-.18+i*.25,.23]],.033)
disc(x,1.99,-.39,.22,.13,black);disc(x,2.48,-.42,.16,.12,pale);anchors.O={o:disc(x,2.48,-.49,.139,.03,gold),m:gold}
pipe([[x,2.48,-.43],[-.49,2.8,-.32],[-.5,3.55,0]],.042)
for(let y of [-2.9,-3.54,-4.05]){let X=y< -4?-.53:x;disc(X,y,.45,.306,.105,dark);disc(X,y,.53,.288,.11,gold);ball(X,y,.61,.105)}
for(let i of [-1,1])pipe([[x+.45*i,-2.8,.14],[x+.41*i,-3.16,.67],[x+.37*i,-3.8,.67],[-.15+.15*i,-4.52,.59],[.61,-4.58,.23]],.045,pale)
scene.add(new T.HemisphereLight(0xfff9eb,0xffedd9,1.1))
let light=new T.DirectionalLight(0xfff5df,2.1);light.position.set(4,7,6);scene.add(light)
let yaw=-.14,pitch=.04,zoom=1,marks=[]
function draw(){
 let w=el.clientWidth,h=el.clientHeight,r=Math.max(5.98,4.15*h/w)/zoom
 cam.left=-r*w/h;cam.right=-cam.left;cam.top=r;cam.bottom=-r;cam.updateProjectionMatrix()
 group.rotation.set(pitch,yaw,-.31,'ZXY');group.position.set(.11,-.32,0);renderer.render(scene,cam)
 const used=[]
 for(let {o,pin,line,id} of marks){
 let p=o.getWorldPosition(V()).project(cam),a=(1+p.x)*w/2,b=(1-p.y)*h/2
 let dx=id==='O'?53:id==='bis'?39:0,dy=id==='O'?-16:0
 for(let j=0;j<12&&used.some(([x,y])=>Math.abs(x-a-dx)<29&&Math.abs(y-b-dy)<26);j++){dx+=(a<w/2?-34:34)}
 used.push([a+dx,b+dy]);pin.style.left=a+dx+'px';pin.style.top=b+dy+'px'
 line.style.cssText='position:absolute;height:2px;pointer-events:none;background:#68efc4;transform-origin:left;left:'+a+'px;top:'+b+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
 }
}
new ResizeObserver(()=>{renderer.setSize(el.clientWidth,el.clientHeight,false);draw()}).observe(el)
let last;const canvas=renderer.domElement
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e}
canvas.onpointermove=e=>{if(last){yaw+=(e.clientX-last.clientX)*.013;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-last.clientY)*.009));last=e;draw()}}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
document.querySelector('#plus').onclick=()=>{zoom=Math.min(2.3,zoom*1.2);draw()}
document.querySelector('#minus').onclick=()=>{zoom=Math.max(.7,zoom/1.2);draw()}
document.querySelector('#reset').onclick=()=>{pitch=.04;yaw=-.14;zoom=1;draw()}
export function highlight(ids){
 marks.forEach(a=>{a.pin.remove();a.line.remove()});marks=[]
 for(let [id,{o,m}] of Object.entries(anchors)){
 let on=ids.includes(id);o.material=on?mint:m
 if(on){let pin=document.createElement('div');pin.className='pin';pin.innerText=({O:'8ª',G:4,C:4,B:4,b:4,c:8,e:8,bis:1,D:'Ré',E:'Mi♭',F:'Fá',s:'Mi'})[id]||id;let line=document.createElement('i');pin.style.zIndex=1;el.append(line,pin);marks.push({o,pin,line,id})}}
 draw()
}
