//#BAGIAN 03
let todSel=null;try{const v=localStorage.getItem('s13tod');if(v!==null)todSel=+v}catch(e){}
const markW=()=>document.querySelectorAll('[data-w]').forEach(b=>b.style.borderColor=+b.dataset.w===todSel?'#ffd21a':'#fff');
const saveW=v=>{todSel=v;try{localStorage.setItem('s13tod',v)}catch(e){}markW()};
const TG=await new Promise(res=>{markW();document.querySelectorAll('#start [data-w]').forEach(b=>b.onclick=()=>saveW(+b.dataset.w));let last='0';try{last=localStorage.getItem('s13map')||'0'}catch(e){}
 for(const b of document.querySelectorAll('[data-map]')){if(b.dataset.map===last)b.style.borderColor='#ffd21a';
  b.onclick=()=>{try{localStorage.setItem('s13map',b.dataset.map)}catch(e){}res(b.dataset.map==='1')}}});
//#BAGIAN 06
/* ===== INPUT ===== */
const inp={L:0,R:0,GAS:0,BRK:0,HB:0,DRF:0};let camMode=0;
for(const k in inp){const el=$(k),ids=new Set(),up=e=>{ids.delete(e.pointerId);if(!ids.size){inp[k]=0;el.classList.remove('on')}};
 el.addEventListener('pointerdown',e=>{e.preventDefault();ids.add(e.pointerId);inp[k]=1;el.classList.add('on')});
 ['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(n=>el.addEventListener(n,up))}
const keys={ArrowLeft:'L',a:'L',ArrowRight:'R',d:'R',ArrowUp:'GAS',w:'GAS',ArrowDown:'BRK',s:'BRK',' ':'HB',Shift:'DRF'};
addEventListener('keydown',e=>{if(keys[e.key])inp[keys[e.key]]=1;if(e.key==='r')reset();if(e.key==='c')cycleCam()});
addEventListener('keyup',e=>{if(keys[e.key])inp[keys[e.key]]=0});
addEventListener('contextmenu',e=>e.preventDefault());
$('RST').onpointerdown=()=>reset();$('CAM').onpointerdown=()=>toggleCam();
$('title').style.pointerEvents='auto';$('title').onclick=()=>{const f=document.documentElement.requestFullscreen;if(f)f.call(document.documentElement).catch(()=>{})};

/* ===== AUDIO (sintesis) ===== */
let AC=null,snd=null,muted=false,started=false;
function initAudio(){
 if(AC){AC.resume();return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;AC=new A();
 const comp=AC.createDynamicsCompressor(),master=AC.createGain();master.gain.value=muted?0:.8;master.connect(comp);comp.connect(AC.destination);
 const gain=(v,to=master)=>{const g=AC.createGain();g.gain.value=v;g.connect(to);return g};
 const filt=(type,f,to,q=1)=>{const n=AC.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n};
 const osc=(type,to,det=0)=>{const o=AC.createOscillator();o.type=type;o.detune.value=det;o.connect(to);o.start();return o};
 const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const noise=to=>{const n=AC.createBufferSource();n.buffer=buf;n.loop=true;n.connect(to);n.start();return n};
 const eng=gain(.1),lp=filt('lowpass',600,eng,2),tyre=gain(0);
 noise(filt('bandpass',1100,tyre,2));
 snd={master,eng,lp,tyre,saw:osc('sawtooth',gain(.5,lp)),sq:osc('square',gain(.25,lp),12),sub:osc('triangle',gain(.8,lp)),
  shot(type,f,vol,dur){const g=gain(0),n=AC.createBufferSource(),t=AC.currentTime;n.buffer=buf;n.connect(filt(type,f,g));
   g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);n.start(t,Math.random());n.stop(t+dur)}}
 loadCruise()}
const TOP=[0,45,75,110,145,190];
let rpm=900,gear=1,cut=0,prevGas=0;
let acT=0;const setAP=(p,v)=>p.setTargetAtTime(v,acT,.03);
function engine(dt,sp,slip){
 const kmh=sp*3.6,gas=inp.GAS,wr=900+kmh/TOP[gear]*6300;cut=Math.max(0,cut-dt);
 if(!C.drift&&cut===0){if(wr>6900&&gear<5){gear++;cut=.18}else if(gear>1&&900+kmh/TOP[gear-1]*6300<5600){gear--;cut=.1}}
 let goal=gas?Math.max(wr,3200+Math.min(kmh,40)*30):Math.max(900,wr*.9);
 if(gas&&C.drift)goal=Math.max(goal,6700+slip*1200);
 if(cut>0)goal=Math.min(goal,4800);
 rpm+=(goal-rpm)*Math.min(1,dt*(goal>rpm?5:3.5));
 if(rpm>7500)rpm=7200;
 
 prevGas=gas;
 if(!snd)return;
 acT=AC.currentTime;const set=setAP,f=rpm/60*2,n=rpm/7500;
 if(cruise){const k=rpm/7500;
  set(cruise.src.playbackRate,lerpTable(RATE,rpm));set(cruise.lp.frequency,lerpTable(CUTOFF,rpm));
  set(cruise.g.gain,(gas?1:.55)*(cut>0?.7:1)*(walk.on?.45:1));set(cruise.sub.frequency,f);set(cruise.sg.gain,.09*(1-k)+.015)}
 set(snd.saw.frequency,f);set(snd.sq.frequency,f);set(snd.sub.frequency,f/2);
 set(snd.lp.frequency,300+n*n*(gas?4200:1400));set(snd.eng.gain,cruise?0:(gas?.13:.07)+n*.05-(cut>0?.06:0));
 
 set(snd.tyre.gain,slip>.05&&!C.air?slip*clamp(sp/20,0,1)*.09:0)}

/* mesin: 1 sampel cruising, sintesis lama sebagai cadangan */
const ENG_URL='https://cdn.jsdelivr.net/gh/kramasenjaya-art/Nissandevilz@main/engine_cruise_loop.ogg';
let cruise=null,audioErr='';
const RATE=[[900,.55],[2500,.8],[4000,1],[6000,1.25],[7500,1.45]],CUTOFF=[[900,600],[4000,3000],[7500,7000]];
function lerpTable(t,x){if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const a=t[i-1][0],p=t[i-1][1],b=t[i][0],q=t[i][1];return p+(q-p)*(x-a)/(b-a)}return t[t.length-1][1]}
async function loadCruise(){
 try{const res=await fetch(ENG_URL);if(!res.ok)throw new Error('HTTP '+res.status);
  const buffer=await AC.decodeAudioData(await res.arrayBuffer());
  const src=AC.createBufferSource(),lp=AC.createBiquadFilter(),g=AC.createGain(),sub=AC.createOscillator(),sg=AC.createGain();
  src.buffer=buffer;src.loop=true;src.playbackRate.value=.55;lp.type='lowpass';lp.frequency.value=600;g.gain.value=0;sg.gain.value=0;
  src.connect(lp);lp.connect(g);g.connect(snd.master);sub.connect(sg);sg.connect(snd.master);src.start();sub.start();
  cruise={src,lp,g,sub,sg};
 }catch(e){audioErr='Audio mesin gagal ('+(e.message||e.name)+'), pakai sintesis';console.error(e);$('dbg').style.display='block'}}

//#BAGIAN 12
/* ===== LOOP ===== */
const clock=new T.Clock(),tmp=V(0,0,0);
const HV={},bar=$('rpm').firstChild,tl=$('tele'),dbgEl=$('dbg'),fpsEl=document.createElement('div');
fpsEl.style.cssText='position:fixed;left:4px;bottom:2px;z-index:9;font:700 10px monospace;color:#7f7;text-shadow:0 1px 2px #000;pointer-events:none';document.body.appendChild(fpsEl);
let fpsOn=true,fpsN=0,fpsT=performance.now();try{fpsOn=localStorage.getItem('s13fps')!=='0'}catch(e){}
let slowN=0,halfShadow=false,frameNo=0;
function fpsTick(){fpsN++;const n=performance.now();if(n-fpsT<500)return;if(started){const f=fpsN*1000/(n-fpsT);rScale=clamp(rScale+(f<50?-.08:f>57?.04:0),.5,1)}if(fpsOn)fpsEl.textContent=Math.round(fpsN*1000/(n-fpsT))+' FPS';fpsN=0;fpsT=n}
function hud(sp){const sc=Math.floor(score),k=Math.round(sp*3.6),r=Math.round(rpm/75),red=rpm>6800,dbg=dbgEl.style.display==='block';
 if(HV.sc!==sc){HV.sc=sc;$('score').textContent=sc.toLocaleString('id-ID')}if(HV.m!==mult){HV.m=mult;$('mult').textContent='x'+mult}
 if(HV.k!==k){HV.k=k;$('kmh').textContent=k}if(HV.r!==r){HV.r=r;bar.style.width=r+'%'}if(HV.red!==red){HV.red=red;bar.style.background=red?'#ff4136':'#3be07a'}
 if(HV.d!==dbg){HV.d=dbg;tl.style.display=dbg?'block':'none'}
 if(dbg)tl.textContent='slip blk '+slipDeg.toFixed(0)+'° | drift '+driftDeg.toFixed(0)+'° | '+k+' km/h | drift '+(C.drift?'ON':'off')+(audioErr?' | '+audioErr:'')}
/* ===== UPSCALER ala FSR: 3D dirender kecil, diperbesar + dipertajam ===== */
let rScale=.75,upRT=null;
const upM=pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb;vec3 a=texture2D(t,v+vec2(px.x,0.)).rgb,b=texture2D(t,v-vec2(px.x,0.)).rgb,d=texture2D(t,v+vec2(0.,px.y)).rgb,e=texture2D(t,v-vec2(0.,px.y)).rgb;vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));gl_FragColor=vec4(clamp(c+(c*4.-a-b-d-e)*.22,lo,hi),1.);}',{t:{value:null},px:{value:new T.Vector2()}});
function renderScaled(){
 const w=Math.round(innerWidth*rScale),h=Math.round(innerHeight*rScale);
 if(!upRT){upRT=new T.WebGLRenderTarget(w,h)}else if(upRT.width!==w||upRT.height!==h)upRT.setSize(w,h);
 renderer.setRenderTarget(upRT);renderer.render(scene,camera);
 upM.uniforms.t.value=upRT.texture;upM.uniforms.px.value.set(1/w,1/h);draw(upM,null)}
