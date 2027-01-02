//#BAGIAN 02
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.localClippingEnabled=true;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x8fbbe8);scene.fog=new T.Fog(0xb9c8da,90,420);
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,900);
scene.add(new T.HemisphereLight(0xcfe2ff,0x6a7450,.9*Math.PI));
const sun=new T.DirectionalLight(0xffe3b8,Math.PI);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:140});scene.add(sun,sun.target);
/* ===== PBR prosedural: 1 set tekstur per jenis, dipakai bersama ===== */
const ANI=Math.min(2,renderer.capabilities.getMaxAnisotropy()),texSets={},mats={};
const R2=(a,b)=>a+Math.random()*(b-a);
function speck(g,n,cols,w,h,N){for(let i=0;i<N;i++){g.fillStyle=cols[i%cols.length];g.fillRect(R2(0,n),R2(0,n),R2(1,w),R2(1,h))}}
function walkLine(g,n,col,lw,steps){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();let x=R2(0,n),y=R2(0,n),a=R2(0,6.3);g.moveTo(x,y);for(let i=0;i<steps;i++){a+=R2(-.7,.7);x+=Math.cos(a)*9;y+=Math.sin(a)*9;g.lineTo(x,y)}g.stroke()}
const SETS={ /* [ukuran, gambar, kuat normal, roughness(r,g,b), metalness] */
 asp:[512,(g,n)=>{g.fillStyle='#484b50';g.fillRect(0,0,n,n);speck(g,n,['#5c6066','#34373b','#6d7076','#404348','#2c2e32'],3,3,16000);for(let i=0;i<14;i++)walkLine(g,n,'#1e2023',1,R2(8,30))},2,r=>.62+(r%23)/90,0],
 grs:[512,(g,n)=>{g.fillStyle='#477a2c';g.fillRect(0,0,n,n);for(let i=0;i<60;i++){g.fillStyle=i%3?'#3b6524':'#6b5232';g.beginPath();g.ellipse(R2(0,n),R2(0,n),R2(8,34),R2(6,22),R2(0,3),0,6.3);g.fill()}
  g.lineWidth=1.6;const c=['#6fa83f','#2d561c','#89b84a','#55902f','#9a9a48','#3f7228'];for(let i=0;i<5200;i++){const x=R2(0,n),y=R2(0,n);g.strokeStyle=c[i%6];g.beginPath();g.moveTo(x,y);g.lineTo(x+R2(-5,5),y-R2(4,14));g.stroke()}},2.5,()=>1,0],
 rock:[512,(g,n)=>{g.fillStyle='#625d56';g.fillRect(0,0,n,n);for(let x=0;x<n;x+=R2(14,40)){g.fillStyle=['#77716a','#4a4640','#6b655b','#585349'][Math.random()*4|0];g.fillRect(x,0,R2(10,30),n);g.fillStyle='#2d2a26';g.fillRect(x,0,3,n)}speck(g,n,['#8a847a','#33302b','#4d5540'],7,12,3500);for(let i=0;i<20;i++)walkLine(g,n,'#26231f',2,R2(6,20))},6,()=>.93,0],
 conc:[256,(g,n)=>{g.fillStyle='#b4b4ac';g.fillRect(0,0,n,n);speck(g,n,['#c6c6be','#8f8f88','#a2a29a','#77776f'],3,3,5000);for(let i=0;i<5;i++)walkLine(g,n,'#6a6a63',1,10)},2,()=>.88,0],
 moss:[256,(g,n)=>{g.fillStyle='#4b4d49';g.fillRect(0,0,n,n);speck(g,n,['#5d5f5a','#363834','#6b6d66'],3,3,4000);for(let i=0;i<70;i++){const x=R2(0,n),y=R2(0,n);for(let k=0;k<30;k++){g.fillStyle=k%2?'#46662c':'#5b7a34';g.fillRect(x+R2(-9,9),y+R2(-14,14),2,2)}}},2,(r,gr,b)=>gr>r+8?1:.6,0],
 metal:[256,(g,n)=>{g.fillStyle='#cdd2d6';g.fillRect(0,0,n,n);speck(g,n,['#d9dde0','#bfc4c8'],14,1,1200);for(const x of[10,n-10])for(const y of[n*.3,n*.7]){for(let k=0;k<45;k++){g.fillStyle=k%2?'#8a4a24':'#a8672f';g.fillRect(x+R2(-9,9),y+R2(-7,16),R2(1,3),R2(1,4))}g.fillStyle='#6d7278';g.beginPath();g.arc(x,y,4,0,6.3);g.fill()}},1.5,(r,gr,b)=>r>b+30?.85:.24,.92],
 gen:[256,(g,n)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,n,n);speck(g,n,['#ffffff','#e4e4e4','#ececec'],4,4,2500)},.6,()=>.8,0]};
function texSet(type){if(texSets[type])return texSets[type];const[n,draw,ns,rf]=SETS[type],mk=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c},
  a=mk(),nm=mk(),ro=mk(),g=a.getContext('2d',{willReadFrequently:true});draw(g,n);
 const d=g.getImageData(0,0,n,n).data,N=nm.getContext('2d').createImageData(n,n),O=ro.getContext('2d').createImageData(n,n),H=(x,y)=>{const i=(((y+n)%n)*n+(x+n)%n)*4;return(d[i]+d[i+1]+d[i+2])/765};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,dx=(H(x-1,y)-H(x+1,y))*ns,dy=(H(x,y+1)-H(x,y-1))*ns,l=Math.hypot(dx,dy,1);
  N.data[i]=(dx/l*.5+.5)*255;N.data[i+1]=(dy/l*.5+.5)*255;N.data[i+2]=(1/l*.5+.5)*255;N.data[i+3]=255;
  O.data[i]=O.data[i+1]=O.data[i+2]=rf(d[i],d[i+1],d[i+2])*255;O.data[i+3]=255}
 nm.getContext('2d').putImageData(N,0,0);ro.getContext('2d').putImageData(O,0,0);
 const t=c=>{const x=new T.CanvasTexture(c);x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=ANI;return x};
 return texSets[type]={map:t(a),normalMap:t(nm),roughnessMap:t(ro)}}
