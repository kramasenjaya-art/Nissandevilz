//#BAGIAN 11
/* ===== JALAN KAKI ===== */
const walk={on:false,x:0,z:0,i:0,yaw:0,pitch:0,jx:0,jy:0,run:false,amp:0,phase:0};
const halfCar=()=>boxCar?[boxCar.max.x,boxCar.max.z]:[.85,2.25];
/* posisi orang dalam koordinat mobil: x = kiri, z = depan */
function carLocal(){const dx=walk.x-C.x,dz=walk.z-C.z,c=Math.cos(C.h),s=Math.sin(C.h);return[dx*c-dz*s,dx*s+dz*c]}
function collide(ox=walk.x,oz=walk.z){
 let[lx,lz]=carLocal();const[w,l]=halfCar(),R=.35;
 const nx=clamp(lx,-w,w),nz=clamp(lz,-l,l),d=Math.hypot(lx-nx,lz-nz);
 if(d<R){
  if(d>1e-4){lx=nx+(lx-nx)/d*R;lz=nz+(lz-nz)/d*R}
  else if(w-Math.abs(lx)<l-Math.abs(lz))lx=(Math.sign(lx)||1)*(w+R);else lz=(Math.sign(lz)||1)*(l+R);
  const c=Math.cos(C.h),sn=Math.sin(C.h);walk.x=C.x+lx*c+lz*sn;walk.z=C.z-lx*sn+lz*c}
 for(const[qx,qz,qr]of obst){const dx=walk.x-qx,dz=walk.z-qz,d=Math.hypot(dx,dz),m=qr+R;if(d<m&&d>.001){walk.x=qx+dx/d*m;walk.z=qz+dz/d*m}}
 if(ox>PK.ex+8&&inPark(ox,oz)&&!inPark(walk.x,walk.z,.35)){walk.x=ox;walk.z=oz}
 if(inPark(walk.x,walk.z)&&walk.x>PK.ex+9){walk.i=PK.i;return 0}
 /* tembok dan tumpukan ban di tepi lintasan */
 let best=walk.i,bd=1e9;for(let k=-12;k<=12;k++){const i=NX(walk.i,k),q=(pts[i].x-walk.x)**2+(pts[i].z-walk.z)**2;if(q<bd){bd=q;best=i}}
 walk.i=best;const p=pts[best],r=rgt[best],u=(walk.x-p.x)*r.x+(walk.z-p.z)*r.z,lim=TG?(parkOf(best,u)?20.6:6.1):10.4-.6-R;
 if(Math.abs(u)>lim){const e=u-Math.sign(u)*lim;walk.x-=r.x*e;walk.z-=r.z*e}
 return u}
function park(){for(const k in inp)inp[k]=0;C.vx=C.vz=C.yaw=C.speed=C.steer=C.thr=C.ax=C.delta=0;C.rec=1;C.drift=false;prevGas=0;gear=1;last=[null,null]}
function exitCar(){
 park();const c=Math.cos(C.h),s=Math.sin(C.h),side=-(halfCar()[0]+.7); /* setir kanan */
 Object.assign(walk,{on:true,x:C.x+side*c,z:C.z-side*s,i:C.i,yaw:C.h+Math.PI/2,pitch:-.3,jx:0,jy:0,run:false,amp:0,phase:0});
 collide();document.body.classList.add('walk')}
function enterCar(){walk.on=false;park();cameraYaw=null;document.body.classList.remove('walk')}
function walkUpdate(dt){
 for(const k in inp)inp[k]=0;
 const mag=Math.min(1,Math.hypot(walk.jx,walk.jy)),spd=walk.run?4:1.6,s=Math.sin(walk.yaw),c=Math.cos(walk.yaw);
 const ox=walk.x,oz=walk.z;
 if(mag>.08){const f=-walk.jy,r=walk.jx,n=spd/Math.max(1,Math.hypot(f,r))*dt;walk.x+=(s*f-c*r)*n;walk.z+=(c*f+s*r)*n}
 const u=collide(ox,oz),moving=mag>.08;
 walk.amp+=((moving?1:0)-walk.amp)*Math.min(1,dt*10);
 if(moving){const before=Math.floor(walk.phase/Math.PI);walk.phase+=Math.PI*spd*mag/(walk.run?1.2:.75)*dt;
  if(Math.floor(walk.phase/Math.PI)!==before&&snd)snd.shot('lowpass',walk.run?700:480,walk.run?.16:.1,.09)}
 const y=(!TG&&inPark(walk.x,walk.z)?PK.H:Y(walk.i,u))+1.7+Math.abs(Math.sin(walk.phase))*(walk.run?.05:.03)*walk.amp,cp=Math.cos(walk.pitch);
 camera.position.set(walk.x,y,walk.z);
 camera.lookAt(walk.x+s*cp,y+Math.sin(walk.pitch),walk.z+c*cp);
 camera.fov=dc.on?2*Math.atan(Math.tan(34*Math.PI/180)/dc.zoom)*180/Math.PI:68;camera.updateProjectionMatrix()}
