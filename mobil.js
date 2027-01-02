//#BAGIAN 05
/* ===== MOBIL S13 (GLB) ===== */
const URL_GLB='https://cdn.jsdelivr.net/gh/kramasenjaya-art/Nissandevilz@main/1992_nissan_silvia_s13.glb';
const car=new T.Group(),body=new T.Group();car.rotation.order='YXZ';car.add(body);scene.add(car);
let wheels=[],shell=null,source=null,flip=0,rearW={x:.75,z:-1.3};
try{flip=+localStorage.getItem('s13flip2')||0}catch(e){}
const fail=m=>{const l=$('load');l.style.display='block';l.style.color='#ff6a5a';l.textContent='Gagal memuat S13: '+m};
const NAME=/wheel|tire|tyre|rim|empty|cube|front|rear|left|right|(^|[^a-z])(fl|fr|rl|rr)([^a-z]|$)/i;
const SKIP=/steer|setir|caliper|brake|spare|arch|fender|trim/i;
const boxOf=o=>new T.Box3().setFromObject(o,true);
const info=o=>{const b=boxOf(o);return{o,b,c:b.getCenter(V()),s:b.getSize(V())}};
const atCorner=i=>!i.b.isEmpty()&&i.c.y<.65&&Math.abs(i.c.x)>.45&&Math.abs(i.c.z)>.7;
const quadOf=p=>(p.z>0?'F':'R')+(p.x>0?'L':'R');
const roundWheel=i=>{const d=Math.max(i.s.y,i.s.z);return d>.45&&d<.95&&i.s.x<.6&&Math.abs(i.s.y-i.s.z)<d*.3};
const inside=(o,list)=>{for(let p=o;p;p=p.parent)if(list.includes(p))return true;return false};
function findWheels(m){
 const named=[],meshes=[];
 (function walk(o){const i=info(o);
  if(!SKIP.test(o.name)){
   if(o!==m&&NAME.test(o.name)&&atCorner(i)&&roundWheel(i)){named.push(i);return} /* ambil parent teratas */
   if(o.isMesh&&atCorner(i)&&Math.max(i.s.y,i.s.z)<.95&&i.s.x<.6)meshes.push(i)}
  o.children.forEach(walk)})(m);
 const out={};
 for(const q of['FL','FR','RL','RR']){
  let list=named.filter(i=>quadOf(i.c)===q),how='parent/nama';
  if(!list.length){list=meshes.filter(i=>quadOf(i.c)===q);how='posisi'}
  list.sort((a,b)=>Math.max(b.s.y,b.s.z)-Math.max(a.s.y,a.s.z));
  const main=list[0];if(!main||Math.max(main.s.y,main.s.z)<.4)continue;
  const nodes=list.filter(i=>i.c.distanceTo(main.c)<.35).map(i=>i.o);
  /* velg/hub yang terpisah di titik yang sama ikut muter */
  meshes.forEach(i=>{if(i.c.distanceTo(main.c)<.22&&!inside(i.o,nodes))nodes.push(i.o)});
  out[q]={nodes,how}}
 return out}
/* sumbu as roda = arah sebaran titik paling tipis */
function axle(nodes){
 const pts=[],v=V();
 nodes.forEach(n=>n.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,step=Math.max(1,p.count/1500|0);
  for(let i=0;i<p.count;i+=step)pts.push(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).clone())}));
 const mean=V();pts.forEach(p=>mean.add(p));mean.divideScalar(pts.length);
 let xx=0,yy=0,zz=0,xy=0,xz=0,yz=0;
 for(const p of pts){const x=p.x-mean.x,y=p.y-mean.y,z=p.z-mean.z;xx+=x*x;yy+=y*y;zz+=z*z;xy+=x*y;xz+=x*z;yz+=y*z}
 const t=xx+yy+zz,a=V(1,.01,.01);
 for(let i=0;i<150;i++)a.set((t-xx)*a.x-xy*a.y-xz*a.z,-xy*a.x+(t-yy)*a.y-yz*a.z,-xz*a.x-yz*a.y+(t-zz)*a.z).normalize();
 if(a.x<0)a.negate();
 return a.x>.7?a:V(1,0,0)}
function guessBack(m){let f=0,nf=0,r=0,nr=0;m.traverse(o=>{if(!o.isMesh)return;const n=o.name+' '+o.parent.name,z=boxOf(o).getCenter(V()).z;
 if(/front|head.?l/i.test(n)){f+=z;nf++}if(/rear|tail|trunk|exhaust|spoiler|wing/i.test(n)){r+=z;nr++}});
 return nf&&nr&&f/nf<r/nr}