//#BAGIAN 14
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);if(dt<=0)return;
 const drive=started&&!walk.on&&!cine,H=1/120;fpsTick();
 if(drive){accT+=dt;while(accT>=H){prevP.set(C.x,C.y,C.z);prevH=C.h;step(H);accT-=H}}else accT=0;
 /* interpolasi biar mulus di layar 60/90 Hz */
 realP.set(C.x,C.y,C.z);const realH=C.h;
 if(drive&&prevP.distanceToSquared(realP)<9){const a=accT/H;C.x=prevP.x+(realP.x-prevP.x)*a;C.y=prevP.y+(realP.y-prevP.y)*a;C.z=prevP.z+(realP.z-prevP.z)*a;C.h=prevH+wrapA(realH-prevH)*a}
 const o=drive?OUT:IDLE,vf=o.vf,sp=o.sp,slip=o.slip,fx=Math.sin(C.h),fz=Math.cos(C.h);
 engine(dt,sp,slip);
 car.position.set(C.x,C.y+.02,C.z);car.rotation.y=C.h;
 if(!C.air){const pitch=Math.atan2(gh(C.x-fx*1.35,C.z-fz*1.35)-gh(C.x+fx*1.35,C.z+fz*1.35),2.7),
  roll=Math.atan2(gh(C.x+fz*.9,C.z-fx*.9)-gh(C.x-fz*.9,C.z+fx*.9),1.8),k=Math.min(1,dt*12);
  car.rotation.x+=(pitch-car.rotation.x)*k;car.rotation.z+=(roll-car.rotation.z)*k}
 else car.rotation.x+=dt*.12;
 suspension(dt,sp,vf);
 for(let j=0;j<wheels.length;j++){const w=wheels[j];if(w.front){w.st+=((C.delta||0)-w.st)*Math.min(1,dt*(C.drift?30:12));w.piv.rotation.y=-w.st}w.a+=vf/(w.R||w.r)*dt;w.spin.rotation.x=w.a}
 car.updateMatrixWorld();
 dmgUpdate(dt);fitUpdate(dt,sp);rimUpdate();
 if(walk.on||cine)$('fitp').style.display='none';
 showWalkButtons();
 for(let k=0;k<2;k++){if(slip>.15){tmp.set((k?1:-1)*rearW.x,.03,rearW.z).applyMatrix4(car.matrixWorld);skid(k,tmp);if(Math.random()<dt*45*slip)puffAt(tmp)}else last[k]=null}
 for(let j=0;j<smoke.length;j++){const o=smoke[j];if(o.life<=0)continue;o.life-=dt*.8;o.s.position.y+=dt*1.1;o.s.scale.setScalar(.6+(1-o.life)*3.5);o.s.material.opacity=Math.max(0,o.life)*.45;if(o.life<=0)o.s.visible=false}
  freeCam(dt,vf,sp,fx,fz);
 if(walk.on)walkUpdate(dt);if(cine)cineUpdate(dt);
 todStep(dt);stars.position.copy(camera.position);
 sun.position.set(C.x,C.y,C.z).add(cur.off);sun.target.position.set(C.x,C.y,C.z);
 hud(sp);
 if(dc.on&&!walk.on)setDigi(false);
 blob.position.set(C.x,C.y+.05,C.z);blob.rotation.y=C.h;
 cullFar();if(dc.on)dcRender();else renderScaled();
 C.x=realP.x;C.y=realP.y;C.z=realP.z;C.h=realH}