const shown={},disp=(id,on)=>{if(shown[id]!==on){shown[id]=on;$(id).style.display=on?'block':'none'}};
function showWalkButtons(){
 let near=false;if(walk.on){const dx=walk.x-C.x,dz=walk.z-C.z,c=Math.cos(C.h),s=Math.sin(C.h),w=boxCar?boxCar.max.x:.85,l=boxCar?boxCar.max.z:2.25;near=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w),Math.max(0,Math.abs(dx*s+dz*c)-l))<2.5}
 const v=Math.hypot(C.vx,C.vz),drv=started&&!walk.on&&!cine;
 disp('STOPC',cine);disp('CINE',drv&&v<1&&inPark(C.x,C.z));disp('EXIT',drv&&!C.air&&v*3.6<5);disp('ENTER',near)}
$('EXIT').onpointerdown=e=>{e.preventDefault();exitCar()};
$('ENTER').onpointerdown=e=>{e.preventDefault();enterCar()};
let cine=false,cineT=0;
function setCine(v){cine=v;cineT=0;park();if(!v)cameraYaw=null;document.body.classList.toggle('cine',v)}
$('CINE').onpointerdown=e=>{e.preventDefault();e.stopPropagation();setCine(true)};
addEventListener('pointerdown',e=>{if(cine){e.preventDefault();e.stopPropagation();setCine(false)}},true);
function cineUpdate(dt){cineT+=dt;const a=C.h+.8+cineT*.25;
 camera.position.set(C.x+Math.sin(a)*7,C.y+1.6+Math.sin(cineT*.4)*.9,C.z+Math.cos(a)*7);camera.lookAt(C.x,C.y+.6,C.z);camera.fov=45;camera.updateProjectionMatrix()}
/* joystick, lari, dan geser untuk melihat */
{const joy=$('joy'),knob=joy.firstChild,run=$('RUN'),cv=renderer.domElement;let jid=null,lid=null,px=0,py=0;
 const move=e=>{if(e.pointerId!==jid)return;const b=joy.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/45,y=(e.clientY-b.top-b.height/2)/45;
  const m=Math.max(1,Math.hypot(x,y));walk.jx=x/m;walk.jy=y/m;knob.style.transform=`translate(${walk.jx*36}px,${walk.jy*36}px)`};
 const end=e=>{if(e.pointerId!==jid)return;jid=null;walk.jx=walk.jy=0;knob.style.transform=''};
 joy.onpointerdown=e=>{e.preventDefault();jid=e.pointerId;joy.setPointerCapture(jid);move(e)};joy.onpointermove=move;joy.onpointerup=joy.onpointercancel=end;
 run.onpointerdown=e=>{e.preventDefault();run.setPointerCapture(e.pointerId);walk.run=true;run.classList.add('on')};
 run.onpointerup=run.onpointercancel=()=>{walk.run=false;run.classList.remove('on')};
 cv.addEventListener('pointerdown',e=>{if(walk.on&&e.clientX>innerWidth/2){lid=e.pointerId;px=e.clientX;py=e.clientY;cv.setPointerCapture(lid)}});
 cv.addEventListener('pointermove',e=>{if(e.pointerId!==lid||!walk.on)return;walk.yaw-=(e.clientX-px)*.005;walk.pitch=clamp(walk.pitch-(e.clientY-py)*.004,-1.1,1.1);px=e.clientX;py=e.clientY});
 for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,e=>{if(e.pointerId===lid)lid=null})}

