import * as T from './three.js'
const el=document.querySelector('#model'), scene=new T.Scene(), cam=new T.OrthographicCamera(-6,6,6,-6,.1,100), renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2));el.append(renderer.domElement);cam.position.set(0,0,24)
let env=document.createElement('canvas');env.width=1024;env.height=512
const c=env.getContext('2d'),g=c.createLinearGradient(0,0,0,512)
;['#eee','#b2acaa','#141414','#080808','#73685a','#111','#ccc'].forEach((v,i)=>g.addColorStop(i/6,v))
c.fillStyle=g;c.fillRect(0,0,1024,512)
for(let [x,w,h] of [[10,80,330],[150,13,450],[225,105,250],[370,30,410],[540,80,320],[680,8,500],[770,93,400],[930,35,340]]){c.fillStyle=x===225||x===540?"#f6e9d5":"#fff";c.fillRect(x,35,w,h)}
let tex=new T.CanvasTexture(env);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;scene.environment=tex
function metal(color,r=.19,m=.92){return new T.MeshStandardMaterial({color,metalness:m,roughness:r,envMapIntensity:1.1,side:T.DoubleSide})}
const silver=metal(0xe8e5e2,.145,.975),pale=metal(0xfff9ed,.19,.94),dark=metal(0x60341c,.42,.42),black=metal(0x141317,.29,.3),pearl=metal(0xf6eee2,.24,.28),inner=metal(0xe1b478,.27),mint=metal(0x52ffc7,.35,.1)
const ruby=metal(0x430c0a,.35,.24),chrome=metal(0xa3a3ac,.12)

const group=new T.Group();scene.add(group)
function mesh(geo,mat,x=0,y=0,z=0){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o}
const V=(...p)=>new T.Vector3(...p)
function pipe(points,r,m=silver){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*7,r,16,false),m)}
function cone(x,y,z,a,b,h,m=silver){return mesh(new T.CylinderGeometry(a,b,h,48),m,x,y,z)}
function ring(x,y,z,r,w=.035,m=pale){let o=mesh(new T.TorusGeometry(r,w,12,64),m,x,y,z);o.rotation.x=Math.PI/2;return o}
function ball(x,y,z,r,m=pale){return mesh(new T.SphereGeometry(r,24,16),m,x,y,z)}
function disc(x,y,z,r,h,m){let o=cone(x,y,z,r,r,h,m);o.rotation.x=Math.PI/2;return o}
const x=-.8
cone(x,.05,0,.17,.389,7.1)
for(let y of [3.62,3.52,3.36,2.84,-2.88,-3.32,-3.48])ring(x,y,0,.29-.031*y,.023)
cone(x,3.53,0,.205,.21,.37)
pipe([[x,3.68,0],[-.84,4.06,0],[-1.14,4.43,0],[-1.64,4.65,0],[-2.3,4.86,0]],.154)
pipe([[-.6,3.64,0],[-.57,4.11,0],[-.87,4.56,0],[-1.34,4.80,0],[-1.95,5,0]],.032,pale)
for(let z of [-1,1])pipe([[-1.01,3.6,z*.08],[-.78,3.81,z*.233],[-.58,4.06,0]],.026)
cone(-1.95,5,0,.097,.095,.055,pale);cone(-1.95,4.943,0,.072,.072,.063,dark)
cone(-1.49,4.78,0,.039,.039,.2,pale)
let cork=metal(0xb87a45,.9,0)
let pixels=new Uint8Array(128*128*4)
for(let i=0;i<pixels.length;i+=4){let k=Math.random()<.032?88:185+Math.random()*69;pixels.set([k,k,k,255],i)}
cork.map=new T.DataTexture(pixels,128,128);cork.map.needsUpdate=true
cone(-2.53,4.93,0,.148,.163,.61,cork).rotation.z=1.27
cone(-2.84,5.03,0,.119,.119,.014,black).rotation.z=1.27
pipe([[-.83,3.55,0],[-.45,3.55,0]],.042);disc(-.466,3.56,0,.099,.072,pale)
function face(X,Y,Z,r,w,m){const o=ring(X,Y,Z,r,w,m);o.rotation.x=0;return o}