const pbr=(type,color=0xffffff,side=T.FrontSide)=>mats[type+color+'_'+side]||(mats[type+color+'_'+side]=new T.MeshStandardMaterial({...texSet(type),color,side,roughness:1,metalness:SETS[type][4]}));
const M=c=>pbr('gen',c);
const CELL=90,chunks=[];
const boxG=new T.BoxGeometry(1,1,1);
function box(w,h,d,c,x,y,z,parent,shadow){const m=new T.Mesh(boxG,M(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=shadow!==false;m.receiveShadow=true;(parent||scene).add(m);return m}

//#BAGIAN 04
/* ===== TRACK: [x, tinggi, z] ===== */
// titik diambil dari peta asli: [pikselX, pikselY, tinggi]
const M2=(px,py)=>[(px-640)*.5,(py-445)*.5];
const P=[[-30,-52,8],[-10,-46,7.6],[12,-52,7],[30,-47,6],[43,-33,5],[48,-17,5],[44,2,4.6],[45,18,4],[52,32,3.5],[69,39,3],[85,47,2.4],[94,59,2],[89,71,2],[75,73,2],[56,65,2.5],[34,70,3],[10,62,3.2],[-16,70,3.6],[-42,69,4],[-64,61,4.6],[-73,47,5],[-70,34,5.2],[-70,14,5.2],[-78,0,6],[-68,-18,6.6],[-82,-36,7.3],[-72,-52,8],[-52,-56,8.2]].map(([x,z,h])=>[x,h,z]);
const curve=new T.CatmullRomCurve3(P.map(p=>V(p[0],p[1],p[2])),true,'centripetal');
function tougePts(){const seg=[[120,0],[80,60],[100,-110],[80,50],[90,0],[70,70],[70,-70],[60,-60],[60,60],[150,40],[110,-90],[100,50],[80,0],[90,-70],[90,80],[60,-10],[60,-30],[80,60],[100,-50],[60,0],[50,110]],hp=[];
 for(let k=0;k<5;k++){hp.push(seg.length);seg.push([44,k%2?180:-180]);if(k<4)seg.push([72,0])}seg.push([40,0],[45,90],[80,0]);
 const pts=[],hair=[],D=2.5;let x=0,z=0,h=0,y=190;
 seg.forEach(([L,A],j)=>{const n=Math.round(L/D);for(let i=0;i<n;i++){pts.push(V(x,y,z));hair.push(hp.includes(j));h+=A*RAD/n;x+=Math.sin(h)*D;z+=Math.cos(h)*D;y-=D*.07}});
 return{pts,hair,DS:D,N:pts.length}}
const{N,pts,DS,hair}=TG?tougePts():{N:320,pts:curve.getSpacedPoints(320).slice(0,320),DS:curve.getLength()/320,hair:[]};
const NX=(i,k)=>TG?clamp(i+k,0,N-1):(i+k+N)%N;
const near=(x,z)=>{let b=0,bd=1e9;pts.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=i}});return b};
const jumpI=near(44,6),turnI=near(40,-36),startI=TG?8:near(-18,-48);
for(let i=0;!TG&&i<N;i++){const s=(((i-jumpI+N*1.5)%N)-N/2)*DS;if(s>-10&&s<=0)pts[i].y+=1.15*((s+10)/10)**2;else if(s>0&&s<2.5)pts[i].y+=1.15*(1-s/2.5)}
const tan=[],rgt=[],bank=[];
for(let i=0;i<N;i++){const a=pts[NX(i,-1)],b=pts[NX(i,1)],t=V(b.x-a.x,0,b.z-a.z).normalize();tan.push(t);rgt.push(V(-t.z,0,t.x));
 const d=Math.abs(i-turnI)*DS;bank.push(TG?0:-.15*clamp((22-d)/10,0,1))}
const Y=(i,u)=>pts[i].y+clamp(u,-7,7)*bank[i];
const at=(i,u,dy=0)=>V(pts[i].x+rgt[i].x*u,Y(i,u)+dy,pts[i].z+rgt[i].z*u);
function ribbon(fa,fb,mat){const v=[],ix=[];for(let i=0;i<=N;i++){const k=i%N,a=fa(k),b=fb(k);v.push(a.x,a.y,a.z,b.x,b.y,b.z);if(i<N){const n=i*2;ix.push(n,n+1,n+2,n+1,n+3,n+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 const uv=[];for(let i=0;i<v.length;i+=3)uv.push(v[i]/5,v[i+2]/5);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m)}
if(!TG){
const DM=c=>pbr('gen',c,T.DoubleSide);
const asph=pbr('asp',0xffffff,T.DoubleSide),white=DM(0xf0f0f0),grass=pbr('grs',0xffffff,T.DoubleSide),slope=pbr('grs',0xbbbbbb,T.DoubleSide);
ribbon(i=>at(i,-7),i=>at(i,7),asph);
for(const s of[-1,1]){ribbon(i=>at(i,s*6.2,.03),i=>at(i,s*6.6,.03),white);ribbon(i=>at(i,s*7),i=>at(i,s*10.8,-.02),grass);}
const ground=new T.Mesh(new T.PlaneGeometry(1400,1400),pbr('grs',0xd0d0d0));{const u=ground.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*280,u.getY(i)*280)}ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;ground.position.y=-2.05;scene.add(ground);

}
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,220,150,1)');r.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const FX={map:glowT,transparent:true,depthWrite:false,blending:T.AdditiveBlending},glowM=new T.SpriteMaterial(FX),poolM=new T.MeshBasicMaterial({...FX}),lampM=new T.MeshBasicMaterial(),reflM=new T.MeshBasicMaterial(),poolG=new T.PlaneGeometry(13,13).rotateX(-Math.PI/2);
function lampFx(p,g){const s=new T.Sprite(glowM);s.position.copy(p);s.scale.setScalar(3.4);const h=new T.Mesh(boxG,lampM);h.scale.set(.6,.22,.6);h.position.copy(p);const q=new T.Mesh(poolG,poolM);q.position.copy(g);scene.add(s,h,q)}
/* ===== PARKIR INFIELD ===== */
const PK=TG?{i:0,ex:1e9,ez:0,H:0}:(()=>{const i=near(-70,24),p=pts[i];return{i,ex:p.x,ez:p.z,H:p.y,x0:p.x+16,x1:p.x+56,z0:p.z-16,z1:p.z+18}})(),obst=[];
function inPark(x,z,m=0){if(TG)return parkAt(x,z,m);return(x>PK.x0+m&&x<PK.x1-m&&z>PK.z0+m&&z<PK.z1-m)||(x>PK.ex&&x<=PK.x0+m+.5&&Math.abs(z-PK.ez)<5-m)}