function build(){
 wheels.forEach(w=>car.remove(w.piv));if(shell)body.remove(shell);wheels=[];
 const rig=new T.Group(),wrap=new T.Group(),m=source.clone(true);wrap.add(m);rig.add(wrap);
 const upd=()=>rig.updateMatrixWorld(true);upd();
 let size=boxOf(wrap).getSize(V());
 if(size.x>size.z){wrap.rotation.y=Math.PI/2;upd();size=boxOf(wrap).getSize(V())}
 wrap.scale.setScalar(4.5/size.z);upd();
 if(guessBack(wrap))wrap.rotation.y+=Math.PI;
 wrap.rotation.y+=flip*Math.PI;upd();
 const b=boxOf(wrap),c=b.getCenter(V());wrap.position.set(-c.x,-b.min.y,-c.z);upd();
 const f=p=>p.x.toFixed(2)+','+p.y.toFixed(2)+','+p.z.toFixed(2);
 const tree=[];m.traverse(o=>tree.push((o.name||'(tanpa nama)')+' ['+(o.isMesh?'Mesh':o.isGroup?'Group':o.type)+'] '+f(o.getWorldPosition(V()))));
 const found=findWheels(m),head=[];
 for(const q in found){
  const{nodes,how}=found[q],bx=new T.Box3();nodes.forEach(n=>bx.union(boxOf(n)));
  const mid=bx.getCenter(V()),ax=axle(nodes),front=q[0]==='F';
  head.push(q+' ('+how+') '+f(mid)+' : '+nodes.map(n=>n.name||n.type).join(', '));
  const piv=new T.Group(),camber=new T.Group(),spin=new T.Group(),align=new T.Group();
  piv.position.copy(mid);piv.add(camber);camber.add(spin);spin.add(align);rig.add(piv);upd();
  nodes.forEach(n=>align.attach(n));
  align.quaternion.setFromUnitVectors(ax,V(1,0,0)); /* luruskan camber bawaan */
  upd();const r=Math.max(.2,boxOf(align).getSize(V()).y/2);
  camber.rotation.z=(q[1]==='L'?1:-1)*(front?2:3)*Math.PI/180;
  if(!front)rearW={x:Math.abs(mid.x),z:mid.z};
  wheels.push({piv,spin,front,r,a:0,st:0,dy:r-mid.y})}
 /* napakkan ban ke aspal, bodi ikut */
 const dy=wheels.length?wheels.reduce((t,w)=>t+w.dy,0)/wheels.length:0;
 wrap.position.y+=dy;wheels.forEach(w=>w.piv.position.y+=dy);
 shell=wrap;body.add(wrap);body.position.y=CONFIG.pivotBodi;wrap.position.y-=CONFIG.pivotBodi; /* bodi terpisah dari ban */wheels.forEach(w=>car.add(w.piv));
 $('dbg').textContent='Ban ketemu: '+wheels.length+'/4\n'+head.join('\n')+'\n\nSEMUA NODE ('+tree.length+'):\n'+tree.join('\n');
 if(wheels.length<4)$('dbg').style.display='block';dmgSetup();trimCar();setTimeout(warm)}
const draco=new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
const painted=new Map();
function paint(m){if(!m.isMeshStandardMaterial||m.transparent||m.opacity<1||/glass|lamp|light|rubber|tire|tyre|plastic|interior/i.test(m.name)||(!m.map&&m.color.r+m.color.g+m.color.b<.12))return m;
 let p=painted.get(m);if(!p){p=new T.MeshPhysicalMaterial();T.MeshStandardMaterial.prototype.copy.call(p,m);p.defines={STANDARD:'',PHYSICAL:''};p.clearcoat=1;p.clearcoatRoughness=.07;p.roughness=Math.min(m.roughness,.36);p.metalness=Math.max(m.metalness,.3);painted.set(m,p)}return p}
new GLTFLoader().setDRACOLoader(draco).load(URL_GLB,g=>{try{
  source=g.scene;
  source.traverse(o=>{o.visible=true;if(!o.isMesh)return;o.userData.see=[].concat(o.material).some(m=>m.transparent||m.opacity<1||m.transmission>0);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;
   if(!o.userData.see&&!/glass|lamp|light|lens|wheel|tyre|tire|rim|seat|interior/i.test(o.name+' '+o.parent.name)){const a=[].concat(o.material).map(paint);o.material=Array.isArray(o.material)?a:a[0]}
   for(const mt of[].concat(o.material)){mt.side=T.DoubleSide;
    if(!/glass|kaca|window|windshield|lamp|light|lens/i.test(mt.name+' '+o.name)){mt.transparent=false;mt.opacity=1;mt.depthWrite=true;if(mt.transmission)mt.transmission=0}
    if(mt.metalness>.35)mt.metalness=.35;
    for(const k of['map','emissiveMap'])if(mt[k])mt[k].colorSpace=T.NoColorSpace;
    mt.needsUpdate=true}});
  build();$('load').style.display='none'}catch(e){console.error(e);fail(e.stack||e.message)}},
 p=>{$('load').textContent='Loading S13... '+(p.total?Math.min(100,p.loaded/p.total*100|0)+'%':(p.loaded/1048576).toFixed(1)+' MB')},
 e=>{console.error(e);fail(e.message||String(e))});
$('LOG').onpointerdown=()=>{const d=$('dbg');d.style.display=d.style.display==='block'?'none':'block'};
$('FLIP').onpointerdown=()=>{if(TG)return toTop();if(!source)return;flip^=1;try{localStorage.setItem('s13flip2',flip)}catch(e){}build()};