function surface(fn,mat,N=64){
 let pos=[],idx=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=72;j++){
 pos.push(...fn(i/N,j*Math.PI/36));let k=i*73+j;if(i*j)idx.push(k-74,k-73,k,k-74,k,k-1)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat)}
surface((t,a)=>{let b=Math.PI*(1+t),r=.815+(.387+.048*t)*Math.cos(a);return [.015+r*Math.cos(b),-3.48+r*Math.sin(b),(.387+.048*t)*Math.sin(a)]},silver)
function bell(t,a,d=0){
 let f=t**4,r=.435+.055*t+.49*t**10+d,angle=.52*t**5
 return [.83+.44*f+r*Math.cos(a)*Math.cos(angle),-3.48+3.19*t-r*Math.cos(a)*Math.sin(angle),.18*f+r*Math.sin(a)]}
surface((t,a)=>bell(t,a),silver)
surface((t,a)=>bell(t,a,-.019),silver)
surface((t,a)=>bell(t*.933,a,-.024),inner)
for(let t of [.045,.094,.929,1])pipe(Array.from({length:65},(_,i)=>bell(t,i*Math.PI/32)),t===1?.032:.016,pale)
cone(.85,-2.35,0,.432,.432,.02,dark)
pipe([[-.53,-1.17,0],[.06,-1.1,0],[.52,-1.26,0]],.047)
face(.064,-1.12,0,.123,.031);disc(.064,-1.12,0,.047,.08,chrome)
// Engraved scrollwork following the flare
const ink=metal(0x9d9183,.42,.77)
for(let sign of [-1,1])for(let j=0;j<3;j++){
 const stem=t=>[.54+j*.12+.18*t,sign*(1.08+.34*j+.45*Math.sin(t*4.3+j))]
 pipe(Array.from({length:30},(_,i)=>bell(...stem(i/29),.004)),.005,ink)
 for(let i=1;i<=15;i++){
 let [t,a]=stem(i/16)
 pipe([bell(t,a,.004),bell(t+.014,a+sign*.082,.004),bell(t+.018,a+sign*.15,.004)],.003,ink)
 }}
let plate=document.createElement('canvas');plate.width=512;plate.height=256
const pen=plate.getContext('2d');pen.textAlign='center';pen.fillStyle=pen.strokeStyle='#847968';pen.lineWidth=5
pen.beginPath();pen.arc(256,68,58,0,Math.PI*2);pen.stroke()
for(let i=0;i<3;i++){pen.save();pen.translate(256,68);pen.rotate(i*2*Math.PI/3);pen.beginPath();pen.moveTo(-9,-48);pen.lineTo(-9,-25);pen.lineTo(0,-16);pen.lineTo(0,47);pen.moveTo(0,-16);pen.lineTo(9,-25);pen.lineTo(9,-48);pen.stroke();pen.restore()}
pen.font='bold 54px Arial';pen.fillText('YAMAHA',256,187);pen.font='27px Arial';pen.fillText('ESTABLISHED IN 1887',256,230)
let map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace
let logo=surface((t,a)=>bell(.657+.109*t,1.84-a*.115,.008),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}),16)
let uv=[];for(let i=0;i<=16;i++)for(let j=0;j<=72;j++)uv.push(j/72,i/16)
logo.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
function pad(X,Y,Z,r){
 disc(X,Y,Z,r,.125,dark);disc(X,Y,Z+.08,r+.012,.067,silver)
 face(X,Y,Z+.117,r,.015,pale)
 let lid=ball(X,Y,Z+.111,r,silver);lid.scale.z=.115
 pipe([[.285,Y+.35,.435],[.39,Y+.258,Z+.176],[X,Y,Z+.153]],.029,pale)
}
function screw(X,Y,Z){
 disc(X,Y,Z,.148,.09,chrome);face(X,Y,Z+.052,.12,.021,pale);disc(X,Y,Z+.057,.095,.051,silver);disc(X,Y,Z+.089,.048,.024,ruby)
}
for(let i=0;i<2;i++){
 let Y=-1.97-i*.92;pad(.816,Y,.456,.346);screw(1.085,Y,.746)
 for(let h of [-1,1]){
 pipe([[1.084,Y,.73],[1.073,Y+h*.185,.73],[1.014,Y+h*.361,.701],[.946,Y+h*.46,.7]],.037,chrome)
 pipe([[1.086,Y,.73],[1.198,Y+h*.194,.73],[1.147,Y+h*.37,.718],[.946,Y+h*.46,.7]],.04,silver)
 pipe([[1.055,Y+h*.22,.73],[1.174,Y+h*.22,.73]],.025)
 pipe([[.946,Y+h*.46,.7],[.99,Y+h*.46,.43]],.034)
 }}