/* ===== MEDAN EBISU: satu fungsi tinggi untuk mesh tanah dan semua objek ===== */
let tanah=()=>0;
if(!TG){
const ST=5,xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),X0=Math.min(...xs)-140,Z0=Math.min(...zs)-140,
 NXg=Math.ceil((Math.max(...xs)+140-X0)/ST),NZg=Math.ceil((Math.max(...zs)+140-Z0)/ST),G=new Float32Array((NXg+1)*(NZg+1));
const halus=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const dalam=(x,z)=>{let c=false;for(let i=0,j=N-1;i<N;j=i++){const a=pts[i],b=pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c}return c};
const jalan=(i,x,z)=>Y(i,(x-pts[i].x)*rgt[i].x+(z-pts[i].z)*rgt[i].z);
const hitung=(x,z)=>{let bd=1e9,bi=0,sw=0,sh=0,low=1e9;
 for(let i=0;i<N;i++){const p=pts[i],d2=(p.x-x)**2+(p.z-z)**2,w=1/(d2+25)**2;sw+=w;sh+=w*p.y;if(d2<bd){bd=d2;bi=i}if(d2<196)low=Math.min(low,jalan(i,x,z))}
 const d=Math.sqrt(bd);let h=sh/sw;h+=(jalan(bi,x,z)-h)*(1-halus((d-14)/16));
 if(d<14)h=Math.min(h,low)-.15;
 if(!dalam(x,z))h+=(-2-h)*halus((d-45)/90); /* plateau 45 m, lalu turun landai */
 const px=Math.max(PK.x0-x,0,x-PK.x1),pz=Math.max(PK.z0-z,0,z-PK.z1),qx=Math.max(PK.ex-x,0,x-PK.x0),qz=Math.max(Math.abs(z-PK.ez)-5,0),dp=Math.min(Math.hypot(px,pz),Math.hypot(qx,qz));
 if(d>=14)h+=(PK.H-.15-h)*(1-halus((dp-6)/14));else if(dp<6)h=Math.min(h,PK.H-.15);
 return h};
for(let b=0;b<=NZg;b++)for(let a=0;a<=NXg;a++)G[b*(NXg+1)+a]=a&&b&&a<NXg&&b<NZg?hitung(X0+a*ST,Z0+b*ST):-2;
const H=(a,b)=>G[clamp(b,0,NZg)*(NXg+1)+clamp(a,0,NXg)];
/* tinggi persis di permukaan yang dirender: parkiran, rumput tepi jalan, atau segitiga mesh */
tanah=(x,z)=>{if(inPark(x,z))return PK.H;
 const i=near(x,z);if(Math.hypot(x-pts[i].x,z-pts[i].z)<=10.8)return jalan(i,x,z)-.02;
 const fx=(x-X0)/ST,fz=(z-Z0)/ST;if(fx<0||fz<0||fx>=NXg||fz>=NZg)return-2;
 const a=Math.floor(fx),b=Math.floor(fz),u=fx-a,v=fz-b;
 return u+v<=1?H(a,b)+(H(a+1,b)-H(a,b))*u+(H(a,b+1)-H(a,b))*v:H(a+1,b+1)+(H(a,b+1)-H(a+1,b+1))*(1-u)+(H(a+1,b)-H(a+1,b+1))*(1-v)};