/* ===== LAYAR ===== */
function onResize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)}
addEventListener('resize',onResize);document.addEventListener('fullscreenchange',onResize);
renderer.domElement.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
async function goFull(){initAudio();
 try{await document.documentElement.requestFullscreen()}catch(e){}
 try{await screen.orientation.lock('landscape')}catch(e){}}
$('FS').onclick=goFull;
$('MUTE').onclick=()=>{muted=!muted;$('MUTE').textContent=muted?'🔇':'🔊';if(snd)snd.master.gain.value=muted?0:.8};
document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});
if(TG)toTop();
for(const x of[-.55,.55]){const l=new T.SpotLight(0xfff0d0,0,150,.48,.6,1);l.position.set(x,.75,1.9);l.target.position.set(x*3,-.5,24);car.add(l,l.target);heads.push(l)}
$('camp').insertAdjacentHTML('afterbegin',['SIANG','SORE','MALAM'].map((n,i)=>`<button data-w="${i}">${n}</button>`).join('')+`<label>KECERAHAN <input type="range" id="c_br" min=".6" max="1.8" step=".05" value="${bright}"></label>`);
$('camp').addEventListener('click',e=>{if(e.target.dataset.w!==undefined)setTod(+e.target.dataset.w)});
$('c_br').oninput=e=>{bright=+e.target.value;try{localStorage.setItem('s13bright',bright)}catch(x){}applyTod()};$('c_br').onchange=e=>e.target.blur();
markW();applyTod();
$('camp').insertAdjacentHTML('beforeend','<button id="fpsb">FPS</button>');fpsEl.hidden=!fpsOn;
$('fpsb').onclick=()=>{fpsOn=!fpsOn;fpsEl.hidden=!fpsOn;try{localStorage.setItem('s13fps',fpsOn?'1':'0')}catch(e){}};
lighten();
warm();
$('start').remove();started=true;goFull();
animate();