pad(.701,-3.814,.386,.307);pad(-.05,-4.258,.377,.31)
pipe([[-1.18,-3.35,.153],[-.786,-3.74,.698],[-.041,-4.19,.62]],.04,pale)
pipe([[-.455,-4.23,.63],[-.303,-4.54,.686],[0,-4.61,.686],[.365,-4.43,.63],[.45,-4.21,.526]],.045,chrome)
pipe([[-.455,-4.23,.63],[-.22,-4.36,.651],[.165,-4.33,.65],[.45,-4.21,.526]],.036,silver);screw(-.044,-4.457,.705)
for(let y of [-3.04,-3.52]){disc(x,y,.396,.226,.12,dark);disc(x,y,.49,.23,.087,silver)}
pipe([[-1.1,-3.35,0],[-1.356,-3.35,.18],[-1.219,-4,.27],[-.64,-4.33,.186]],.036)
pipe([[.27,-3.7,.414],[.27,-1.43,.414]],.035)
for(let y of [-3.6,-3.25,-2.52,-1.55]){ball(.27,y,.414,.072);pipe([[.27,y,.414],[.51,y,.14]],.036)}
pipe([[-1,-1.95,-.18],[-1.27,-1.95,-.33],[-1.48,-2.02,-.41]],.067,black)