const mat=pbr('grs',0xffffff),K=18;
for(let cz=0;cz<NZg;cz+=K)for(let cx=0;cx<NXg;cx+=K){const w=Math.min(K,NXg-cx),h=Math.min(K,NZg-cz),v=[],nr=[],uv=[],ix=[];
 for(let b=cz;b<=cz+h;b++)for(let a=cx;a<=cx+w;a++){const x=X0+a*ST,z=Z0+b*ST,m=V(H(a-1,b)-H(a+1,b),2*ST,H(a,b-1)-H(a,b+1)).normalize();v.push(x,H(a,b),z);nr.push(m.x,m.y,m.z);uv.push(x/5,z/5)}
 for(let b=0;b<h;b++)for(let a=0;a<w;a++){const n=b*(w+1)+a,m=n+w+1;ix.push(n,m,n+1,n+1,m,m+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(nr,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh)}
}

/* ===== PROPS ===== */
function inst(geo,color,list,mat){const cells=new Map(),o=new T.Object3D(),c=new T.Color(),mt=mat||pbr('gen'),cast=list.length<1500;geo.computeBoundingSphere();const small=geo.boundingSphere.radius<.46;
 for(const e of list){const k=Math.floor(e.p.x/CELL)+','+Math.floor(e.p.z/CELL);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e)}
 for(const L of cells.values()){const m=new T.InstancedMesh(geo,mt,L.length);L.forEach((e,i)=>{o.position.copy(e.p);o.rotation.set(0,e.r||0,0);o.scale.setScalar(e.s||1);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(e.c||color))});
  m.castShadow=cast;m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);chunks.push({m,c:m.boundingSphere.center,r:m.boundingSphere.radius,max:small?120:0})}}
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return new T.CanvasTexture(c)}
if(!TG){
const tires=[],walls=[],cones=[];
for(let i=0;i<N;i+=2){const turn=tan[i].angleTo(tan[(i+8)%N])>.09;
 for(const s of[-1,1]){const concrete=!turn||Math.abs(i-turnI)*DS<30,q=at(i,s*10.4),n=pts[near(q.x,q.z)];if(Math.hypot(q.x-n.x,q.z-n.z)<9.5||(q.x>PK.ex&&q.x<PK.ex+15&&Math.abs(q.z-PK.ez)<6))continue;
  if(concrete){if(i%4===0){const m=box(.6,1.1,DS*4.1,(i%16<8)?0xbfc2c4:0xa9acb0,0,0,0);m.material=pbr('conc',0xeeeeee);m.position.copy(at(i,s*10.3));m.position.y=tanah(m.position.x,m.position.z)+.55;m.rotation.y=Math.atan2(tan[i].x,tan[i].z)}}
  else for(let h=0;h<3;h++)tires.push({p:V(q.x,tanah(q.x,q.z)+.165+h*.34,q.z),c:[0x151515,0xeeeeee,0xc4201c][(i/2|0)%3]})}
 if(turn&&i%8===0){const p=at(i,(tan[i].x*tan[(i+8)%N].z-tan[i].z*tan[(i+8)%N].x)>0?6.9:-6.9);p.y=tanah(p.x,p.z)+.35;cones.push({p})}}
inst(new T.CylinderGeometry(.55,.55,.33,10),0x151515,tires);
inst(new T.ConeGeometry(.25,.7,8),0xff7a12,cones);
const trunks=[],leaves=[];
for(let n=0;n<6000&&leaves.length<380;n++){const x=rnd(-170,180),z=rnd(-140,160),i=near(x,z),d=Math.hypot(x-pts[i].x,z-pts[i].z);if(d<22||(x>PK.x0-8&&x<PK.x1+8&&z>PK.z0-8&&z<PK.z1+8))continue;
 if(Math.hypot(tanah(x+3,z)-tanah(x-3,z),tanah(x,z+3)-tanah(x,z-3))/6>.1)continue; /* terlalu miring, cari titik lain */
 const s=rnd(.8,1.7),y=tanah(x,z);trunks.push({p:V(x,y+1.3*s,z),s});leaves.push({p:V(x,y+4.7*s,z),s,c:[0x2f6b2a,0x3d7d2c,0x285c30][n%3]})}
function pohonGeo(d){ /* d = jarak pusat batang ke pusat daun */
 const W={p:[],n:[],u:[]},D={p:[],n:[],u:[]},up=V(0,1,0);
 const batang=(a,b,r0,r1)=>{const v=b.clone().sub(a),g=new T.CylinderGeometry(r1,r0,v.length(),4,1,true).toNonIndexed();
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  W.p.push(...g.attributes.position.array);W.n.push(...g.attributes.normal.array);W.u.push(...g.attributes.uv.array)};
 const rumpun=c=>{for(let i=0;i<9;i++){const o=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),m=c.clone().addScaledVector(o,rnd(.25,.85)),
  a=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(.38),b=V().crossVectors(a,o).setLength(.2),
  q=[m.clone().add(a),m.clone().add(b),m.clone().sub(a),m.clone().sub(b)],nr=o.clone().add(up).normalize();
  for(const k of[0,1,2,0,2,3,0,2,1,0,3,2]){D.p.push(q[k].x,q[k].y,q[k].z);D.n.push(nr.x,nr.y,nr.z);D.u.push(k>1?1:0,k%3?1:0)}}};
 batang(V(0,-1.3,0),V(0,d,0),.28,.08);
 for(let k=0;k<5;k++){const a=k*2.4,y=d-2+k*.42,r=1.5-k*.12,ujung=V(Math.cos(a)*r,y+.9,Math.sin(a)*r);
  batang(V(0,y,0),ujung,.11,.03);rumpun(ujung)}
 rumpun(V(0,d+.5,0));
 const geo=(s,dy)=>{const g=new T.BufferGeometry();for(const[n,a,z]of[['position',s.p,3],['normal',s.n,3],['uv',s.u,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,z));g.translate(0,dy,0);return g};
 return[geo(W,0),geo(D,-d)]}
{const[k,d]=pohonGeo(3.4);inst(k,0x6b4a2b,trunks);inst(d,0x2f6b2a,leaves)}
for(let k=0;k<16;k++){const a=k/16*6.283,r=rnd(380,440),h=new T.Mesh(new T.SphereGeometry(1,16,10),M(k%2?0x547f4a:0x46704a));h.scale.set(rnd(80,140),rnd(35,80),rnd(80,140));h.position.set(Math.cos(a)*r,-8,Math.sin(a)*r);scene.add(h)}
for(let i=10;i<N;i+=40){const p=at(i,-12),n=pts[near(p.x,p.z)];if(Math.hypot(p.x-n.x,p.z-n.z)<10)continue;const y=tanah(p.x,p.z);box(.25,9,.25,0x777d85,p.x,y+4.5,p.z);lampFx(V(p.x,y+9.1,p.z),at(i,-7,.12))}
/* tribun di luar lurus start */
{const g=new T.Group(),h=pts[startI].y;g.position.copy(pts[startI]);g.rotation.y=Math.atan2(tan[startI].x,tan[startI].z)+Math.PI;scene.add(g);
 for(let r=0;r<4;r++){const x=-14-r*1.6,top=.6+r*.8;box(1.6,top+h+2,18,0x9aa0a8,x,(top-h-2)/2,0,g);
  for(let k=0;k<15;k++)box(.6,.8,.6,[0xd33,0x26d,0xfd3,0xeee,0x333][(k+r)%5],x,top+.4,-8+k*1.15,g,false)}
 box(8,.2,19,0xc4201c,-17,6,0,g);for(const z of[-9,9])box(.25,6,.25,0x555555,-20.5,3,z,g)}
/* dekor parkir */
{const{x0,x1,z0,z1,ex,ez,H}=PK,cx=(x0+x1)/2,cz=(z0+z1)/2,W=x1-x0,D=z1-z0;
 const asp=pbr('asp',0x999999);
 const slab=(w,d,x,z,y)=>{const m=new T.Mesh(new T.BoxGeometry(w,y+2.2,d),asp);{const u=m.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/5,u.getY(i)*d/5)}m.position.set(x,(y-2.2)/2,z);m.receiveShadow=true;scene.add(m)};
 slab(W,D,cx,cz,H+.01);slab(x0-ex-6,10,(x0+ex+6)/2,ez,H+.005);
 const line=(w,d,x,z,c=0xeeeeee,r=0)=>{const m=box(w,.02,d,c,x,H+.03,z);m.rotation.y=r;m.castShadow=false};
 for(let k=0;k<=8;k++)line(.15,5.5,x0+6+k*3.4,z0+4.5);
 /* spot foto kuning menghadap jump */
 const sx=x1-9,sz=z1-8,a=Math.atan2(44-sx,6-sz),c=Math.cos(a),n=Math.sin(a);
 for(const u of[-1.8,1.8])line(.2,6,sx+u*c,sz-u*n,0xffd21a,a);for(const v of[-3,3])line(3.8,.2,sx+v*n,sz+v*c,0xffd21a,a);
 for(const[x,col]of[[x0+8,0xc4201c],[x0+15,0xf0f0f0],[x0+22,0x1f4fa8]]){const z=z1-4;
  for(const u of[-2,2])for(const v of[-2,2]){box(.14,2.6,.14,0x999999,x+u,H+1.3,z+v);obst.push([x+u,z+v,.2])}
  const r=box(1,1,1,col,x,H+3.2,z);r.geometry=new T.ConeGeometry(3.2,1.3,4);r.rotation.y=Math.PI/4}
 for(const[z,col]of[[cz-4,0x2a6b4f],[cz+5,0xa8481f]]){const x=x1-2;box(2.4,2.6,6.5,col,x,H+1.3,z);for(const k of[-2.2,0,2.2])obst.push([x,z+k,1.4])}
 const ty=[],co=[],post=[];
 for(const[x,z]of[[x0+2,z1-2],[x0+30,z1-2],[x1-2,z0+2],[x1-5,z0+2]]){obst.push([x,z,.6]);for(let h=0;h<3;h++)ty.push({p:V(x,H+.18+h*.34,z)})}
 for(const x of[ex+9,ex+13,x0])for(const u of[-5,5])co.push({p:V(x,H+.35,ez+u)});
 for(let x=x0;x<=x1;x+=2.5)for(const z of[z0,z1])post.push({p:V(x,H+.45,z)});
 for(let z=z0;z<=z1;z+=2.5)for(const x of[x0,x1])if(x>x0||Math.abs(z-ez)>5.5)post.push({p:V(x,H+.45,z)});
 inst(new T.CylinderGeometry(.55,.55,.33,10),0x151515,ty);inst(new T.ConeGeometry(.25,.7,8),0xff7a12,co);inst(new T.BoxGeometry(.12,.9,.12),0xcccccc,post);
 for(const z of[z0,z1])box(W,.1,.08,0xcccccc,cx,H+.8,z);box(.08,.1,D,0xcccccc,x1,H+.8,cz);
 for(const[a0,b0]of[[z0,ez-5],[ez+5,z1]])box(.08,.1,b0-a0,0xcccccc,x0,H+.8,(a0+b0)/2);
 for(const x of[x0+1,x1-1])for(const z of[z0+1,z1-1]){box(.22,7,.22,0x777d85,x,H+3.5,z);lampFx(V(x,H+7,z),V(x,H+.06,z));obst.push([x,z,.3])}
 for(const[txt,bg,x]of[['EBISU MINAMI','#b5121b',x0+10],['D1GP','#111',x0+27]]){
  const t=tex(512,96,g=>{g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle='#fff';g.font='italic 900 60px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,50)});
  const m=new T.Mesh(new T.PlaneGeometry(9,1.7),new T.MeshBasicMaterial({map:t,side:T.FrontSide}));m.position.set(x,H+2.2,z0+.2);scene.add(m);
  for(const u of[-4.6,4.6]){box(.12,3,.12,0x333333,x+u,H+1.5,z0+.15);obst.push([x+u,z0+.15,.15])}}}
/* papan start + garis kotak */
{const g=new T.Group();g.position.copy(pts[startI]);g.rotation.y=Math.atan2(tan[startI].x,tan[startI].z);scene.add(g);
 for(const s of[-1,1])box(.4,7,.4,0x333333,s*8,3.5,0,g);
 const t=tex(512,80,c=>{c.fillStyle='#b5121b';c.fillRect(0,0,512,80);c.fillStyle='#fff';c.font='italic 900 52px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('EBISU MINAMI',256,42)});
 const b=new T.Mesh(new T.PlaneGeometry(16,2.5),new T.MeshBasicMaterial({map:t}));b.position.set(0,6,-.25);b.rotation.y=Math.PI;g.add(b);const b2=b.clone();b2.position.z=.25;b2.rotation.y=0;g.add(b2);
 const ck=tex(256,32,c=>{for(let x=0;x<16;x++)for(let y=0;y<2;y++){c.fillStyle=(x+y)%2?'#111':'#fff';c.fillRect(x*16,y*16,16,16)}});
 for(let j=-1;j<=0;j++){} const l=new T.Mesh(new T.PlaneGeometry(13,1.6),new T.MeshStandardMaterial({map:ck,roughness:.8}));l.rotation.x=-Math.PI/2;
 const sl=(pts[startI+1].y-pts[startI-1].y)/(2*DS);const hold=new T.Group();hold.rotation.x=-Math.atan(sl);hold.add(l);l.position.y=.07;g.add(hold)}

}
/* ===== TOUGE AKINA ===== */
const parks=[],mtn=[],LIMW=5.7,mud=new T.InstancedMesh(boxG,pbr('gen',0x4a3320),500);let mudN=0,mudT=0;
function parkAt(x,z,m=0){for(const q of parks){let b=-1,bd=900;for(let i=q.a;i<=q.b;i++){const d=(pts[i].x-x)**2+(pts[i].z-z)**2;if(d<bd){bd=d;b=i}}
 if(b<0)continue;const u=((x-pts[b].x)*rgt[b].x+(z-pts[b].z)*rgt[b].z)*q.s;if(u>4.6&&u<21-m)return true}return false}
function parkOf(i,u){for(let j=0;j<parks.length;j++){const q=parks[j];if(i>=q.a&&i<=q.b&&u*q.s>0)return q}}
function parkIn(i){for(let j=0;j<parks.length;j++){const q=parks[j];if(i>=q.a&&i<=q.b)return true}return false}
const PM=[-.72,.72];
if(TG){
 let m=1;for(let i=0;i<N;i++){const t=tan[i],t2=tan[NX(i,6)],c=t.x*t2.z-t.z*t2.x;if(Math.abs(c)>.07)m=Math.sign(c);mtn.push(m)}
 for(const[a,b]of[[2,44],[153,186]]){const k=-mtn[a];for(let i=a;i<=b;i++)mtn[i]=-k;parks.push({a,b,s:k})}
 const asp=pbr('asp',0xffffff,T.DoubleSide),grs=pbr('grs',0xffffff,T.DoubleSide),rock=pbr('rock',0xffffff,T.DoubleSide),soil=pbr('grs',0x777777,T.DoubleSide);rock.normalScale.set(2,2);
 {const g=new T.Mesh(new T.PlaneGeometry(2400,2400).rotateX(-Math.PI/2),pbr('grs',0x808080));const u=g.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*400,u.getY(i)*400);g.position.y=0;scene.add(g)}
 function strip(a,b,ua,ub,ya,yb,mat){const v=[],uv=[],ix=[];let n=0;for(let i=a;i<=b;i++){for(const[uf,yf]of[[ua,ya],[ub,yb]]){const u=uf(i),p=at(i,u,yf(i));v.push(p.x,p.y,p.z);uv.push((u+yf(i))/4,i*DS/4)}
   if(i>a){ix.push(n-2,n-1,n,n-1,n+1,n)}n+=2}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();scene.add(new T.Mesh(g,mat))}
 const K=v=>()=>v,wob=(s,i)=>s*(4.45+.3*Math.sin(i*1.7+s)+.2*Math.sin(i*.53));
 strip(0,N-1,K(-4.6),K(4.6),K(0),K(0),asp);
 const white=pbr('gen',0xdddddd,T.DoubleSide),yel=pbr('gen',0xe0a81c,T.DoubleSide);
 strip(0,N-1,K(-.08),K(.08),K(.02),K(.02),yel);for(const q of[-1,1])strip(0,N-1,K(q*4),K(q*4.12),K(.02),K(.02),white);
 for(const q of[-1,1])strip(0,N-1,i=>wob(q,i),K(q*6.6),K(.035),K(0),grs);
 /* medan per sisi, dipotong di parkiran */
 for(const q of[-1,1]){let a=0;const kind=i=>parks.some(p=>p.s===q&&i>=p.a&&i<=p.b)?0:mtn[i]===q?1:2;
  for(let i=1;i<=N;i++)if(i===N||kind(i)!==kind(a)){const k=kind(a),b=Math.min(i,N-1);
   if(k===1){strip(a,b,K(q*6.6),K(q*7.2),K(0),K(3.4),rock);strip(a,b,K(q*7.2),K(q*12),K(3.4),K(5.5),soil)}
   else if(k===2){strip(a,b,K(q*6.6),K(q*8),K(0),K(-.5),grs);strip(a,b,K(q*8),K(q*13),K(-.5),K(-8),soil)}
   else strip(a,b,K(q*6.6),K(q*21.5),K(0),K(0),grs);a=i}}
 /* selokan beton di sisi dalam hairpin */
 const conc=pbr('conc',0xffffff,T.DoubleSide),dark=pbr('moss',0xffffff,T.DoubleSide);
 for(let i=0;i<N;i++)if(hair[i]&&!hair[i-1]){let b=i;while(hair[b+1])b++;const q=mtn[i+6];
  strip(i,b,K(q*4.55),K(q*5.35),K(.05),K(.05),dark);for(const u of[4.5,5.35])strip(i,b,K(q*u),K(q*(u+.16)),K(.065),K(.065),conc);
  const c=(i+b)>>1,mp=at(c,-q*6.2),mi=new T.Mesh(new T.SphereGeometry(.55,14,8),new T.MeshBasicMaterial({color:0x8ea6c4}));mi.scale.z=.3;mi.position.set(mp.x,mp.y+2.3,mp.z);mi.lookAt(pts[c].x,mp.y+2,pts[c].z);scene.add(mi);
  box(.12,2,.12,0xd86a1c,mp.x,mp.y+1,mp.z)}
 /* rambu chevron */
 const chv=d=>new T.MeshBasicMaterial({map:tex(128,64,g=>{g.fillStyle='#e8b400';g.fillRect(0,0,128,64);g.fillStyle='#111';for(let k=0;k<3;k++){g.save();g.translate(22+k*36,32);g.scale(d,1);g.beginPath();g.moveTo(-10,-24);g.lineTo(14,0);g.lineTo(-10,24);g.lineTo(2,0);g.fill();g.restore()}})}),chm=[chv(1),chv(-1)],chg=new T.PlaneGeometry(1.8,.9);
 for(let i=12;i<N-8;i+=5){const c=tan[i].angleTo(tan[i+6]);if(c<.3||parkOf(i,-mtn[i]))continue;const p=at(i,-mtn[i]*6.3,1.6),o=new T.Mesh(chg,chm[mtn[i]>0?1:0]);o.position.copy(p);o.rotation.y=Math.atan2(-tan[i].x,-tan[i].z);scene.add(o)}
 /* guardrail, vegetasi, daun */
 const rail=[],post=[],pine=[],trunk=[],bush=[],tall=[],leaf=[],dirt=[],fence=[],refl=[];
 for(let i=0;i<N-1;i++){const q=-mtn[i],yaw=Math.atan2(tan[i].x,tan[i].z);
  if(!parkOf(i,q)){rail.push({p:at(i,q*6.5,.7),r:yaw});if(i%2===0)post.push({p:at(i,q*6.6,.4)});if(i%3===0)refl.push({p:at(i,q*6.42,.8),r:yaw})}
  for(const e of[-1,1]){const pk=parkOf(i,e);
   if(i%3===0){const u=e*(pk?rnd(23,27):rnd(9,12)),k=pk?0:mtn[i]===e?4.6:-4,sc=rnd(.8,1.5),p=at(i,u,k),n=find0(p,i);if(n>8){trunk.push({p:V(p.x,p.y+1.3*sc,p.z),s:sc});pine.push({p:V(p.x,p.y+4.2*sc,p.z),s:sc})}}
   if(Math.random()<.3)bush.push({p:at(i,e*rnd(5.9,6.4),.15),s:rnd(.5,1),r:rnd(0,6)});
   if(Math.random()<.5)for(let k=0;k<3;k++)tall.push({p:at(i,e*rnd(5.2,6.5),.25),s:rnd(.5,i%40<8?1.8:1),r:rnd(0,6)});
   for(let k=0;k<2;k++)leaf.push({p:at(i,e*rnd(3.9,5.2),.06),r:rnd(0,6),s:rnd(.6,1.3),c:[0x9a6a24,0x7a4a1c,0xb08a30][(i+k)%3]});
   if(Math.random()<.08)dirt.push({p:at(i,e*rnd(5.1,5.9),.05),s:rnd(.5,1.2)});
   if(pk){if(i%2===0)fence.push({p:at(i,e*21.3,.45)});for(let k=0;k<3;k++)tall.push({p:at(i,e*rnd(19,21.2),.25),s:rnd(.5,1.2),r:rnd(0,6)})}}}
 function find0(p,i){let d=1e9;for(let k=0;k<N;k+=3)d=Math.min(d,Math.hypot(pts[k].x-p.x,pts[k].z-p.z));return d}
 inst(new T.BoxGeometry(.08,.35,DS+.15),0xffffff,rail,pbr('metal'));inst(new T.BoxGeometry(.1,.8,.1),0xaab0b6,post,pbr('metal'));inst(new T.BoxGeometry(.06,.11,.14),0xffffff,refl,reflM);
 {const[k,d]=pohonGeo(2.9);inst(d,0x1f4a26,pine);inst(k,0x4a3422,trunk)}
 inst(new T.IcosahedronGeometry(.55,0),0x2f5a24,bush);inst(new T.ConeGeometry(.13,.65,4),0x6f9a3a,tall);
 inst(new T.BoxGeometry(.2,.01,.12),0x9a6a24,leaf);inst(new T.CylinderGeometry(.6,.6,.02,8),0x4d3621,dirt);inst(new T.BoxGeometry(.14,.9,.14),0xa08a68,fence);
 /* tiang listrik, kabel, lampu jalan jarang */
 const wire=[];let prev=null,n=0;
 for(let i=6;i<N;i+=12,n++){const q=mtn[i],p=at(i,q*6.8);box(.22,8,.22,0x5a5048,p.x,p.y+4,p.z);const top=V(p.x,p.y+7.8,p.z);
  if(prev&&prev.distanceTo(top)<45)wire.push(prev,top,prev.clone().setY(prev.y-.5),top.clone().setY(top.y-.5));prev=top;
  if(n%5===0)lampFx(at(i,q*4.6,6.2),at(i,q*2.5,.1))}
 for(let i=8;i<N;i+=13)if(hair[i]){const q=-mtn[i];box(.16,6,.16,0x5a5048,...at(i,q*6.9,3).toArray());lampFx(at(i,q*5.6,5.8),at(i,q*2,.1))}
 scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wire),new T.LineBasicMaterial({color:0x111111})));
 mud.frustumCulled=false;mud.count=0;scene.add(mud);
 $('title').textContent='TOUGE AKINA';$('tm').style.display='block';
}

