import * as T from './vendor/three.js'
let movie=true,baseDrops=0,baseTotal=0;const $=id=>document.getElementById(id),pi=Math.PI,tau=2*pi,V=T.Vector3,cl=v=>Math.max(0,Math.min(1,v)),ease=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,x)=>a+(b-a)*x
const assets={},credit=''
const dataURL=n=>assets[n]||'audio/'+n+'.mp3'
if(credit)$('info').textContent+=credit
else fetch('./credits.txt').then(r=>r.text()).then(s=>$('info').textContent+=s).catch(()=>{})
let ctx,buffers={},active=[],sound=true,files={},mode=0,playing=false,epoch=0,started=0,frameId,renderer,scene,cam,height,width,quality=0,progress=0,elapsed=[],last=0,ratio=1,adaptive=1
const events=[['Michael Jordan','The Last Dance','10 base  +  1 Pippen  ·  Double power',3.86,'#ffda87'],['Dikembe Mutombo','No, no, no!','Rejection  ·  Jordan threatens 22',3.18,'#ff997f'],['Lewis Hamilton','Hammer Time','7 base  +  4 in the fourth quarter',4.72,'#72fce7']]
const tracks=['leather','stands','silk','swat','drive','pass','rise','roar']
for(const n of tracks)files[n]=fetch(dataURL(n)).then(r=>r.arrayBuffer()).catch(()=>null)
function silence(){for(const s of active)try{s.stop()}catch{} active=[]}
async function ready(){
 if(!sound)return
 ctx??=new (window.AudioContext||window.webkitAudioContext)()
 await ctx.resume()
 await Promise.all(tracks.map(async n=>{if(!buffers[n]){let a=await files[n];if(!a)throw Error(n);buffers[n]=await ctx.decodeAudioData(a.slice(0))}}))
}
function cue(n,t,v=1,s=1,pan=0,skip=0){
 if(!sound||!buffers[n])return
 let a=ctx.createBufferSource(),gain=ctx.createGain()
 a.buffer=buffers[n];a.playbackRate.value=s;a.connect(gain)
 if(ctx.createStereoPanner&&pan){let l=ctx.createStereoPanner();gain.connect(l);l.connect(ctx.destination);l.pan.setValueAtTime(-pan,t+1.45);l.pan.linearRampToValueAtTime(pan,t+2.65)}
 else gain.connect(ctx.destination)
 gain.gain.setValueAtTime(v,t)
 if(n==='stands'){gain.gain.setValueAtTime(v,t+events[mode][3]-.55);gain.gain.linearRampToValueAtTime(0,t+events[mode][3]);}
 a.start(t,skip);if(n==='stands')a.stop(t+events[mode][3]);active.push(a)
}
function scoreSound(offset){
 if(!sound||!ctx)return
 let t=ctx.currentTime-offset
 const play=(n,d,v,s=1,p)=>{if(d>=offset)cue(n,t+d,v,s,p);else if(['pass','stands','rise','roar'].includes(n)&&buffers[n]?.duration>(offset-d)*s)cue(n,ctx.currentTime,v,s,p,(offset-d)*s)}
 if(mode===2){play('pass',0,.78,1,.78);play('drive',2.27,.6);play('roar',2.46,.35);return}
 play('stands',0,.14);play('leather',.08,.83);play('drive',.78,.46,1.4)
 if(mode===1){play('swat',1.64,1);play('rise',1.68,.88,1.16);play('leather',2.54,.42,.84)}
 else {play('silk',2.34,1);play('roar',2.43,1,1.1);play('leather',3.37,.49,.93)}
}
let seed=354
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const group=(parent,x=0,y=0,z=0)=>{let n=new T.Group();parent.add(n);n.position.set(x,y,z);return n}
const mat=(c,metal=.1,r=.46)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:r})
const plain=c=>new T.MeshBasicMaterial({color:c})
function mesh(parent,g,m,x=0,y=0,z=0){let n=new T.Mesh(g,m);parent.add(n);n.position.set(x,y,z);return n}
function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function rod(p,a,b,r,m){
 let v=new V(...a),d=new V(...b).sub(v),s=mesh(p,new T.CylinderGeometry(r,r,d.length(),10),m)
 s.position.copy(v.addScaledVector(d,.5));s.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return s
}
function tex(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
let wallOffset,other,trackSign,halo,arena,race,ball,net,shield,lamps,trail,flash,shadow,ballShadow,rail,road,car,wheels=[],dust,burst,world,glows=[],light,crack
function glow(p,x,y,z,c,r,alpha=1){
 let sp=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,depthWrite:false,blending:T.AdditiveBlending,opacity:alpha}))
 p.add(sp);sp.position.set(x,y,z);sp.scale.set(r,r,1);return sp
}
function lights(){
 scene.add(new T.HemisphereLight(0xc7dcff,0x353344,1.65))
 let sun=new T.DirectionalLight(0xffead2,3.25);sun.position.set(-4,8,4);scene.add(sun)
 let back=new T.DirectionalLight(0x81ccff,4);back.position.set(2,3,-4);scene.add(back)
 light=new T.PointLight(0xffbf77,2,5);scene.add(light)
 halo=tex(128,128,c=>{let l=c.createRadialGradient(64,64,0,64,64,64);['white','#ffffff85','#ffffff20','#ffffff00'].forEach((v,i)=>l.addColorStop([0,.09,.34,1][i],v));c.fillStyle=l;c.fillRect(0,0,128,128)})
}
function buildCourt(){
 arena=group(scene)
 const copper=mat(0xfe5015,.33,.23),ivory=mat(0xfdffff),dark=mat(0x101b27,.58),chrome=mat(0x8995ac,.63,.26)
 let backdrop=tex(2048,768,(c,w,h)=>{
 c.fillStyle='#070d16';c.fillRect(0,0,w,h)
 for(let band of [260,410,560]){
 for(let i=0;i<8400;i++){
 let x=rand()*w,y=band+rand()*119
 c.fillStyle=['#70b1d2','#ffbd75','#527196','#faffff','#fafdff'][i%5];c.globalAlpha=rand()**4*.8
 c.fillRect(x,y,rand()*3+1,rand()*3+1)}
 c.globalAlpha=1;c.fillStyle='#17293b';c.fillRect(0,band+119,w,24)
 c.fillStyle='#cea466';c.fillRect(0,band+118,w,2)
 c.font='italic bold 12px Arial';for(let i=0;i<w;i+=160)c.fillText('★     LEAGUE OF GOATS',i,band+136)
 }
 for(let x=0;x<w;x+=128){c.fillStyle='#d3ebff';for(let i=0;i<8;i++)for(let j=0;j<3;j++)c.fillRect(x+i*9,210+j*10,7,6)}
 })
 backdrop.wrapS=T.RepeatWrapping;backdrop.repeat.x=-3
 mesh(arena,new T.CylinderGeometry(13,13,16,72,1,true),new T.MeshBasicMaterial({map:backdrop,side:T.BackSide}),0,6,0)
 for(let a=0;a<tau;a+=tau/35)glows.push(glow(arena,Math.sin(a)*12.5,9.35,Math.cos(a)*12.5,0xbadfff,4,.52))
 for(let a=0;a<tau;a+=tau/24){
 let x=Math.sin(a)*11.8,z=Math.cos(a)*11.8
 let lamp=glow(arena,x,5.45,z,0x96bcff,3.1,.44)
 for(let i=-2;i<=2;i++)glow(arena,x+.28*i*Math.cos(a),5.45,z-.28*i*Math.sin(a),0xd6eaff,.62,.95)
 }
 let hardwood=tex(1024,1024,(c,w,h)=>{
 for(let i=0;i<32;i++)for(let j=-1;j<6;j++){c.fillStyle='hsl(30 38% '+(28+rand()*12)+'%)';c.fillRect(i*32,j*200+i%3*63,31.6,199)}
 c.strokeStyle='#ffe9cc';c.lineWidth=4;c.strokeRect(360,320,304,400);c.beginPath();c.arc(512,500,350,0,tau);c.stroke()})
 let floor=mesh(arena,new T.PlaneGeometry(22,22),new T.MeshStandardMaterial({map:hardwood,roughness:.33}),0,0,0);floor.rotation.x=-pi/2
 ballShadow=mesh(arena,new T.PlaneGeometry(1.1,1.1),new T.MeshBasicMaterial({map:halo,color:0,transparent:true,depthWrite:false}),0,.01,0);ballShadow.rotation.x=-pi/2
 let rig=group(arena,0,3.05,0)
 let glass=mat(0x70b5cf,.18,.2);glass.transparent=true;glass.opacity=.24;glass.depthWrite=false
 box(rig,1.8,1.05,.035,glass,0,.375,-.4)
 for(let [w,h,y,m,d] of [[1.8,1.05,.375,dark,.046],[1.71,.96,.375,ivory,.017],[.59,.45,.24,ivory,.024]]){
 for(let sign of [-1,1]){box(rig,w,d,.04,m,0,y+sign*h/2,-.37);box(rig,d,h,.04,m,sign*w/2,y,-.37)}}
 for(let side of [-1,1]){
 rod(rig,[0,0,-1.4],[.75*side,.79,-.45],.037,chrome)
 rod(rig,[0,0,-1.4],[.75*side,-.1,-.45],.037,dark)
 }
 box(rig,.24,.21,1.7,dark,0,0,-1.29);box(rig,.29,3.1,.31,dark,0,-1.5,-2)
 box(rig,.18,.115,.15,copper,0,-.038,-.297)
 let hoop=mesh(rig,new T.TorusGeometry(.228,.011,14,80),copper);hoop.rotation.x=pi/2
 let board=tex(256,64,c=>{c.fillStyle='#0c1421';c.fillRect(0,0,256,64);c.fillStyle='#ffda89';c.font='italic 900 39px Arial';c.textAlign='center';c.fillText('LG   /   08',128,47)})
 mesh(rig,new T.PlaneGeometry(.51,.13),new T.MeshBasicMaterial({map:board}),0,.75,-.33)
 net=new T.BufferGeometry();net.setAttribute('position',new T.BufferAttribute(new Float32Array(12*2*9*6),3).setUsage(T.DynamicDrawUsage))
 let n=new T.InstancedMesh(new T.CylinderGeometry(.00185,.00185,1,5),mat(0xe6f2ff,.01,.7),216);net.laces=n;n.frustumCulled=false;rig.add(n)
 const grain=tex(1024,512,(c,w,h)=>{
 c.fillStyle='#ce540e';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){c.fillStyle=rand()>.4?'#f6812c':'#ac3805';c.beginPath();c.arc(x+(y%2)*1.5,y,1.14,0,tau);c.fill()}
 c.strokeStyle='#21130d';c.lineWidth=6
 for(let offset of [0,256,512,768,1024]){c.beginPath();c.moveTo(offset,0);c.lineTo(offset,h);c.stroke()}
 for(let m of [0,-1,1]){c.beginPath();for(let x=0;x<=w;x+=2)c.lineTo(x,256+m*(123+67*Math.cos(x/512*tau)));c.stroke()}
 c.fillStyle='#441907';c.font='italic bold 52px Georgia';c.fillText('LG',91,232);c.fillText('LG',603,232)})
 ball=mesh(arena,new T.SphereGeometry(.12,60,42),new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.0013,roughness:.65}))
 shadow=mesh(rig,new T.CircleGeometry(.126,40),new T.MeshBasicMaterial({color:0x061221,transparent:true,opacity:.4}),0,0,-.341)
 flash=glow(rig,0,.1,.25,0xffb05c,1.8,0)
 shield=group(rig,0,.23,.24)
 let col=plain(0xff7e58)
 for(let radius of [.208,.234,.289])mesh(shield,new T.TorusGeometry(radius,.004,6,6),col)
 mesh(shield,new T.CircleGeometry(.286,6),new T.MeshBasicMaterial({color:0xff4b20,opacity:.22,transparent:true,side:T.DoubleSide,depthWrite:false}))
 shield.rotation.x=-pi*.27
 for(let a=0;a<6;a++)rod(shield,[.21*Math.cos(a*pi/3),.21*Math.sin(a*pi/3),0],[.29*Math.cos(a*pi/3),.29*Math.sin(a*pi/3),0],.004,col)
 burst=new T.BufferGeometry();burst.setAttribute('position',new T.BufferAttribute(new Float32Array(96*3),3))
 dust=new T.Points(burst,new T.PointsMaterial({size:.013,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));dust.frustumCulled=false;rig.add(dust)
}
function cloth(dt){
 const attr=net.attributes.position
 let n=0
 for(let i=0;i<12;i++)for(let j of [-1,1])for(let l=0;l<9;l++)for(let k of [l,l+1]){
 let v=k/9,a=(i+j*k*.5)*tau/12,contact=Math.exp(-(((dt-.06-.18*v)/.092)**2)),wave=dt<0?0:Math.sin(dt*19-3*v)*Math.exp(-dt*3)
 let r=.222-.105*Math.sin(v*1.8)+.061*contact*v+.015*wave*v
 attr.setXYZ(n++,r*Math.cos(a)+wave*v*.046,-.43*v-.089*contact*v+.05*wave*v,r*Math.sin(a)-contact*v*.041)
 }
 let up=new V(0,1,0),m=new T.Matrix4(),q=new T.Quaternion(),a0=new V(),b0=new V()
 for(let i=0;i<216;i++){
 a0.fromBufferAttribute(attr,i*2);b0.fromBufferAttribute(attr,i*2+1).sub(a0)
 let len=b0.length();a0.addScaledVector(b0,.5);q.setFromUnitVectors(up,b0.normalize())
 net.laces.setMatrixAt(i,m.compose(a0,q,new V(1,len+.002,1)))
 }
 net.laces.instanceMatrix.needsUpdate=true
 attr.needsUpdate=true
}
function buildTrack(){
 let reflection=tex(512,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 ;[[0,'#52617b'],[.32,'#202c45'],[.47,'#9dabb7'],[.5,'#080e17'],[1,'#334051']].forEach(([i,v])=>g.addColorStop(i,v))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let k=0;k<10;k++){c.fillStyle=k%3?'#fdfcff':'#9edefa';c.fillRect(k*53,40,42,17);c.fillRect(k*53,95,40,5)}
 })
 reflection.mapping=T.EquirectangularReflectionMapping

 race=group(scene);car=group(race)
 const paint=mat(0x06bdb7,.65,.22),carbon=mat(0x142331,.46,.31),rubber=mat(0x11131b,.04,.79),steel=mat(0x798fa2,.58,.25),white=plain(0xeaffff),mint=plain(0x58ffdc)
 for(let m of [paint,carbon,steel,rubber]){m.envMap=reflection;m.envMapIntensity=m===paint?1.5:.62}
 road=tex(512,1024,(c,w,h)=>{
 c.fillStyle='#242b34';c.fillRect(0,0,w,h)
 for(let i=0;i<48000;i++){c.fillStyle=rand()<.5?'#ffffff11':'#0002';c.fillRect(rand()*w,rand()*h,1,3)}
 for(let x of [8,500,175,337]){c.fillStyle='#edefe9';c.fillRect(x,0,3,x===175||x===337?308:h)}
 for(let i=0;i<16;i++){c.fillStyle=i%2?'#c64942':'#f4f0e7';for(let x of [0,504])c.fillRect(x,i*64,8,64)}})
 road.wrapT=T.RepeatWrapping;road.repeat.y=9
 mesh(race,new T.PlaneGeometry(13,210),new T.MeshStandardMaterial({map:road,roughness:.69}),0,0,-68).rotation.x=-pi/2
 let wall=tex(1024,128,(c,w,h)=>{c.fillStyle='#101927';c.fillRect(0,0,w,h);c.fillStyle='#53f0d6';c.fillRect(0,0,w,8);c.font='italic bold 77px Arial';c.fillText('LEAGUE OF GOATS    ///    LG',12,96)})
 for(let i=-1;i<=1;i+=2)for(let j=0;j<3;j++){
 let st=box(race,.012,.035,144,j===0?mint:white,i*6.2,2.02+j*.36,-40)
 }
 wall.wrapS=T.RepeatWrapping;wall.repeat.x=19;wallOffset=z=>wall.offset.x=z*19/210
 rail=group(race)
 for(let i of [-1,1]){
 mesh(race,new T.PlaneGeometry(210,1.5),new T.MeshBasicMaterial({map:wall}),6.4*i,.75,-68).rotation.y=-pi/2*i
 for(let j=0;j<12;j++){
 let z=20-j*11
 if(i<0)box(rail,.08,6,.08,steel,6.45*i,3,z)
 box(rail,2,.13,.35,white,5.6*i,6,z)
 glow(rail,5.6*i,5.92,z,0xaee7ff,5,.85)
 glow(rail,6.2*i,1.2,z,0x5edaff,3,.6)
 if(i<0)box(rail,13,.08,.26,steel,0,6.16,z)
 
 }
 }
 for(let x of [-1,1])for(let z of [-1.55,1.53]){
 let sh=mesh(car,new T.PlaneGeometry(1.65,2.8),new T.MeshBasicMaterial({map:halo,color:0,transparent:true,depthWrite:false}),x*.84,.017,z);sh.rotation.x=-pi/2
 }
 let shade=mesh(car,new T.PlaneGeometry(3.6,7),new T.MeshBasicMaterial({map:halo,color:0,transparent:true,opacity:.97,depthWrite:false}),0,.012,0);shade.rotation.x=-pi/2
 function shell(points,m){
 let vertices=[],idx=[]
 let curves=[0,1,2,3].map(n=>new T.CatmullRomCurve3(points.map((p,i)=>new V(i,p[n],0))))
 points=Array.from({length:49},(_,i)=>curves.map(curve=>curve.getPoint(i/48).y))
 points.forEach(([z,w,h,y],j)=>{
 for(let i=0;i<16;i++){let a=tau*i/16;vertices.push(w*Math.cos(a),y+h*Math.sin(a),z);if(j){let k=j*16+i,b=j*16+(i+1)%16;idx.push(k,k-16,b,b,k-16,b-16)}}})
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();m.side=T.DoubleSide;mesh(car,g,m)
 }
 shell([[-2.52,.08,.046,.23],[-1.5,.205,.14,.39],[-.48,.39,.29,.46],[.26,.44,.32,.47],[.65,.39,.46,.61],[1.3,.25,.32,.49],[2.12,.12,.08,.27]],paint)
 shell([[-1,.26,.01,.21],[-.86,.59,.14,.36],[-.62,.78,.22,.39],[.27,.8,.25,.39],[1.37,.43,.17,.32],[1.7,.24,.056,.24]],carbon)
 box(car,1.63,.07,2.6,carbon,0,.16,.32)
 for(let k=0;k<4;k++){
 let blade=box(car,1.84,.029,.174,k===3?paint:carbon,0,.087+k*.044,-2.48+k*.138)
 blade.rotation.x=-.19-k*.04
 }
 
 box(car,1.14,.09,.42,carbon,0,.95,2.04)
 box(car,1.14,.066,.28,paint,0,1.07,2.12)
 let scoop=mesh(car,new T.SphereGeometry(.16,24,14),carbon,0,1,.62);scoop.scale.set(.93,.74,1.67)
 let seat=mesh(car,new T.SphereGeometry(.177,30,20),mat(0xe7b43a,.5,.26),0,.89,.09)
 let visor=mesh(car,new T.SphereGeometry(.182,24,14),carbon,0,.91,.069);visor.scale.y=.36
 let cockpit=mesh(car,new T.SphereGeometry(.28,28,16),carbon,0,.746,.025);cockpit.scale.set(1,.6,1.45)
 let guard=mesh(car,new T.TorusGeometry(.31,.028,8,40),steel,0,.916,0);guard.rotation.x=pi/2;guard.scale.y=1.4
 rod(car,[0,.7,-.46],[0,.92,-.43],.026,carbon)
 for(let side of [-1,1]){
 let fin=new T.Shape()
 fin.moveTo(-.28,0);fin.lineTo(.22,0);fin.quadraticCurveTo(.36,.03,.29,.32);fin.quadraticCurveTo(-.31,.25,-.28,0)
 let tip=mesh(car,new T.ExtrudeGeometry(fin,{depth:.013,bevelSize:.009,bevelThickness:.007,bevelSegments:3}),paint,.91*side,.065,-2.25)
 tip.rotation.y=-pi/2
 rod(car,[.23*side,.64,-.57],[.56*side,.73,-.55],.015,paint)
 let mirror=mesh(car,new T.SphereGeometry(.092,14,10),carbon,.57*side,.733,-.55);mirror.scale.set(1.4,.57,.87)
 for(let i=0;i<6;i++)box(car,.21,.018,.038,carbon,.53*side,.631-i*.004,.16+i*.09).rotation.z=-side*.29
 for(let n=0;n<4;n++)box(car,.032,.13,.5,carbon,.18*side*(n+1),.14,1.68).rotation.x=-.26
 box(car,.05,.5,.52,carbon,.56*side,.84,2.03)
 rod(car,[.16*side,.33,1.6],[.4*side,1,2.12],.045,carbon)
 box(car,.08,.05,1.8,paint,.787*side,.205,.2)
 for(let z of [-1.55,1.53]){
 let wh=group(car,.86*side,.374,z);wheels.push(wh)
 let depth=z>0?.44:.34
 let profile=[[-.5,0],[-.5,.31],[-.48,.346],[-.43,.36],[-.34,.366],[.34,.366],[.43,.36],[.48,.346],[.5,.31],[.5,0]]
 mesh(wh,new T.LatheGeometry(profile.map(([u,r])=>new T.Vector2(r,u*depth)),48),rubber).rotation.z=pi/2
 mesh(wh,new T.CylinderGeometry(.072,.072,depth+.06,24),steel).rotation.z=pi/2
 mesh(wh,new T.CylinderGeometry(.238,.238,depth+.018,36),carbon).rotation.z=pi/2
 mesh(wh,new T.TorusGeometry(.313,.012,8,48),mint,(depth/2+.004)*side,0,0).rotation.y=pi/2
 for(let n=0;n<5;n++)box(wh,.026,.032,.424,steel,(depth/2+.012)*side,0,0).rotation.x=n*pi/5
 for(let i of [-1,1])rod(car,[.12*side,.345,z+.5*i],[.85*side,.355,z],.029,carbon)
 }}
 const number=tex(320,160,(c,w,h)=>{c.fillStyle='#091726';c.fillRect(0,0,w,h);c.font='italic bold 108px Arial';c.fillStyle='#f6f1dd';c.textAlign='center';c.fillText('LG',160,120)})
 for(let side of [-1,1]){
 let decal=mesh(car,new T.PlaneGeometry(.66,.285),new T.MeshBasicMaterial({map:number}),side*.803,.384,-.14);decal.rotation.y=side*pi/2
 box(car,.02,.022,1.06,mint,side*.802,.235,-.1)
 }
 box(car,.2,.09,.08,plain(0xff2806),0,.33,2.14);glow(car,0,.33,2.25,0xff2700,.85)
 other=car.clone()
 let bronze=mat(0xff5a0a,.49,.25),orange=plain(0xff9936)
 bronze.envMap=reflection;other.traverse(o=>{if(o.material===paint)o.material=bronze;if(o.material===mint)o.material=orange})
 race.add(other)
 for(let n of other.children)if(n.children.length>=5)wheels.push(n)
 trackSign=group(race)
 box(trackSign,13,.84,.46,carbon,0,5.3,0)
 for(let n=-5;n<6;n++)box(trackSign,.77,.18,.55,n%2?white:mint,n,5.3,0)
 for(let i of [-1])box(trackSign,.27,5.3,.27,steel,i*6.15,2.65,0)
}
function aim(p,q,fov){
 cam.position.set(...p);cam.lookAt(...q);cam.fov=fov;cam.updateProjectionMatrix()
}
let captionKey=-1
function update(t){
 const aspect=cam.aspect,safe=Math.max(.4,Math.min(1,aspect/.99))
 arena.visible=mode!==2;race.visible=!arena.visible
 let event=events[mode],at=mode===0?2.36:mode===1?1.64:2.29,d=t-at,hit=d>=0
 let gain=mode===0?22:mode===2?11:0
 if(captionKey!==mode*2+Number(hit)){
 captionKey=mode*2+Number(hit)
 $('you').textContent=101+(hit?gain:0)
 $('title').textContent=hit?(mode===1?'Rejected':mode===2?'Overtake +11':'The Last Dance'):event[1]
 $('why').textContent=hit?(mode===1?'Mutombo blocks Jordan  ·  22 → 0':mode===2?'Hammer Time  ·  7 + 4 = 11':'Pippen assist  ·  (10 + 1) × 2 = 22'):event[2]
 }
 $('bar').style.transform='scaleX('+cl(t/event[3])+')'
 if(mode===2){
 const z=(t*21+t*t*4),u=ease((t-1.55)/1.45),v=ease(t/2)
 rail.position.z=z%11;road.offset.y=z*9/210;wallOffset(z)
 car.position.x=1.42+.63*Math.sin(pi*u);car.rotation.y=-.056*Math.sin(t*2)
 other.position.set(-1.26,0,(t-2.15)*6)
 trackSign.position.z=z-52
 wheels.forEach(w=>w.rotation.x=-z/.37)
 let f=.76/safe
 aim([car.position.x+mix(3.4,2.65,v)*f+3.2*f*Math.sin(pi*u),1.04+.58*(1-v)+.016*Math.sin(19*t)+.76*Math.sin(pi*u),mix(-5.65,6.4,u)*f],[car.position.x-.65,.41,-.12],50)
 light.color.set(0x5bffff);light.position.set(-1,2,0);light.intensity=4+4*Math.cos(z/11*tau)
 return
 }
 const block=mode===1
 // Ballistic flight with time dilation at the rim. World units are metres.
 let tau0=d<0?d*(.196+.080*-d)*(block?1.18:.79):d*(.22+.34*d)
 let a=1.16*tau0,b=-2.32*tau0-4.905*tau0*tau0,c=-1.97*tau0
 if(block){
 a-=.042;b+=.306;c+=.29
 if(hit){a=-.042-1.12*tau0;b=.306+1.4*tau0-4.905*tau0*tau0;c=.29+2.71*tau0}
 }
 if(hit&&!block){a*=.12;c*=.10}
 if(b< -2.93){let u=block?tau0-.967:tau0-.574;b=-2.93+Math.max(0,3.4*u-4.905*u*u)}
 ball.position.set(a,3.05+b,c);ball.rotation.set(tau0*6.7+.2,.35+tau0*1.4,-.36+tau0*1.9)
 shadow.position.set(a+.028,b-.03,-.341);shadow.visible=Math.abs(a)<.74&&b<.76&&b>-.055&&c>-.29
 ballShadow.position.set(a,.01,c)
 cloth(block?-2:tau0)
 shield.visible=block&&d>-.52&&d<.42
 shield.scale.setScalar(.01+ease((d+.52)/.36)*(1-ease(d/.42))*(1+Math.max(d,0)*1.6))
 shield.rotation.z=.24+d*1.6
 const intensity=hit?Math.exp(-d*6):0
 flash.material.color.set(block?0xff4828:0xffd689);flash.material.opacity=intensity*.84
 flash.position.y=block?.29:0
 for(let i=0;i<glows.length;i++)glows[i].material.opacity=.48+intensity*.48+.09*Math.sin(t*4+i);light.position.set(0,3.45,.7);light.color.set(block?0xff663a:0xffd493);light.intensity=.32+intensity*4
 dust.visible=hit&&d<.88
 if(dust.visible){
 let pos=burst.attributes.position
 for(let i=0;i<96;i++){
 let q=i*2.4,u=.25+(i*13%23)/19
 pos.setXYZ(i,Math.cos(q)*d*u,(block?.31:0)+Math.sin(q)*d*u-.85*d*d,(block?.27:0)+Math.cos(i)*d*.6)
 }
 pos.needsUpdate=true;dust.material.opacity=1-cl(d/.88);dust.material.color.set(block?0xff8760:0xffdf94)
 }
 let v=ease(t/(at+.33)),pull=ease(d/1.2),zoom=1/safe
 let px=mix(1.68,.48,v)+.52*pull,pz=mix(1.07,1.14,v)+.52*pull
 let aimY=3.07+Math.max(-.9,b)*mix(.88,.47,v)+(block?.13:0)-.17*pull
 let eye=[px*zoom,3.05+mix(-.36,.43,v)-.55*pull,pz*zoom+Math.max(c,0)*.9]
 let look=[a*mix(.67,.18,v),aimY,Math.max(c,0)*mix(.76,.2,v)]
 if(block&&hit){eye[0]+=.052*Math.sin(d*60)*intensity;look[0]+=.022*Math.sin(d*72)*intensity}
 aim(eye,look,46+5*pull)
}
function resize(){
 let parent=$('stage');width=parent.clientWidth;height=parent.clientHeight
 cam.aspect=width/height
 ratio=quality===1?Math.min(2,devicePixelRatio):quality===2?.75:Math.min(Math.max(1.2,devicePixelRatio),1.65,Math.sqrt(1120000/(width*height)))*adaptive
 renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false)
 if(!playing)draw(progress||($('play').textContent==='Replay'?events[mode][3]:0))
}
function draw(t){update(t);if(!movie)renderer.render(scene,cam)}
const warmed=new Set()
async function warm(i){
 if(warmed.has(i))return
 const gl=renderer.getContext()
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 gl.flush()
 const start=performance.now()
 while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-start<12000)await new Promise(r=>setTimeout(r,28))
 gl.deleteSync(fence)
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 warmed.add(i)
}
function stop(){
 $('take').pause()
 epoch++;playing=false;cancelAnimationFrame(frameId);silence()
}
function select(i){
 stop();mode=i;
 if(movie){$('take').src=i+'.mp4';$('take').muted=true;$('take').load()}
 progress=0;elapsed=[];$('play').textContent=['Play shot','Play block','Play race'][i];$('stage').style.setProperty('--ink',events[i][4])
 $('tag').textContent=events[i][0];$('stats').textContent='Ready'
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 draw(0)
}
function run(now){
 if(!playing)return
 progress=cl((now-started)/1000/events[mode][3])*events[mode][3]
 if(last&&now>last)elapsed.push(now-last)
 last=now
 if(!movie&&!quality&&elapsed.length===12&&elapsed.slice(2).filter(v=>v>27).length>4&&adaptive>.55){adaptive=.54;resize()}
 draw(progress)
 if(progress<events[mode][3])frameId=requestAnimationFrame(run)
 else{
 playing=false;progress=0;$('play').textContent='Replay'
 let sorted=elapsed.slice().sort((a,b)=>a-b)
 if(movie){
 let q=$('take').getVideoPlaybackQuality?.()
 $('stats').textContent=q?(q.droppedVideoFrames-baseDrops)+' / '+(q.totalVideoFrames-baseTotal)+' dropped':'Complete'
 }else $('stats').textContent=Math.round(1000*elapsed.length/Math.max(1,now-window.measureStart))+' fps  ·  p95 '+Math.round(sorted[Math.floor(.95*sorted.length)]||0)+' ms'
 }
}
async function play(){
 if(playing){stop();$('play').textContent='Resume';return}
 let key=++epoch
 $('stats').textContent='Warming up'
 try{await ready()}catch{sound=false;$('audioBtn').textContent='Retry audio'}
 if(key!==epoch)return; if(movie){
 const vid=$('take')
 if(!progress)vid.currentTime=0
 try{await vid.play()}catch{if(key===epoch)$('stats').textContent='Video unavailable';return}
 let q=vid.getVideoPlaybackQuality?.()
 baseDrops=q?.droppedVideoFrames||0;baseTotal=q?.totalVideoFrames||0
 }else await warm(mode)
 if(key!==epoch||document.hidden){if(document.hidden)$('take').pause();return}
 playing=true;last=0;elapsed=[];$('play').textContent='Pause';$('stats').textContent=quality===2?'Lite':quality===1?'High':'Auto'
 silence();scoreSound(progress);started=performance.now()-progress*1000;window.measureStart=performance.now()
 frameId=requestAnimationFrame(run)
}
function init(){
 renderer=new T.WebGLRenderer({canvas:$('surface'),antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.setClearColor(0x080f1c)
 scene=new T.Scene();cam=new T.PerspectiveCamera(48,1,.025,210)
 scene.fog=new T.FogExp2(0x0c1625,.042)
 lights();buildCourt();buildTrack()
 function format(use){
 movie=use
 $('take').hidden=!use;$('surface').hidden=use;$('quality').hidden=use
 $('gpu').setAttribute('aria-pressed',!use);$('movie').setAttribute('aria-pressed',use)
 select(mode)
 }
 $('gpu').onclick=()=>format(false);$('movie').onclick=()=>format(true)
 resize();format(true)
 window.addEventListener('resize',resize)
 $('quality').onchange=e=>{quality=e.target.selectedIndex;adaptive=1;resize()}
 $('audioBtn').onclick=async()=>{sound=!sound;silence();if(sound)try{await ready();if(playing)scoreSound(progress)}catch{sound=false}
 $('audioBtn').textContent=sound?'Sound on':'Sound off'}
 $('play').onclick=play
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{select(i);play()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing)play();silence()}})
 $('surface').addEventListener('webglcontextlost',e=>{e.preventDefault();stop();$('err').textContent='Graphics paused. Reload to restart.'})
 if(new URLSearchParams(location.search).has('test'))window.lab={select,draw,renderer,setup(){cam.aspect=960/448;renderer.setSize(960,448,false)},snap(t){draw(t);return renderer.domElement.toDataURL("image/jpeg",.96).split(",")[1]},play,stop,get data(){return {mode,progress,playing,ratio,elapsed,loaded:Object.keys(buffers)}}}
}
try{init()}catch(e){console.error(e);$('err').textContent='3D unavailable. Open in a browser with WebGL 2 enabled.';$('play').disabled=true}
