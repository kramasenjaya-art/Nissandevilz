//#BAGIAN 01
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
THREE.ColorManagement.enabled=false; /* warna peta tetap sama seperti sebelumnya */
const RAD=Math.PI/180;
const CONFIG={
 /* fisika drift (bicycle model) */
 sumbuDepan:1.25,sumbuBelakang:1.25,inersiaYaw:2.1,gripBan:26,slipPuncak:.14,gripLuncur:.8,
 gasLepasBelakang:.28,gripKunci:.5,pulihHandbrake:.75,sudutLepasGas:.12,sudutGasPenuh:.74,bantuan:3.5,
 tenagaGas:12,gayaRem:22,topSpeed:100,
 /* setelan kamera */
 cameraDistance:5.5,cameraHeight:2,cameraFollowSpeed:2.4,cameraMaxLag:20*Math.PI/180,cameraLookAhead:6,
 /* suspensi */
 pivotBodi:.35,pegas:90,redaman:12};
//#BAGIAN 08
/* ===== FISIKA ===== */
const C={x:0,y:0,z:0,h:0,vx:0,vz:0,vy:0,yaw:0,i:0,steer:0,drift:false,air:false,dir:0};
let score=0,combo=0,idle=0,mult=1,prevHeld=false,cameraYaw=null,camDist=CONFIG.cameraDistance,fov=62;
const lookOff=V(),lookWant=V(),camOff=V(),camWant=V();
const sus={r:0,rv:0,p:0,pv:0,y:0,yv:0,v:0,air:false};
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function reset(){const i=C.i||startI;Object.assign(C,{x:pts[i].x,z:pts[i].z,y:pts[i].y,h:Math.atan2(tan[i].x,tan[i].z),vx:0,vz:0,vy:0,yaw:0,steer:0,drift:false,air:false,dir:0,speed:0,my:Math.atan2(tan[i].x,tan[i].z),da:0,grace:0,thr:0,ax:0,delta:0,rec:1,calm:0,i});combo=0;last=[null,null];cameraYaw=null;if(source)build()}
C.i=startI;reset();
function find(x,z){let b=C.i,bd=1e9;for(let k=-15;k<=15;k++){const i=NX(C.i,k),d=(pts[i].x-x)**2+(pts[i].z-z)**2;if(d<bd){bd=d;b=i}}return b}
function gh(x,z){if(!TG&&inPark(x,z))return PK.H;const i=find(x,z),p=pts[i],dx=x-p.x,dz=z-p.z,a=(dx*tan[i].x+dz*tan[i].z)/DS,u=dx*rgt[i].x+dz*rgt[i].z,j=NX(i,a<0?-1:1),f=Math.min(Math.abs(a),1);
 return Y(i,u)*(1-f)+Y(j,u)*f}
const race={on:false,t:0,done:false,best:0};try{race.best=+localStorage.getItem('s13best')||0}catch(e){}
const fmt=t=>(t/60|0)+':'+(t%60).toFixed(2).padStart(5,'0');
function hudTime(){$('tm').textContent=(race.done?'FINISH ':'')+fmt(race.t)+(race.best?' | BEST '+fmt(race.best):'')}
function toTop(){C.i=0;reset();const q=parks[0];C.x+=rgt[C.i].x*q.s*11;C.z+=rgt[C.i].z*q.s*11;C.i=startI;Object.assign(race,{on:false,t:0,done:false});mud.count=mudN=0;hudTime()}
function tougeStep(dt,ox,oz,i,u){
 const t=tan[i],a=(C.x-pts[i].x)*t.x+(C.z-pts[i].z)*t.z,pk=parkIn(i);
 /* ujung jalan dan ujung parkiran jadi pembatas */
 const ou=(ox-pts[i].x)*rgt[i].x+(oz-pts[i].z)*rgt[i].z;
 if((i===0&&a<-1)||(i===N-1&&a>1)||(!pk&&Math.abs(u)>8&&Math.abs(ou)>8)){C.x=ox;C.z=oz;C.vx*=-.25;C.vz*=-.25}
 const q=mtn[i];if(hair[i]&&u*q>3.7&&u*q<5.6){const r=rgt[i],lv=C.vx*r.x+C.vz*r.z;
  if(lv*q<0){const k=lv*Math.min(1,dt*9);C.vx-=r.x*k;C.vz-=r.z*k}
  if(Math.hypot(C.vx,C.vz)>4){sus.yv-=rnd(0,.06);if(snd&&Math.random()<dt*16)snd.shot('bandpass',rnd(1500,2600),.14,.1)}}
 const v=Math.hypot(C.vx,C.vz);
 if(parkAt(C.x,C.z)&&v>1.5&&(mudT+=v*dt)>.7){mudT=0;const fx=Math.sin(C.h),fz=Math.cos(C.h);
  for(let j=0;j<2;j++){const e=PM[j];dum.position.set(C.x-fx*1.3-fz*e,C.y+.025,C.z-fz*1.3+fx*e);dum.rotation.set(0,Math.atan2(C.vx,C.vz),0);dum.scale.set(.26,.012,.85);dum.updateMatrix();mud.setMatrixAt(mudN++%500,dum.matrix)}
  mud.count=Math.min(mudN,500);mud.instanceMatrix.needsUpdate=true}
 if(!race.done){if(!race.on&&v>1)race.on=true;if(race.on)race.t+=dt;
  if(i>=N-14){race.done=true;if(!race.best||race.t<race.best){race.best=race.t;try{localStorage.setItem('s13best',race.best)}catch(e){}}}
  hudTime()}}