/* bekas ban di racing line */
{const c=document.createElement('canvas');c.width=128;c.height=512;const g=c.getContext('2d');
 for(let k=0;k<260;k++){g.fillStyle=`rgba(8,8,9,${R2(.04,.22)})`;g.fillRect((k%2?30:98)+R2(-17,17),R2(0,512),R2(1,5),R2(30,150))}
 const t=new T.CanvasTexture(c);t.wrapT=T.RepeatWrapping;t.anisotropy=ANI;
 const off=[];for(let i=0;i<N;i++){let a=0;for(let k=-6;k<=6;k++){const x=tan[NX(i,k)],y=tan[NX(i,k+3)];a+=x.x*y.z-x.z*y.x}off.push(clamp(a*2,-1,1)*(TG?2:4))}
 const v=[],uv=[],ix=[],end=TG?N-1:N;for(let i=0;i<=end;i++){const k=i%N;for(const e of[-1.1,1.1]){const p=at(k,off[k]+e,.013);v.push(p.x,p.y,p.z);uv.push(e<0?0:1,i*DS/24)}if(i<end){const n=i*2;ix.push(n,n+1,n+2,n+1,n+3,n+2)}}
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(ix);q.computeVertexNormals();
 const m=new T.Mesh(q,new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.5,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;scene.add(m)}
/* ===== WAKTU: siang / sore / malam ===== */
const envs=[['#5f97dc','#e4eefc','#6a6e60'],['#5a4a86','#ff9a50','#3a2a22'],['#050814','#1c2742','#07080a']].map(([a,b,c],n)=>{const t=tex(256,128,g=>{const r=g.createLinearGradient(0,0,0,128);r.addColorStop(0,a);r.addColorStop(.5,b);r.addColorStop(.56,c);r.addColorStop(1,c);g.fillStyle=r;g.fillRect(0,0,256,128);
  g.fillStyle=['#fff','#ffd49a','#8fa4d8'][n];for(const x of[40,120,200])g.fillRect(x,n<2?30:40,n<2?16:5,n<2?22:14)});t.mapping=T.EquirectangularReflectionMapping;return t});
const stars=(()=>{const st=[];for(let i=0;i<350;i++){const a=rnd(0,6.283),e=rnd(.12,1.4),R=600;st.push(V(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R))}
 const m=new T.Points(new T.BufferGeometry().setFromPoints(st),new T.PointsMaterial({color:0x9aa8c8,size:1.4,sizeAttenuation:false,fog:false,transparent:true}));m.frustumCulled=false;scene.add(m);return m})();
const C3=h=>new T.Color(h),TODS=[
 {sky:C3(0x8fbbe8),fog:C3(0xb9c8da),near:90,far:430,hc:C3(0xcfe2ff),hi:.25,sc:C3(0xfff4e0),si:1,off:V(30,55,-20),head:0,lamp:0},
 {sky:C3(0xf08a48),fog:C3(0xd0876a),near:60,far:340,hc:C3(0xffc4a0),hi:.18,sc:C3(0xff8a3a),si:.95,off:V(55,13,-28),head:45,lamp:.65},
 {sky:C3(0x091022),fog:C3(0x101830),near:45,far:270,hc:C3(0x8a9cd4),hi:.34,sc:C3(0x9fb4ff),si:.22,off:V(30,45,-20),head:95,lamp:1}];
const copyT=o=>{const r={};for(const k in o)r[k]=o[k].clone?o[k].clone():o[k];return r};
let tod=todSel===null||!TODS[todSel]?(TG?2:0):todSel,todT=1,bright=1;try{bright=clamp(+localStorage.getItem('s13bright')||1,.6,1.8)}catch(e){}
const cur=copyT(TODS[tod]),from=copyT(cur),heads=[],hemi=scene.children.find(o=>o.isHemisphereLight);
scene.background=C3(0);scene.environment=envs[tod];
function applyTod(){scene.background.copy(cur.sky).multiplyScalar(bright);scene.fog.color.copy(cur.fog).multiplyScalar(bright);scene.fog.near=cur.near;scene.fog.far=cur.far;
 hemi.color.copy(cur.hc);hemi.intensity=cur.hi*Math.PI*bright*1.25;sun.color.copy(cur.sc);sun.intensity=cur.si*Math.PI*bright;for(const l of heads){l.intensity=cur.head*bright;l.visible=cur.head>.01}
 glowM.opacity=cur.lamp;poolM.opacity=cur.lamp*.5;glowM.visible=poolM.visible=cur.lamp>.01;lampM.color.set(0xfff2c0).multiplyScalar(.4+cur.lamp*.6);reflM.color.set(0xff8a1c).multiplyScalar(.35+cur.lamp*.9);
 stars.material.opacity=clamp((cur.lamp-.65)*3,0,1)}
function setTod(v){saveW(v);if(v===tod)return;Object.assign(from,copyT(cur));tod=v;todT=0}
function todStep(dt){if(todT>=1)return;todT=Math.min(1,todT+dt);const to=TODS[tod],k=todT*todT*(3-2*todT);
 for(const n in cur){if(cur[n].isColor)cur[n].lerpColors(from[n],to[n],k);else if(cur[n].isVector3)cur[n].lerpVectors(from[n],to[n],k);else cur[n]=from[n]+(to[n]-from[n])*k}
 if(todT>=.5)scene.environment=envs[tod];applyTod()}

/* ===== gabung mesh statis per material + sel (frustum culling jalan) ===== */
{scene.updateMatrixWorld(true);const list=[],B=new Map(),v=V(),nm=new T.Matrix3();
 scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.geometry.attributes.normal&&o.geometry.attributes.uv)list.push(o)});
 for(const o of list){const g=o.geometry,P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,ix=g.index,cnt=ix?ix.count:P.count,w=o.matrixWorld,maps=new Map();nm.getNormalMatrix(w);
  for(let t=0;t<cnt;t+=3){const id=[0,1,2].map(j=>ix?ix.getX(t+j):t+j);let cx=0,cz=0;for(const i of id){v.fromBufferAttribute(P,i).applyMatrix4(w);cx+=v.x/3;cz+=v.z/3}
   const key=[o.material.uuid,+o.castShadow,+o.receiveShadow,Math.floor(cx/CELL),Math.floor(cz/CELL)].join();let b=B.get(key);if(!b)B.set(key,b={mat:o.material,cast:o.castShadow,recv:o.receiveShadow,p:[],n:[],u:[],i:[]});
   let mp=maps.get(b);if(!mp)maps.set(b,mp=new Map());
   for(const i of id){let k=mp.get(i);if(k===undefined){k=b.p.length/3;mp.set(i,k);v.fromBufferAttribute(P,i).applyMatrix4(w);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.u.push(U.getX(i),U.getY(i))}b.i.push(k)}}
  o.removeFromParent()}
 for(const b of B.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setIndex(b.i);g.computeBoundingSphere();
  const m=new T.Mesh(g,b.mat);m.castShadow=b.cast;m.receiveShadow=b.recv;m.matrixAutoUpdate=false;scene.add(m);if(!b.mat.transparent&&g.boundingSphere.radius<200)chunks.push({m,c:g.boundingSphere.center,r:g.boundingSphere.radius,max:0})}}