/* ===== EFEK ===== */
const skidM=new T.InstancedMesh(boxG,new T.MeshBasicMaterial({color:0x0b0b0c,transparent:true,opacity:.6,depthWrite:false}),900);
skidM.frustumCulled=false;scene.add(skidM);const dum=new T.Object3D();let skidN=0,last=[null,null];
dum.scale.setScalar(0);dum.updateMatrix();for(let i=0;i<900;i++)skidM.setMatrixAt(i,dum.matrix);
const SK=[V(),V()],SMK=V(),ZONES=['front','back','left','right'],zv={},CLIPN=V(-1,0,0),OUT={vf:0,sp:0,slip:0},IDLE={vf:0,sp:0,slip:0},prevP=V(),realP=V();let prevH=0,accT=0;
function skid(k,p){const a=last[k];if(a){const d=a.distanceTo(p);if(d<.35)return;if(d<3){dum.position.copy(a).add(p).multiplyScalar(.5);dum.lookAt(p);dum.scale.set(.28,.012,d+.05);dum.updateMatrix();skidM.setMatrixAt(skidN++%900,dum.matrix);skidM.instanceMatrix.needsUpdate=true}}last[k]=SK[k].copy(p)}
const puff=tex(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
const smoke=[];for(let i=0;i<70;i++){const s=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,opacity:0,depthWrite:false}));s.visible=false;scene.add(s);smoke.push({s,life:0})}
let smI=0;function puffAt(p){const o=smoke[smI++%70];o.life=1;o.s.visible=true;o.s.position.copy(p);o.s.position.y+=.3}

//#BAGIAN 07
/* ===== DAMAGE ===== */
const DMG={front:0,back:0,left:0,right:0,cool:0},debris=[];
let parts={},bay=null,bayF=null,bayR=null,dents=[],boxCar=null;
const nameOf=o=>[o.name,o.parent&&o.parent.name,o.parent&&o.parent.parent&&o.parent.parent.name,o.material&&o.material.name].join(' ').toLowerCase();
const darkBack=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n if(!gl_FrontFacing)gl_FragColor.rgb*=.12;')};
const greyBack=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n if(!gl_FrontFacing)gl_FragColor.rgb=vec3(.133);')};
const relOf=o=>new T.Matrix4().copy(car.matrixWorld).invert().multiply(o.matrixWorld);
function reg(o,kind){const p=o.geometry.attributes.position,rel=relOf(o),base=[];
 for(let i=0;i<p.count;i++)base.push(V().fromBufferAttribute(p,i).applyMatrix4(rel));
 const e={o,kind,base,off:base.map(()=>V()),inv:rel.clone().invert(),n:nameOf(o),box:new T.Box3()};
 const ix=o.geometry.index;for(let i=0;i<(ix?ix.count:p.count);i++)e.box.expandByPoint(base[ix?ix.getX(i):i]);
 e.c=e.box.getCenter(V());dents.push(e);return e}
function split(e,test){ /* pisahkan segitiga jadi part sendiri */
 const g=e.o.geometry,ix=g.index,n=ix?ix.count:g.attributes.position.count,a=[],b=[],m=V();
 for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);m.set(0,0,0);t.forEach(k=>m.add(e.base[k]));(test(m.divideScalar(3))?a:b).push(...t)}
 if(!a.length)return null;
 const g2=g.clone();g2.setIndex(a);g.setIndex(b);
 const o=new T.Mesh(g2,e.o.material);o.position.copy(e.o.position);o.quaternion.copy(e.o.quaternion);o.scale.copy(e.o.scale);o.castShadow=true;o.frustumCulled=false;
 e.o.parent.add(o);o.updateMatrixWorld(true);return o}
function group(list){if(!list.length)return null;const bx=new T.Box3();list.forEach(o=>bx.union(reg(o,'body').box));
 const g=new T.Group(),c=bx.getCenter(V());g.position.copy(c);g.position.y-=CONFIG.pivotBodi;body.add(g);g.updateMatrixWorld(true);list.forEach(o=>g.attach(o));
 g.userData={h:Math.max(.08,(bx.max.y-bx.min.y)/2),box:bx,stage:0,list};return g}