/* ===== KAMERA DIGITAL ===== */
const dc={on:false,zoom:1,shoot:false};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function setDigi(v){dc.on=v;dc.zoom=1;if(v)stampDate();$('dczoom').textContent='x1.0';document.body.classList.toggle('digi',v)}
const tap=(id,fn)=>$(id).onpointerdown=e=>{e.preventDefault();e.stopPropagation();fn()};
const zoomBy=d=>{dc.zoom=clamp(dc.zoom+d,1,4);$('dczoom').textContent='x'+dc.zoom.toFixed(1)};
tap('KAM',()=>setDigi(!dc.on));tap('ZI',()=>zoomBy(.4));tap('ZO',()=>zoomBy(-.4));
tap('SNAP',()=>{dc.shoot=true;if(snd){snd.shot('highpass',3200,.7,.04);setTimeout(()=>snd.shot('bandpass',1700,.6,.07),90)}});
tap('GRID',()=>{const off=document.body.classList.toggle('nogrid');try{localStorage.setItem('s13grid',off?'0':'1')}catch(e){}});
try{if(localStorage.getItem('s13grid')==='0')document.body.classList.add('nogrid')}catch(e){}
const dateCv=mk(640,360),dateTex=new T.CanvasTexture(dateCv);
function stampDate(){const g=dateCv.getContext('2d'),d=new Date();g.clearRect(0,0,640,360);g.font='bold 24px monospace';g.textAlign='right';g.fillStyle='#ff9a2a';g.shadowColor='#ff5a00';
 const t="'"+String(d.getFullYear()).slice(2)+' '+(d.getMonth()+1)+' '+d.getDate();for(const b of[14,5]){g.shadowBlur=b;g.fillText(t,612,332)}dateTex.needsUpdate=true}