function lose(){score=0;combo=0;mult=1;C.drift=false}
const toward=(a,b,m)=>a+clamp(b-a,-m,m);
let prevDrf=false,vSide=0,slipDeg=0,rearSlip=0,driftDeg=0;
/* kurva ban: naik sampai slip puncak, lalu turun pelan */
const tyreCurve=a=>{const p=CONFIG.slipPuncak,x=Math.abs(a),m=x<p?Math.sin(x/p*Math.PI/2):CONFIG.gripLuncur+(1-CONFIG.gripLuncur)*Math.exp(-(x-p)/.35);return Math.sign(a)*m};
function step(dt){
 let fx=Math.sin(C.h),fz=Math.cos(C.h),rx=-fz,rz=fx;
 let vf=C.vx*fx+C.vz*fz,vr=C.vx*rx+C.vz*rz;const sp=Math.hypot(vf,vr);
 const want=inp.R-inp.L,drf=!!inp.DRF,hb=!!inp.HB;
 /* input setir tetap cepat; lepas tombol saat drift = caster */
 C.steer+=(want-C.steer)*(1-Math.exp(-(want?(C.drift?20:8):(C.drift?9:14))*dt));
 const st=clamp(C.steer+(DMG.right-DMG.left)*.18,-1,1);
 C.thr=toward(C.thr||0,inp.GAS?1:0,dt*(inp.GAS?3:3.5));
 C.rec=hb||drf?0:Math.min(1,(C.rec===undefined?1:C.rec)+dt/CONFIG.pulihHandbrake);
 if(!C.air){
  const A=CONFIG.sumbuDepan,B=CONFIG.sumbuBelakang,G=CONFIG.gripBan,broken=DMG.front>=.6;
  let w=-C.yaw; /* positif = belok kanan */
  if(drf&&!prevDrf&&sp>7)w+=st*1;
  if(sp>7&&vf>0&&(((hb||drf)&&Math.abs(st)>.2)||Math.abs(Math.atan2(vr,vf))>.21))C.drift=true;
  const push=CONFIG.tenagaGas*(C.drift?1.3:1)*Math.max(0,1-vf/52)*(broken?.8:1);
  const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;
  for(let s=0;s<n;s++){
   const u=C.vx*fx+C.vz*fz,v=C.vx*rx+C.vz*rz,V2=Math.hypot(u,v),au=Math.max(Math.abs(u),4);
   const vfy=v+A*w,vry=v-B*w;
   /* weight transfer: rem = beban ke depan, gas = beban ke belakang */
   const wt=clamp(-(C.ax||0)*.012,-.13,.17),Nf=A===B?.5+wt:B/(A+B)+wt,Nr=1-Nf;
   /* sudut setir roda depan */
   const path=clamp(Math.atan2(vfy,au),-.85,.85),lock=clamp(.1+5/Math.max(au,8),.25,.55);
   const delta=C.drift&&u>3?clamp(path+st*.18,-.9,.9):st*lock;
   C.delta=delta;
   const af=Math.atan2(vfy,au)-delta*Math.sign(u||1),ar=Math.atan2(vry,au);
   rearSlip=ar;
   const Ff=-G*Nf*tyreCurve(af);
   let muR=1-(C.drift?CONFIG.gasLepasBelakang:.08)*C.thr;
   muR*=CONFIG.gripKunci+(1-CONFIG.gripKunci)*C.rec;
   let Fr=-G*Nr*muR*tyreCurve(ar),FrL=0;
   if(hb){ /* roda belakang terkunci: gesekan melawan arah gerak ban */
    const m=Math.hypot(u,vry)||1,F=G*Nr*CONFIG.gripKunci*Math.min(1,m/2);Fr=-F*vry/m;FrL=-F*u/m}
   let aL=-Ff*Math.sin(delta)*.35+FrL+(!hb&&cut===0?push*C.thr:0),aY=Ff*Math.cos(delta)+Fr;
   if(inp.BRK)aL-=u>.5?CONFIG.gayaRem:u>-9?6:0;
   C.ax=(C.ax||0)+(aL-(C.ax||0))*Math.min(1,h*7);
   let dw=(A*Ff*Math.cos(delta)-B*Fr)/CONFIG.inersiaYaw;
   /* bantuan arcade tipis: gas mengatur sudut drift */
   const th=-Math.atan2(v,Math.max(u,1)); /* positif = drift kanan */
   if(C.drift&&V2>7&&u>0&&!hb){
    if(Math.abs(th)>.2)C.dir=Math.sign(th);else if(!C.dir)C.dir=Math.sign(want)||Math.sign(w)||1;
    const d=C.dir,k=st*d;
    let tgt=CONFIG.sudutLepasGas+(CONFIG.sudutGasPenuh-CONFIG.sudutLepasGas)*C.thr+(k>0?.18*k:.36*k);
    if(!want&&C.thr<.15)tgt=0;
    const gdot=(aY*u-aL*v)/Math.max(V2*V2,49); /* laju belok arah gerak */
    dw=dw*.15+(gdot+(tgt*d-th)*2.6-w)*CONFIG.bantuan}
   if(Math.abs(th)>.9&&u>0)dw-=(th-Math.sign(th)*.9)*-14+w*3; /* anti-spin */
   C.vx+=(fx*aL+rx*aY)*h;C.vz+=(fz*aL+rz*aY)*h;
   w=clamp(w+dw*h,-3.2,3.2);
   /* pelan / mundur: kinematik biar stabil */
   const slow=clamp((6-Math.abs(u))/4,0,1);
   if(slow>0){const k=Math.min(1,h*12*slow),wk=u*Math.tan(delta)/(A+B),v2=C.vx*rx+C.vz*rz,dv=(wk*B-v2)*k;
    w+=(wk-w)*k;C.vx+=rx*dv;C.vz+=rz*dv}
   C.h-=w*h;fx=Math.sin(C.h);fz=Math.cos(C.h);rx=-fz;rz=fx}
  C.yaw=-w;
  vf=C.vx*fx+C.vz*fz;vr=C.vx*rx+C.vz*rz;
  const ab=Math.abs(Math.atan2(vr,Math.abs(vf)+.5));
  C.calm=ab<.1&&!hb&&!drf&&Math.abs(w)<.6?(C.calm||0)+dt:0;
  if(C.drift&&(Math.hypot(vf,vr)<6||vf<0||C.calm>.35))C.drift=false;
  if(!C.drift)C.dir=0;
  const i=C.i,sl=(pts[NX(i,1)].y-pts[NX(i,-1)].y)/(2*DS);
  const u=(C.x-pts[i].x)*rgt[i].x+(C.z-pts[i].z)*rgt[i].z;
  if(C.drift&&inp.GAS&&!inp.HB&&(Math.abs(u)<=7||inPark(C.x,C.z))){
   /* gas penuh saat drift: speed bertahan */
   const now=Math.hypot(vf,vr),goal=inp.BRK?Math.max(0,sp-60/3.6*dt):Math.min(CONFIG.topSpeed/3.6,Math.max(now,sp+.6*dt*(DMG.front>=.6?.5:1))),f=now>.1?goal/now:1;vf*=f;vr*=f;
  }else{
   vf-=(inPark(C.x,C.z)?0:9.8)*clamp(sl,-.2,.2)*(fx*tan[i].x+fz*tan[i].z)*dt*.7;
   vf-=vf*(Math.abs(u)>(TG?4.9:7)&&!inPark(C.x,C.z)?(TG?.25:.7):.07)*dt;
   if(!inp.GAS&&!inp.BRK&&Math.abs(vf)<.6)vf*=.9}
  vf=Math.min(vf,CONFIG.topSpeed/3.6)}
 prevDrf=inp.DRF;if(C.air)C.h+=C.yaw*dt;
 else{C.vx=fx*vf+rx*vr;C.vz=fz*vf+rz*vr}
 const ox=C.x,oz=C.z;C.x+=C.vx*dt;C.z+=C.vz*dt;
 const wasPk=ox>PK.ex+8&&inPark(ox,oz);
 if(wasPk){if(!inPark(C.x,C.z,1)&&inPark(ox,oz,1)){C.x=ox;C.z=oz;C.vx*=-.25;C.vz*=-.25}
  for(const[qx,qz,qr]of obst){const dx=C.x-qx,dz=C.z-qz,d=Math.hypot(dx,dz),m=qr+1.3;if(d<m&&d>.01){C.x=qx+dx/d*m;C.z=qz+dz/d*m;const vn=-(C.vx*dx+C.vz*dz)/d;if(vn>0){C.vx+=dx/d*vn*1.3;C.vz+=dz/d*vn*1.3;if(vn>2.5)crash(-dx/d,-dz/d,vn)}}}}
 C.i=inPark(C.x,C.z)&&C.x>PK.ex+9?PK.i:find(C.x,C.z);
 const i=C.i,r=rgt[i],u=(C.x-pts[i].x)*r.x+(C.z-pts[i].z)*r.z;
 if(TG)tougeStep(dt,ox,oz,i,u);
 const lim=TG?(parkOf(i,u)?20.3:LIMW):9;
 if(Math.abs(u)>lim&&!wasPk&&(TG||!inPark(C.x,C.z))){const s=Math.sign(u),ex=(Math.abs(u)-lim)*s;C.x-=r.x*ex;C.z-=r.z*ex;
  const vn=(C.vx*r.x+C.vz*r.z)*s;if(vn>0){C.vx-=r.x*s*vn*1.35;C.vz-=r.z*s*vn*1.35;
   if(vn>2.5){C.vx*=.7;C.vz*=.7;C.yaw*=.4;sus.yv-=.4;lose();crash(r.x*s,r.z*s,vn);if(navigator.vibrate)navigator.vibrate(80)}}}
 const g=gh(C.x,C.z);C.vy-=14*dt;const ny=C.y+C.vy*dt;
 if(ny<=g+.02){C.vy=clamp((g-C.y)/dt,-12,7);C.y=g;C.air=false}else{C.y=ny;C.air=ny-g>.12}
 const speed=Math.hypot(vf,vr),side=Math.abs(vr),sliding=!C.air&&vf>0&&side>3&&speed>7;
 vSide=vr;slipDeg=rearSlip*57.3;driftDeg=speed>1?Math.atan2(vr,vf)*57.3:0;
 if(sliding){combo+=dt;idle=0}else{idle+=dt;if(idle>1.2)combo=0}
 mult=combo>6?3:combo>3?2:1;
 if(sliding)score+=side*mult*dt*6;
 OUT.vf=vf;OUT.sp=speed;OUT.slip=sliding?clamp((side-2.5)/10,0,1):0;return OUT}

//#BAGIAN 10
/* suspensi: hanya bodi yang mengayun, ban tetap napak */
function spring(k,vk,goal,st,dt){sus[vk]+=((goal-sus[k])*CONFIG.pegas*(st?2.8:1)-sus[vk]*(st?CONFIG.redaman*2:CONFIG.redaman))*dt;sus[k]+=sus[vk]*dt}
function suspension(dt,sp,v){
 const acc=clamp((v-sus.v)/dt,-25,25);sus.v=v;
 if(sus.air&&!C.air){sus.yv-=.55;sus.pv+=.35}sus.air=C.air;
  const st=fitStatic();spring('r','rv',clamp(v*C.yaw*.0018+vSide*.004,-.096,.096)*(st?.25:1),st,dt);
 spring('p','pv',clamp(-acc*.003,-.055,.065)*(st?.4:1),st,dt);
 sus.yv+=(Math.random()-.5)*sp*.004;spring('y','yv',0,st,dt);
 body.rotation.set(sus.p+Math.atan((fit.hr-fit.hf)/100/2.6),0,sus.r);body.position.y=CONFIG.pivotBodi+(fit.hf+fit.hr)/200+clamp(sus.y,st?-.015:-.05,st?.012:.04)}