function plate(w,h,d,x,y,z,c,p){const m=new T.Mesh(new T.BoxGeometry(w,h,d),lam(c));m.position.set(x,y-CONFIG.pivotBodi,z);(p||bay).add(m);return m}
function trimCar(){car.updateMatrixWorld(true);shell.traverse(o=>{if(!o.isMesh)return;const d=new T.Box3().setFromObject(o).getSize(V());o.castShadow=Math.max(d.x,d.y,d.z)>.7;o.frustumCulled=true})}
function dmgSetup(){
 debris.splice(0).forEach(d=>scene.remove(d.g));if(bay)body.remove(bay);
 ['front','back','left','right'].forEach(k=>DMG[k]=0);dents=[];parts={};
 const rot=body.rotation.clone(),py=body.position.y;body.rotation.set(0,0,0);body.position.y=CONFIG.pivotBodi;
 const sp=car.position.clone(),sr=car.rotation.clone();car.position.set(0,0,0);car.rotation.set(0,0,0);car.updateMatrixWorld(true);
 const meshes=[];shell.traverse(o=>{if(o.isMesh)meshes.push(o)});
 boxCar=new T.Box3().setFromObject(shell,true);const B=boxCar,W=B.max.x;
 const list=meshes.map(o=>{o.geometry=o.geometry.clone();o.material=o.material.clone();
  const a=o.geometry.attributes.position,f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)f.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);
  o.geometry.setAttribute('position',new T.BufferAttribute(f,3));
  const n=nameOf(o),c=new T.Box3().setFromObject(o).getCenter(V()),see=o.userData.see||/glass|kaca|window|windshield|windscreen/.test(n),
   ends=Math.abs(c.z)>1.6,named=/light|lamp|lens/.test(n),lampy=named||(ends&&see&&c.y>.3&&c.y<1.05),glassy=!lampy&&see&&!ends&&c.y>B.max.y*.6&&Math.abs(c.x)<B.max.x*.95;
  if(glassy){const m=o.material;m.map=null;m.color.set(0x10161c);m.transparent=true;m.opacity=.88;m.roughness=.15;m.metalness=.1;m.transmission=0}
  if(lampy&&Math.abs(c.z)>.8){const m=o.material,front=c.z>0;m.map=m.emissiveMap=null;m.color.set(front?0xfff2cc:0xcc1122);m.transparent=false;m.opacity=1;m.transmission=0;m.metalness=0;if(m.emissive)m.emissive.set(front?0x665522:0x550000);m.needsUpdate=true}
  const kind=glassy?'glass':lampy?'lamp':/wheel|tyre|tire/.test(n)?'wheel':'body';
  if(kind==='body')o.material.onBeforeCompile=darkBack;return{o,kind,n}});
 const bodies=list.filter(l=>l.kind==='body'),named=r=>bodies.filter(l=>r.test(l.n)).map(l=>l.o);
 const lampBox=list.filter(l=>l.kind==='lamp').map(l=>new T.Box3().setFromObject(l.o).expandByScalar(.1));
 const hasPipe=named(/exhaust|muffler|knalpot/).length>0;
 const pick=(nameRe,zone,test)=>{let got=named(nameRe).filter(o=>zone(new T.Box3().setFromObject(o).getCenter(V())));
  if(!got.length)bodies.forEach(l=>{if(/exhaust|muffler|knalpot|wing|spoiler/.test(l.n)&&nameRe.source==='bumper')return;
   const e=reg(l.o,'tmp');dents.pop();const o=split(e,test);if(o)got.push(o)});return got};
 const wing=pick(/wing|spoiler/,c=>c.z<0,p=>p.z<B.min.z+.65&&p.y>B.max.y*.78);
 const fb=pick(/bumper/,c=>c.z>0,p=>p.z>B.max.z-.38&&p.y<.62&&!lampBox.some(b=>b.containsPoint(p)));
 const rb=pick(/bumper/,c=>c.z<0,p=>p.z<B.min.z+.3&&p.y<.62&&!lampBox.some(b=>b.containsPoint(p)));
 const used=[...wing,...fb,...rb];
 for(const o of[...fb,...rb]){o.material=o.material.clone();o.material.onBeforeCompile=greyBack}
 list.filter(l=>!used.includes(l.o)).forEach(l=>reg(l.o,l.kind));
 parts={wing:group(wing),front:group(fb),back:group(rb)};
 bay=new T.Group();body.add(bay);bayF=new T.Group();bayR=new T.Group();bayF.visible=bayR.visible=false;bay.add(bayF,bayR);
 plate(W*1.1,.3,.08,0,.45,B.max.z-.75,0x0a0a0a,bayF);plate(.7,.24,.05,0,.45,B.max.z-.68,0x151515,bayF);plate(.75,.14,.08,0,.3,B.max.z-.5,0xc4cad0,bayF);
 const fz=wheels.find(w=>w.front);
 for(const x of[-.48,.48])plate(.04,.3,.5,x,.45,fz?fz.piv.position.z:1.35,0x0c0c0c,bayF);
 plate(W*1.1,.28,.06,0,.46,B.min.z+.6,0x0a0a0a,bayR);
 if(!hasPipe)plate(.12,.12,.45,.5,.3,B.min.z+.3,0x777c80);
 if(parts.wing){const b=parts.wing.userData.box,y=B.max.y*.72;for(const x of[-.45,.45])plate(.07,Math.max(.08,b.min.y-y+.08),.18,x,(b.min.y+y)/2,(b.min.z+b.max.z)/2,0x050505)}
 car.position.copy(sp);car.rotation.copy(sr);body.rotation.copy(rot);body.position.y=py;car.updateMatrixWorld(true)}
function dent(P,n,depth){
 for(const e of dents){if(e.kind!=='body'||e.gone)continue;const a=e.o.geometry.attributes.position,q=V();let hit=false;
  e.base.forEach((b,i)=>{const d=Math.hypot(b.x-P.x,(b.y-P.y)*.7,b.z-P.z);if(d>=.6)return;hit=true;
   e.off[i].addScaledVector(n,depth*(1-d/.6)).clampLength(0,.12);q.copy(b).add(e.off[i]).applyMatrix4(e.inv);a.setXYZ(i,q.x,q.y,q.z)});
  if(hit){a.needsUpdate=true;e.o.geometry.computeVertexNormals()}}}