const quadScene=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;quadScene.add(quad);
const pass=(frag,uniforms)=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+frag});
const brightM=pass('uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=dot(c,vec3(.21,.72,.07));gl_FragColor=vec4(c*clamp((l-.55)/.3,0.,1.),1.);}',{t:{value:null}});
const blurM=pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
const ccdM=pass(`uniform sampler2D t,b1,b2,td;uniform vec2 px;uniform float time;
void main(){vec2 ca=(v-.5)*.0025,o=px*.6;
 vec3 c=vec3(texture2D(t,v+ca).r,texture2D(t,v).g,texture2D(t,v-ca).b);
 vec3 soft=(texture2D(t,v+vec2(o.x,0.)).rgb+texture2D(t,v-vec2(o.x,0.)).rgb+texture2D(t,v+vec2(0.,o.y)).rgb+texture2D(t,v-vec2(0.,o.y)).rgb)*.25;
 c=mix(c,soft,.3);
 float l=dot(c,vec3(.21,.72,.07));c=mix(vec3(l),c,1.45);c=(c-.5)*1.08+.5;c*=vec3(1.07,1.05,.9);
 vec3 bloom=clamp(texture2D(b1,v).rgb*.85+texture2D(b2,v).rgb*.75,0.,1.);
 c=1.-(1.-clamp(c,0.,1.))*(1.-bloom);
 vec2 g=floor(v*vec2(640.,360.));c+=(fract(sin(dot(g+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.045;
 c*=1.-smoothstep(.35,.75,length(v-.5))*.6;
 vec4 s=texture2D(td,v);c=mix(c,s.rgb,s.a);
 gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},td:{value:dateTex},px:{value:new T.Vector2()},time:{value:0}});
function targets(w,h){const q=[Math.max(1,w>>2),Math.max(1,h>>2)],mkT=()=>new T.WebGLRenderTarget(q[0],q[1],{depthBuffer:false});
 return{w,h,main:new T.WebGLRenderTarget(w,h,{samples:2}),a:mkT(),b:mkT(),c:mkT(),dispose(){for(const r of[this.main,this.a,this.b,this.c])r.dispose()}}}
function draw(mat,target){quad.material=mat;renderer.setRenderTarget(target);renderer.render(quadScene,quadCam)}
function blur(from,tmp,to,rx){/* rx = jarak sebagai pecahan lebar, sama di LCD dan foto */
 blurM.uniforms.t.value=from.texture;blurM.uniforms.d.value.set(rx,0);draw(blurM,tmp);
 blurM.uniforms.t.value=tmp.texture;blurM.uniforms.d.value.set(0,rx*16/9);draw(blurM,to)}
function digiFrame(rt){
 renderer.setRenderTarget(rt.main);renderer.render(scene,camera);
 brightM.uniforms.t.value=rt.main.texture;draw(brightM,rt.a);
 blur(rt.a,rt.b,rt.a,.0035);blur(rt.a,rt.b,rt.c,.0105);
 const u=ccdM.uniforms;u.t.value=rt.main.texture;u.b1.value=rt.a.texture;u.b2.value=rt.c.texture;u.px.value.set(1/rt.w,1/rt.h);u.time.value=performance.now()/1000}
let live=null;
function savePhoto(){
 const W=1280,H=720,rt=targets(W,H),out=new T.WebGLRenderTarget(W,H,{depthBuffer:false}),buf=new Uint8Array(W*H*4);
 digiFrame(rt);draw(ccdM,out);renderer.readRenderTargetPixels(out,0,0,W,H,buf);rt.dispose();out.dispose();
 const cv=mk(W,H),g=cv.getContext('2d'),im=g.createImageData(W,H),row=W*4;
 for(let y=0;y<H;y++)im.data.set(buf.subarray((H-1-y)*row,(H-y)*row),y*row);g.putImageData(im,0,0);
 cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='IMG_'+Date.now()+'.jpg';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},'image/jpeg',.92)}
function dcRender(){
 const el=$('vf'),r=el.getBoundingClientRect(),x=r.left+el.clientLeft,y=r.top+el.clientTop,w=el.clientWidth,h=el.clientHeight,k=renderer.getPixelRatio(),pw=Math.round(w*k),ph=Math.round(h*k),aspect=camera.aspect;
 if(!live||live.w!==pw||live.h!==ph){if(live)live.dispose();live=targets(pw,ph)}
 camera.aspect=16/9;camera.updateProjectionMatrix();
 if(dc.shoot){dc.shoot=false;savePhoto();const fl=$('flash');fl.style.transition='none';fl.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{fl.style.transition='opacity .3s';fl.style.opacity=0}))}
 digiFrame(live);
 renderer.setRenderTarget(null);renderer.setClearColor(0x000000,1);renderer.clear();
 renderer.setViewport(x,innerHeight-y-h,w,h);quad.material=ccdM;renderer.autoClear=false;renderer.render(quadScene,quadCam);renderer.autoClear=true;
 renderer.setViewport(0,0,innerWidth,innerHeight);camera.aspect=aspect;camera.updateProjectionMatrix()}

/* ===== KAMERA BEBAS ===== */
const MODES=['CHASE','JAUH','HOOD','BUMPER','RODA DEPAN','SAMPING TRACKING','ORBIT BEBAS','ATAS'];
const CPRE={SANTAI:{mode:0,dist:6.5,high:2.4,fov:60,lag:.75,shake:0},DRIFT:{mode:0,dist:5.5,high:2,fov:68,lag:.62,shake:.25},SINEMATIK:{mode:5,dist:6,high:1.4,fov:50,lag:.85,shake:.1}};
const cs={mode:0,dist:5.5,high:2,fov:62,lag:.62,shake:0};
try{const v=JSON.parse(localStorage.getItem('s13cam'));for(const k in cs)if(Number.isFinite(v&&v[k]))cs[k]=v[k]}catch(e){}
const orb={yaw:0,pitch:.3,zoom:1,idle:9,pts:new Map()};
const cam={pos:V(),look:V(),fromP:V(),fromL:V(),t:1,mode:cs.mode};
const camSave=()=>{try{localStorage.setItem('s13cam',JSON.stringify(cs))}catch(e){}};
function camShow(){for(const k of['dist','high','fov','lag','shake']){$('c_'+k).value=cs[k];$('v_'+k).textContent=cs[k]}
 document.querySelectorAll('[data-m]').forEach(b=>b.style.outline=+b.dataset.m===cs.mode?'2px solid #ffd21a':'none')}
function toggleCam(){const p=$('camp');p.style.display=p.style.display==='grid'?'none':'grid';$('fitp').style.display='none';camShow()}
function cycleCam(){cs.mode=(cs.mode+1)%MODES.length;camSave();camShow()}
{const p=$('camp');
 p.innerHTML=MODES.map((n,i)=>`<button data-m="${i}">${n}</button>`).join('')+Object.keys(CPRE).map(n=>`<button data-q="${n}">${n}</button>`).join('')+
  [['dist','JARAK',3,12,.5],['high','TINGGI',.6,5,.2],['fov','FOV',50,100,1],['lag','KELAMBATAN',0,1,.02],['shake','GUNCANGAN',0,1,.05]].map(([k,n,a,b,st])=>`<label>${n} <b id="v_${k}"></b><input type="range" id="c_${k}" min="${a}" max="${b}" step="${st}"></label>`).join('')+'<button data-x="1">TUTUP</button>';
 for(const k of['dist','high','fov','lag','shake']){const el=$('c_'+k);el.oninput=()=>{cs[k]=+el.value;camSave();camShow()};el.onchange=()=>el.blur()}
 p.onclick=e=>{const{m,q,x}=e.target.dataset;if(x)p.style.display='none';else if(m!==undefined){cs.mode=+m;camSave();camShow()}else if(q){Object.assign(cs,CPRE[q]);camSave();camShow()}};
 const cv=renderer.domElement,P=orb.pts,span=()=>{const[a,b]=[...P.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 cv.addEventListener('pointerdown',e=>{if(cs.mode!==6||walk.on||cine)return;P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const before=P.size>1?span():0;
  if(P.size===1){orb.yaw-=(e.clientX-o[0])*.008;orb.pitch=clamp(orb.pitch+(e.clientY-o[1])*.005,.05,1.35)}
  P.set(e.pointerId,[e.clientX,e.clientY]);if(before)orb.zoom=clamp(orb.zoom*before/Math.max(20,span()),.5,2.5);orb.idle=0});
 for(const ev of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>P.delete(e.pointerId))}
const camP=V(),camL=V();
const local=(v,x,y,z,fx,fz)=>v.set(x*fz+z*fx,y,-x*fx+z*fz);
function freeCam(dt,vf,sp,fx,fz){
 const dir=vf>0&&sp>3?Math.atan2(C.vx,C.vz):C.h,max=CONFIG.cameraMaxLag,snap=cameraYaw===null;
 if(snap){cameraYaw=dir;cam.t=1}
 cameraYaw+=wrapA(dir-cameraYaw)*(1-Math.exp(-(8-7.2*cs.lag)*dt));
 const lag=wrapA(dir-cameraYaw);if(Math.abs(lag)>max)cameraYaw=dir-Math.sign(lag)*max;
 const sx=Math.sin(cameraYaw),sz=Math.cos(cameraYaw),m=cs.mode;
 if(m<2){const d=cs.dist*(m?1.6:1);camP.set(-sx*d,cs.high*(m?1.5:1),-sz*d);camL.set(Math.sin(dir)*6,1,Math.cos(dir)*6)}
 else if(m===2){local(camP,0,1.25,.9,fx,fz);local(camL,0,1,12,fx,fz)}
 else if(m===3){local(camP,0,.55,2.4,fx,fz);local(camL,0,.55,12,fx,fz)}
 else if(m===4){local(camP,1.4,.5,2.5,fx,fz);local(camL,.8,.35,0,fx,fz)}
 else if(m===5){camP.set(-sz*cs.dist,cs.high*.6,sx*cs.dist);camL.set(0,.6,0)}
 else if(m===6){if(!orb.pts.size&&(orb.idle+=dt)>3){const e=1-Math.exp(-2.5*dt);orb.yaw=wrapA(orb.yaw)*(1-e);orb.pitch+=(.3-orb.pitch)*e;orb.zoom+=(1-orb.zoom)*e}
  const a=C.h+Math.PI+orb.yaw,d=cs.dist*orb.zoom,c=Math.cos(orb.pitch);camP.set(Math.sin(a)*c*d,.7+Math.sin(orb.pitch)*d,Math.cos(a)*c*d);camL.set(0,.7,0)}
 else{camP.set(-sx*1.5,cs.dist*3.5,-sz*1.5);camL.set(0,0,0)}
 if(m!==cam.mode){cam.mode=m;cam.fromP.copy(cam.pos);cam.fromL.copy(cam.look);cam.t=snap?1:0}
 cam.t=Math.min(1,cam.t+dt/.6);const e=cam.t*cam.t*(3-2*cam.t);
 cam.pos.copy(camP);cam.look.copy(camL);if(e<1){cam.pos.lerpVectors(cam.fromP,camP,e);cam.look.lerpVectors(cam.fromL,camL,e)}
 const sh=cs.shake*(.02+Math.min(sp,30)*.003);
 camera.position.set(C.x+cam.pos.x+(Math.random()-.5)*sh,C.y+cam.pos.y+(Math.random()-.5)*sh,C.z+cam.pos.z+(Math.random()-.5)*sh);
 camera.lookAt(C.x+cam.look.x,C.y+cam.look.y,C.z+cam.look.z);
 fov+=(cs.fov+8*clamp(sp/(CONFIG.topSpeed/3.6),0,1)-fov)*Math.min(1,dt*3);camera.fov=fov;camera.updateProjectionMatrix();
 if(walk.on||cine)$('camp').style.display='none'}