function cullFar(){const far=scene.fog.far+60;for(let i=0;i<chunks.length;i++){const q=chunks[i];q.m.visible=camera.position.distanceTo(q.c)-q.r<(q.max?q.max*.75:far*.75)}}
/* kompilasi shader + upload tekstur di awal */
function warm(){for(const k in texSets)for(const n in texSets[k])renderer.initTexture(texSets[k][n]);const e=scene.environment;for(const x of envs){scene.environment=x;renderer.compile(scene,camera)}scene.environment=e;const hv=heads.map(l=>l.visible);for(const on of[true,false]){heads.forEach(l=>l.visible=on);renderer.compile(scene,camera)}heads.forEach((l,i)=>l.visible=hv[i]);
 const q=quad.material;for(const m of[brightM,blurM,ccdM]){quad.material=m;renderer.compile(quadScene,quadCam)}quad.material=q}

//#BAGIAN 13
/* bayangan bulat di bawah mobil, pengganti shadow map */
const blobCv=document.createElement('canvas');blobCv.width=blobCv.height=64;
{const g=blobCv.getContext('2d'),r=g.createRadialGradient(32,32,6,32,32,31);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(.65,'rgba(0,0,0,.42)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const blob=new T.Mesh(new T.PlaneGeometry(2.6,5.4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(blobCv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
scene.add(blob);
/* material dunia jadi Lambert: tekstur tetap, hitungan cahaya jauh lebih ringan */
function lighten(){const made=new Map(),inCar=o=>{for(;o;o=o.parent)if(o===car)return true;return false};
 scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||!m.isMeshStandardMaterial||m.metalness>.5||m.hasOwnProperty('onBeforeCompile')||inCar(o))return;
  let l=made.get(m);if(!l){l=new T.MeshLambertMaterial({map:m.map,color:m.color,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,vertexColors:m.vertexColors,alphaTest:m.alphaTest,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});made.set(m,l)}o.material=l})}