function lampOff(front,side){const z=front?boxCar.max.z:boxCar.min.z;
 const l=dents.filter(e=>e.kind==='lamp'&&Math.sign(e.c.z)===Math.sign(z)&&e.c.x*side>.25);
 l.forEach(e=>{const m=e.o.material;if(m.emissive)m.emissive.set(0)})}
function loose(key,stage,side){const g=parts[key];if(!g||g.userData.stage>=stage)return;g.userData.stage=stage;
 if(stage===1){if(key==='wing')g.rotation.z=side*.1;else{g.rotation.z=-side*.023;g.position.y-=.02}return}
 if(key==='front')bayF.visible=true;if(key==='back')bayR.visible=true;
 scene.attach(g);dents.forEach(e=>{if(g.userData.list.includes(e.o))e.gone=true});
 debris.push({g,v:V(C.vx*.6+Math.random()*2-1,3,C.vz*.6+Math.random()*2-1),n:0,done:false})}
function crash(nx,nz,vn){
 if(snd){const k=clamp(vn/16,.15,1);snd.shot('lowpass',220,.9*k,.3);snd.shot('bandpass',2300,.55*k,.16);snd.shot('bandpass',850,.4*k,.25)}
 if(!shell||DMG.cool>0)return;DMG.cool=.35;
 const fx=Math.sin(C.h),fz=Math.cos(C.h),lx=nx*fz-nz*fx,lz=nx*fx+nz*fz;
 const tx=boxCar.max.x/Math.max(Math.abs(lx),.01),tz=boxCar.max.z/Math.max(Math.abs(lz),.01),t=Math.min(tx,tz);
 const zone=tz<tx?(lz>0?'front':'back'):(lx>0?'left':'right'),P=V(lx*t,.55,lz*t),side=P.x>=0?1:-1;
 const hard=vn>6,add=(vn-2)/13;
 DMG[zone]=hard?Math.min(1,DMG[zone]+add):Math.max(DMG[zone],Math.min(.25,DMG[zone]+add));
 const d=DMG[zone];dent(P,V(-lx,0,-lz).normalize(),Math.min(.12,vn*.012));
 if(vn>9){let near=null,best=1e9;wheels.forEach(w=>{const q=w.piv.position.distanceTo(P);if(q<best){best=q;near=w}});if(near)near.wob=true}
 if(!hard)return;
 if(zone==='front'||zone==='back'){const f=zone==='front';
  if(d>=.35){loose(zone,1,side);lampOff(f,side);if(!f)loose('wing',1,side)}
  if(d>=.75){loose(zone,2,side);if(!f)loose('wing',2,side)}}}
function dmgUpdate(dt){
 DMG.cool-=dt;
 for(const q of debris){if(q.done)continue;const g=q.g,h=g.userData.h;q.v.y-=12*dt;g.position.addScaledVector(q.v,dt);g.rotation.x+=dt*4;g.rotation.z+=dt*2;
  const i=nearIdx(g.position.x,g.position.z),low=pts[i].y+h*.5;
  if(g.position.y<low){g.position.y=low;if(q.n++===0){q.v.y=Math.abs(q.v.y)*.4;q.v.x*=.5;q.v.z*=.5}else{q.done=true;g.rotation.x=0;g.rotation.z=.04}}}
 if(DMG.front>=.6&&Math.random()<dt*9){puffAt(SMK.set(0,.95,1.5).applyMatrix4(car.matrixWorld))}
 for(let j=0;j<wheels.length;j++){const w=wheels[j];w.piv.rotation.z=w.wob?Math.sin(w.a)*.08:0}
 for(let j=0;j<4;j++){const k=ZONES[j],d=DMG[k];if(zv[k]===d)continue;zv[k]=d;const el=$('z_'+k);el.style.background='hsl('+(52-52*d)+' 95% 52%)';el.style.opacity=d?1:.35}}
const nearIdx=(x,z)=>{let b=0,m=1e9;for(let i=0;i<N;i+=4){const d=(pts[i].x-x)**2+(pts[i].z-z)**2;if(d<m){m=d;b=i}}return b};
const lam=c=>pbr('gen',c);