for(let a of [-1.35,-.92,.87,1.23,1.6,2.3,3.3]){
 let p=y=>[x+(.47-.03*y)*Math.sin(a),y,(.47-.03*y)*Math.cos(a)]
 pipe([p(-3.35),p(2.95)],.034,pale)
 for(let y of [-3.3,-2.56,-1.7,-.68,.2,1.1,2.26,2.9]){let q=p(y);ball(...q,.066);pipe([[x,y,0],q],.043)}
}
let anchors={}
for(let i=0;i<3;i++){
 let y=2.92-.37*i
 disc(x-.064,y,.229,.153,.095,dark);disc(x-.064,y,.302,.162,.063,silver)
 pipe([[x-.33,y+.135,.18],[x-.23,y,.31],[x-.075,y,.353]],.022,pale)
}
for(let i=0;i<4;i++){
 let X=x-.365+i*.059,Z=.15+i*.052
 pipe([[X,.82,Z],[X,2.81+i*.082,Z]],.019)
 for(let Y of [.82,1.49,2.81+i*.082])ball(X,Y,Z,.041)
}
let stackStart=group.children.length
function key(id,X,Y,Z,r=.154,m=pale){
 pipe([[x+.38,Y+.16,.34],[X,Y+.07,Z*.87],[X,Y,Z]],.046,pale)
 disc(X,Y,Z,r+.034,.082,dark);disc(X,Y,Z+.048,r+.03,.052,pale)
 face(X,Y,Z+.092,r+.012,.012,silver);let o=disc(X,Y,Z+.083,r,.044,m);anchors[id]={o,m}
}
for(let [i,y] of [2.25,1.53,.81,-.48,-1.22,-1.96].entries()){
 let z=.39-y*.035,X=x+(i<3?-.022:.05)
 disc(x+.09,y-.14,z,.268,.16,dark);disc(x+.09,y-.14,z+.099,.254,.09,silver)
 let rim=ring(x+.09,y-.14,z+.15,.21,.02);rim.rotation.x=0
 key(i<3?i+1:i+2,X,y,z+.24,.172,pearl)
}
key('bis',-.64,1.89,.66,.095,pearl);key('G',-1.36,.19,.42);key('C',-1.61,-.16,.39);key('B',-1.2,-.24,.46);key('b',-1.42,-.59,.43)
key('e',-.34,-2.45,.61);key('c',-.36,-2.96,.61)
key('D',-1.26,2.97,.16,.12);key('E',-1.48,2.56,.14,.12);key('F',-1.68,2.16,.11,.12);key('s',-.15,.34,.23,.12)
for(let i=0;i<3;i++)pipe([[-.52,-1.2,.13],[-.28,-.77,.22],[-.17+i*.09,-.18+i*.25,.23]],.033)
disc(x,1.99,-.39,.22,.13,black);disc(x,2.48,-.42,.16,.12,pale);anchors.O={o:disc(x,2.48,-.49,.139,.03,silver),m:silver}
pipe([[x,2.48,-.43],[-.49,2.8,-.32],[-.5,3.55,0]],.042)
const stack=new T.Group();stack.position.x=x
for(let o of group.children.slice(stackStart)){o.position.x-=x;stack.add(o)}
stack.rotation.y=.94;group.add(stack)
// The key stack faces the bell side, offset from the guards.

scene.add(new T.HemisphereLight(0xfff9eb,0xffedd9,.63))
let light=new T.DirectionalLight(0xfff5df,1.1);light.position.set(4,7,6);scene.add(light)
let tilt=-.09,yaw=-.47,pitch=.015,zoom=1,marks=[]
function draw(){
 let w=el.clientWidth,h=el.clientHeight,r=Math.max(5.67,4.15*h/w)/zoom
 cam.left=-r*w/h;cam.right=-cam.left;cam.top=r;cam.bottom=-r;cam.updateProjectionMatrix()
 group.rotation.set(pitch,yaw,tilt,'ZXY');group.position.set(.04,-.25,0);renderer.render(scene,cam)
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
for(let b of document.querySelectorAll('[data-yaw]'))b.onclick=()=>{yaw=Number(b.dataset.yaw);tilt=yaw===0?0:-.09;pitch=.015;zoom=1;draw()}
let last;const canvas=renderer.domElement
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e}
canvas.onpointermove=e=>{if(last){yaw+=(e.clientX-last.clientX)*.013;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-last.clientY)*.009));last=e;draw()}}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
document.querySelector('#plus').onclick=()=>{zoom=Math.min(2.3,zoom*1.2);draw()}
document.querySelector('#minus').onclick=()=>{zoom=Math.max(.7,zoom/1.2);draw()}
document.querySelector('#reset').onclick=()=>{pitch=.015;tilt=-.09;yaw=-.47;zoom=1;draw()}
export function highlight(ids){
 marks.forEach(a=>{a.pin.remove();a.line.remove()});marks=[]
 for(let [id,{o,m}] of Object.entries(anchors)){
 let on=ids.includes(id);o.material=on?mint:m
 if(on){let pin=document.createElement('div');pin.className='pin';pin.innerText=({O:'8ª',G:4,C:4,B:4,b:4,c:8,e:8,bis:1,D:'Ré',E:'Mi♭',F:'Fá',s:'Mi'})[id]||id;let line=document.createElement('i');pin.style.zIndex=1;el.append(line,pin);marks.push({o,pin,line,id})}}
 draw()
}