//#BAGIAN 09
/* ===== FITMENT (visual + suspensi saja) ===== */
const PRESET={STANDAR:{hf:0,hr:0,cf:-2,cr:-3,off:0},'CEPER HARIAN':{hf:-4,hr:-4,cf:-2.5,cr:-4,off:1},'STATIC SLAMMED':{hf:-9,hr:-9,cf:-4,cr:-6,off:2}};
const fit={...PRESET.STANDAR};
try{const v=JSON.parse(localStorage.getItem('s13fit'));for(const k in fit)if(Number.isFinite(v&&v[k]))fit[k]=v[k]}catch(e){}
const fitStatic=()=>(fit.hf+fit.hr)/2<=-7,sparks=[];let lastVy=0;
const sparkG=new T.BoxGeometry(.04,.04,.14),sparkM=new T.MeshBasicMaterial({color:0xffb01f});
for(let i=0;i<24;i++){const m=new T.Mesh(sparkG,sparkM);m.visible=false;scene.add(m);sparks.push({m,v:V(),life:0})}
function fitUpdate(dt,sp){
 for(const w of wheels){if(!w.base)w.base=w.piv.position.clone();
  const sign=w.base.x>0?1:-1,c=-(w.front?fit.cf:fit.cr)*Math.PI/180;
  w.piv.children[0].rotation.z=sign*c;
  const R=w.R||w.r;w.piv.position.set(w.base.x+sign*fit.off/100,w.base.y-(w.r-R)+.11*Math.sin(c)-R*(1-Math.cos(c)),w.base.z)}
 const bump=Math.abs(C.vy-lastVy)>.35;lastVy=C.vy;
 if(fitStatic()&&!C.air&&sp>8&&(bump||Math.random()<dt*.5)){sus.yv+=.12;let n=0;
  for(const p of sparks){if(p.life>0)continue;p.life=.25+Math.random()*.2;p.m.visible=true;
   p.m.position.set((Math.random()-.5)*1.2,.06,(Math.random()-.5)*2.2).applyMatrix4(car.matrixWorld);
   p.v.set(C.vx*.3+Math.random()*4-2,1+Math.random()*2,C.vz*.3+Math.random()*4-2);if(++n>7)break}}
 for(const p of sparks){if(p.life<=0)continue;p.life-=dt;p.v.y-=14*dt;p.m.position.addScaledVector(p.v,dt);p.m.lookAt(p.m.position.x+p.v.x,p.m.position.y+p.v.y,p.m.position.z+p.v.z);if(p.life<=0)p.m.visible=false}}
function initFit(){
 const panel=$('fitp'),sl=[['hf','TINGGI DEPAN',-10,2,.5,' cm'],['hr','TINGGI BELAKANG',-10,2,.5,' cm'],['cf','CAMBER DEPAN',-8,0,.5,'°'],['cr','CAMBER BELAKANG',-8,0,.5,'°'],['off','OFFSET RODA',-4,5,.5,' cm']];
 const save=()=>{try{localStorage.setItem('s13fit',JSON.stringify(fit))}catch(e){}};
 const show=()=>sl.forEach(([k,,,,,u])=>{$('s_'+k).value=fit[k];$('t_'+k).textContent=fit[k]+u});
 panel.innerHTML=Object.keys(PRESET).map(n=>`<button data-p="${n}">${n}</button>`).join('')+sl.map(([k,n,a,b,st])=>`<label>${n} <b id="t_${k}"></b><input type="range" id="s_${k}" min="${a}" max="${b}" step="${st}"></label>`).join('')+'<button data-p="">TUTUP</button>';
 for(const[k]of sl)$('s_'+k).oninput=e=>{fit[k]=+e.target.value;show();save()};
 for(const[k]of sl)$('s_'+k).onchange=e=>e.target.blur();
 panel.onclick=e=>{const n=e.target.dataset.p;if(n===undefined)return;if(n){Object.assign(fit,PRESET[n]);show();save()}else panel.style.display='none'};
 $('FIT').onpointerdown=()=>{$('camp').style.display='none';panel.style.display=panel.style.display==='grid'?'none':'grid';show()}}
initFit();

/* ===== VELG ===== */
const RIM_BASE='https://cdn.jsdelivr.net/gh/kramasenjaya-art/Nissandevilz@main/';
const RIMS={meister:['MEISTER S1','work_meister_s1_3p_wheel.glb'],vskf:['VS-KF','work_vs-kf.glb'],crkai:['CR KAI','racing_wheel_-_work_emotion_cr-kai.glb']};
const rimCache={},rimFlip={},rimDia=new Set();let rimNow='',rimWant='',rimTimer=0;
const envTex=tex(256,128,g=>{const gr=g.createLinearGradient(0,0,0,128);
 for(const[p,c]of[[0,'#5f8fd0'],[.45,'#eef6ff'],[.52,'#8a9098'],[1,'#50545a']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,128);
 g.fillStyle='#fff';for(const x of[30,110,190])g.fillRect(x,20,14,40)});
envTex.mapping=T.EquirectangularReflectionMapping;
const wallT=tex(512,128,g=>{g.fillStyle='#151515';g.fillRect(0,0,512,128);g.fillStyle='#55555a';g.font='900 13px sans-serif';g.textBaseline='middle';for(const y of[23,105])for(const x of[10,266])g.fillText('ADVAN NEOVA  215/45 R17',x,y)});wallT.anisotropy=ANI;
const rubber=new T.MeshStandardMaterial({map:wallT,roughness:.93,metalness:0,side:T.DoubleSide}),groove=new T.MeshBasicMaterial({color:0x222222,side:T.DoubleSide});
/* pusatkan, putar as ke sumbu X, cari sisi muka */
const chrome=new T.MeshStandardMaterial({color:0xdddddd,metalness:1,roughness:.18,envMapIntensity:1.5,side:T.DoubleSide}),
 lipMat=new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.08,envMapIntensity:1.8}),discMat=pbr('gen',0x333333);
function prepRim(scene3){
 scene3.updateMatrixWorld(true);
 const junk=[];scene3.traverse(o=>{if(o.isMesh&&/brake|disc|disk|calip|rotor|brembo/i.test([o.name,o.parent&&o.parent.name,o.material&&o.material.name].join(' ')))junk.push(o)});
 let total=0;scene3.traverse(o=>{if(o.isMesh)total++});if(junk.length<total)junk.forEach(o=>o.removeFromParent());
 /* log semua mesh, sembunyikan cakram solid penuh */
 {scene3.updateMatrixWorld(true);const all=[];scene3.traverse(o=>{if(o.isMesh)all.push(o)});
  const bb=new T.Box3().setFromObject(scene3,true),mid=bb.getCenter(V()),dim=bb.getSize(V()),ax=dim.x<=dim.y&&dim.x<=dim.z?0:dim.y<=dim.z?1:2,u=(ax+1)%3,w=(ax+2)%3;
  const R=Math.max(dim.getComponent(u),dim.getComponent(w))/2,th=dim.getComponent(ax),p=V();
  for(const o of all){const a=o.geometry.attributes.position,ix=o.geometry.index,P=[];let rmax=0,lo=1e9,hi=-1e9;
   for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(mid);const q=[p.getComponent(u),p.getComponent(w)];P.push(q);rmax=Math.max(rmax,Math.hypot(q[0],q[1]));lo=Math.min(lo,p.getComponent(ax));hi=Math.max(hi,p.getComponent(ax))}
   const cnt=ix?ix.count:a.count,covered=r=>{let hit=0;for(let k=0;k<36;k++){const x=Math.cos(k*.1745+.03)*r,y=Math.sin(k*.1745+.03)*r;
     for(let i=0;i<cnt;i+=3){const[A,B,C2]=[0,1,2].map(j=>P[ix?ix.getX(i+j):i+j]);const e=(m,n)=>(n[0]-m[0])*(y-m[1])-(n[1]-m[1])*(x-m[0]),d1=e(A,B),d2=e(B,C2),d3=e(C2,A);
      if((d1>0&&d2>0&&d3>0)||(d1<0&&d2<0&&d3<0)){hit++;break}}}return hit/36};
   const solid=all.length>1&&rmax>R*.3&&rmax<R*.86&&hi-lo<th*.35&&covered(rmax*.55)>.95&&covered(rmax*.85)>.95;
   rimLog('mesh "'+(o.name||'-')+'" r='+(rmax/R).toFixed(2)+' tebal='+((hi-lo)/th).toFixed(2)+(solid?' => DISEMBUNYIKAN (cakram solid)':''));
   if(solid)o.removeFromParent()}}
 const b=new T.Box3().setFromObject(scene3,true),c=b.getCenter(V()),d=b.getSize(V());
 scene3.position.sub(c);const turn=new T.Group();turn.add(scene3);
 if(d.y<=d.x&&d.y<=d.z)turn.rotation.z=-Math.PI/2;else if(d.z<=d.x&&d.z<=d.y)turn.rotation.y=Math.PI/2;
 turn.updateMatrixWorld(true);
 const size=new T.Box3().setFromObject(turn,true).getSize(V()),R=Math.max(size.y,size.z)/2,v=V();let sum=0,n=0,spoke=-1e9;
 scene3.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.frustumCulled=false;
  const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const q=Math.hypot(v.y,v.z);if(q<R*.4){sum+=v.x;n++}if(q>R*.3&&q<R*.6)spoke=Math.max(spoke,Math.abs(v.x))}
  o.material=chrome});
 const face=new T.Group();face.add(turn);if(n&&sum<0)face.rotation.y=Math.PI;
 let left=0;scene3.traverse(o=>{if(o.isMesh)left++});return{obj:face,size,merged:left===1}}
function mountRim(w){
 const spin=w.piv.children[0].children[0],old=spin.children[0];
 if(!w.width){car.updateMatrixWorld(true);const inv=spin.matrixWorld.clone().invert(),bx=new T.Box3();
  old.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bx.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)))});
  w.width=clamp(bx.max.x-bx.min.x||.22,.18,.28)}
 const{obj,size,merged}=rimCache[rimNow],R=w.r*.95,rr=R*.8,W=w.width,tw=W*.86,g=new T.Group(),holder=new T.Group();
 holder.add(obj.clone(true));const dia=Math.max(size.y,size.z),k=rr*2/dia;holder.scale.setScalar(k); /* uniform dari diameter, lip = 0.80x ban */
 holder.position.x=W/2-size.x*k/2; /* muka velg tetap rata sisi luar ban */
 w.R=R;if(!rimDia.has(rimNow)){rimDia.add(rimNow);rimLog('DIAMETER '+rimNow+': ban luar '+(R*2).toFixed(3)+' m, lip velg '+(dia*k).toFixed(3)+' m, rasio '+(dia*k/(R*2)).toFixed(2))}
 holder.rotation.y=(rimNow==='meister')!==!!rimFlip[rimNow]?Math.PI:0;g.add(holder);
 const disc=new T.Mesh(new T.CylinderGeometry(rr*.62,rr*.62,.012,28),discMat);disc.rotation.z=Math.PI/2;disc.position.x=-W*.15;g.add(disc);
 const lip=new T.Mesh(new T.TorusGeometry(rr-.008,.008,8,40),lipMat);lip.rotation.y=Math.PI/2;lip.position.x=W/2-.004;g.add(lip);
 const h=W/2,sw=R-rr,pts2=[[rr,-h],[rr+sw*.18,-h*.98],[R-sw*.35,-tw*.5],[R-sw*.1,-tw*.46],[R,-tw*.38],[R,tw*.38],[R-sw*.1,tw*.46],[R-sw*.35,tw*.5],[rr+sw*.18,h*.98],[rr,h]].map(p=>new T.Vector2(p[0],p[1]));
 const tire=new T.Mesh(new T.LatheGeometry(pts2,36),rubber);tire.rotation.z=-Math.PI/2;tire.castShadow=true;g.add(tire);
 for(const u of[-.16,0,.16]){const ring=new T.Mesh(new T.CylinderGeometry(R+.002,R+.002,.008,36,1,true),groove);ring.rotation.z=Math.PI/2;ring.position.x=u*tw;g.add(ring)}
 if(w.base.x<0)g.rotation.y=Math.PI; /* sisi seberang dicerminkan */
 w.clip=null;if(merged){w.clip=new T.Plane();w.clipX=W/2-.012;const m=chrome.clone();m.clippingPlanes=[w.clip];holder.traverse(o=>{if(o.isMesh)o.material=m})}
 if(w.rimObj)spin.remove(w.rimObj);spin.add(g);old.visible=false;w.rimObj=g}
function rimUpdate(){if(!rimNow)return;const f=!!rimFlip[rimNow];for(const w of wheels){if(w.rimName!==rimNow||w.rimF!==f){mountRim(w);w.rimName=rimNow;w.rimF=f}
  if(w.clip){w.rimObj.updateWorldMatrix(true,false);w.clip.set(CLIPN,w.clipX).applyMatrix4(w.rimObj.matrixWorld)}}}
function rimMsg(t){const m=$('rimmsg');m.textContent=t;clearTimeout(rimTimer);if(t)rimTimer=setTimeout(()=>m.textContent='',4000)}
const rimMark=()=>document.querySelectorAll('[data-r]').forEach(b=>b.style.outline=b.dataset.r===rimNow?'2px solid #ffd21a':'none');
function useRim(k){setTimeout(warm,100);rimNow=k;rimMark();rimMsg('');try{localStorage.setItem('s13rim',k)}catch(e){}}
const rimLogEl=document.createElement('div');rimLogEl.style.color='#7fd4ff';
function rimLog(t){console.log(t);rimLogEl.textContent+='\n'+t;$('dbg').appendChild(rimLogEl)}
$('LOG').addEventListener('pointerdown',()=>$('dbg').appendChild(rimLogEl));
const rimBusy={};
async function loadRim(k){
 const file=RIMS[k][1],urls=[RIM_BASE+file];
 if(k!=='meister')urls.push('https://raw.githubusercontent.com/kramasenjaya-art/Nissandevilz/main/'+file,RIM_BASE.replace('@main','@master')+file);
 for(const url of urls){rimLog('VELG '+k+' URL: '+url);
  try{const res=await fetch(url);rimLog('HTTP '+res.status);if(!res.ok)continue;
   const data=await res.arrayBuffer();rimLog('ukuran '+data.byteLength+' byte, 4 karakter awal: "'+String.fromCharCode(...new Uint8Array(data,0,Math.min(4,data.byteLength)))+'"');
   const gl=await new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).parseAsync(data,url.slice(0,url.lastIndexOf('/')+1));
   rimCache[k]=prepRim(gl.scene);rimLog('OK');return true}
  catch(e){console.error(e);rimLog('error: '+(e&&e.message||e))}}
 return false}
async function pickRim(k){rimWant=k;if(rimCache[k])return useRim(k);if(rimBusy[k])return;rimBusy[k]=true;rimMsg('memuat velg...');
 const ok=await loadRim(k);rimBusy[k]=false;
 if(rimWant!==k)return;if(ok)useRim(k);else{rimMsg('velg gagal load, buka LOG');$('dbg').style.display='block'}}
$('fitp').insertAdjacentHTML('afterbegin',Object.entries(RIMS).map(([k,r])=>`<button data-r="${k}">${r[0]}</button>`).join(''));
$('fitp').addEventListener('click',e=>{const k=e.target.dataset.r;if(!k)return;
 if(k===rimNow){rimFlip[k]=!rimFlip[k];try{localStorage.setItem('s13flipvelg2',JSON.stringify(rimFlip))}catch(x){}}else pickRim(k)});
{let k='meister';try{const v=localStorage.getItem('s13rim');if(RIMS[v])k=v;Object.assign(rimFlip,JSON.parse(localStorage.getItem('s13flipvelg2')))}catch(e){}pickRim(k)}

