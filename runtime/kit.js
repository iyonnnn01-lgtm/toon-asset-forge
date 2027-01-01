// World kit: toon materials, procedural textures, sets, props, original characters.
import * as THREE from './vendor/three.module.min.js';
export { THREE };
export function rng(s=1){return()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}}
const grad=new THREE.DataTexture(new Uint8Array([168,222,255]),3,1,THREE.RedFormat);grad.needsUpdate=true;
const cache=new Map();
export function mat(color,map=null,extra={}){
  const k=color+'|'+(map?map.uuid:'')+JSON.stringify(extra);
  if(!cache.has(k))cache.set(k,new THREE.MeshToonMaterial({color,map,gradientMap:grad,...extra}));
  return cache.get(k);
}
function canvasTex(draw,rx=1,ry=1,seed=3){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,512,512);draw(g,rng(seed));
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function blotch(g,r,n,a){for(let i=0;i<n;i++){g.fillStyle=`rgba(0,0,0,${r()*a})`;g.beginPath();g.ellipse(r()*512,r()*512,8+r()*40,4+r()*18,r()*3,0,7);g.fill()}}
export const tex={
  grass:(rx=5,ry=5)=>canvasTex((g,r)=>{ // faint patches + many short blade strokes, as in the references
    for(let i=0;i<10;i++){g.fillStyle=`rgba(${r()>.5?'20,90,0':'255,255,200'},${.03+r()*.03})`;g.beginPath();g.ellipse(r()*512,r()*512,40+r()*80,24+r()*50,r()*3,0,7);g.fill()}
    g.lineCap='round';for(let i=0;i<430;i++){const x=r()*512,y=r()*512,l=5+r()*12,lean=(r()-.5)*5+3;g.strokeStyle=r()>.28?`rgba(25,80,10,${.08+r()*.12})`:`rgba(255,255,190,${.1+r()*.12})`;g.lineWidth=1.6+r()*1.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+lean,y-l);g.stroke()}
  },rx*2,ry*2,21),
  planks:(rx=1,ry=1)=>canvasTex((g,r)=>{for(let i=0;i<8;i++){g.fillStyle=`rgba(0,0,0,${r()*.14})`;g.fillRect(i*64,0,64,512);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(i*64,0,3,512);g.strokeStyle='rgba(60,20,0,.18)';for(let k=0;k<9;k++){const x=i*64+8+r()*50;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+9,170,x-9,340,x,512);g.stroke()}}},rx,ry),
  bricks:(rx=4,ry=4)=>canvasTex((g,r)=>{for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const X=x*128+(y%2)*64;g.fillStyle=`rgba(0,0,0,${r()*.14})`;g.fillRect(X,y*64,128,64);g.strokeStyle='rgba(255,240,220,.8)';g.lineWidth=5;g.strokeRect(X,y*64,128,64)}},rx,ry),
  tiles:(rx=6,ry=6)=>canvasTex((g,r)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=`rgba(90,50,0,${(x+y)%2?.16:.02+r()*.05})`;g.fillRect(x*128,y*128,128,128);g.strokeStyle='rgba(60,40,20,.35)';g.lineWidth=4;g.strokeRect(x*128,y*128,128,128)}},rx,ry),
  stripes:(rx=8,ry=1)=>canvasTex(g=>{g.fillStyle='rgba(0,0,0,.09)';for(let i=0;i<8;i+=2)g.fillRect(i*64,0,64,512)},rx,ry),
  tiger:()=>canvasTex((g,r)=>{g.fillStyle='#f08a2c';g.fillRect(0,0,512,512);g.fillStyle='#f7ecd6';g.fillRect(70,0,116,512);g.fillStyle='#d97a22';g.fillRect(0,0,512,40);
    g.fillStyle='#1d1512';for(let k=0;k<13;k++){const y=44+k*34+r()*10;for(const dir of[-1,1]){const len=70+r()*56,th=14+r()*9;g.beginPath();g.moveTo(384,y-th/2);
      g.bezierCurveTo(384+dir*len*.4,y-th/2+r()*8,384+dir*len*.8,y+r()*10-5,384+dir*len,y+r()*12);g.bezierCurveTo(384+dir*len*.7,y+th/2,384+dir*len*.3,y+th/2+4,384,y+th/2);g.fill();
      if(r()>.5){g.beginPath();g.moveTo(384+dir*20,y+th/2+4);g.lineTo(384+dir*(30+r()*30),y+th+16+r()*8);g.lineTo(384+dir*45,y+th/2+3);g.fill()}}}},1,1),
  tigerBody:()=>canvasTex((g,r)=>{g.fillStyle='#f08a2c';g.fillRect(0,0,512,512);g.fillStyle='#f7ecd6';g.fillRect(0,0,70,512);g.fillRect(442,0,70,512);g.fillStyle='#1d1512';
    for(let k=0;k<15;k++){const y=34+k*31+r()*8;for(const dir of[-1,1]){const len=90+r()*120,th=13+r()*8;g.beginPath();g.moveTo(256,y-th/2);g.bezierCurveTo(256+dir*len*.4,y-th/2+r()*8,256+dir*len*.8,y+r()*10-5,256+dir*len,y+r()*12);g.bezierCurveTo(256+dir*len*.7,y+th/2,256+dir*len*.3,y+th/2+4,256,y+th/2);g.fill()}}},1,1),
  tigerLeg:()=>canvasTex((g,r)=>{g.fillStyle='#f08a2c';g.fillRect(0,0,512,512);g.fillStyle='#1d1512';for(let k=0;k<4;k++){const y=70+k*85;g.beginPath();g.moveTo(0,y);g.lineTo(256+r()*200,y+8);g.lineTo(256+r()*200,y+26);g.lineTo(0,y+22);g.fill()}},1,1),
  plaid:(c='#2f8f83',c2='#1f5f58')=>canvasTex(g=>{g.fillStyle=c;g.fillRect(0,0,512,512);g.fillStyle=c2;g.globalAlpha=.55;for(let i=0;i<4;i++){g.fillRect(i*128+40,0,34,512);g.fillRect(0,i*128+40,512,34)}g.globalAlpha=1},3,3),
  paint:(rx=2,ry=2)=>canvasTex((g,r)=>blotch(g,r,160,.045),rx,ry,11),
  // --- 12-Video Calibrated CodeBruh Textures (v2/v3.1) ---
  woodPlanks:(base='#be8f67',planks=4,nails=true,rx=1,ry=1)=>canvasTex((g,r)=>{
    g.fillStyle=base;g.fillRect(0,0,512,512);const ph=512/planks;
    for(let p=0;p<planks;p++){const y0=p*ph;g.fillStyle=p%2?'rgba(55,32,18,.06)':'rgba(255,244,230,.06)';g.fillRect(0,y0,512,ph);
      g.strokeStyle='rgba(110,68,36,.32)';g.lineCap='round';
      for(let i=0;i<8;i++){g.lineWidth=1.6+r()*2.2;const ly=y0+(ph*(i+.5))/8+(r()-.5)*4;g.beginPath();g.moveTo(r()*60,ly);g.bezierCurveTo(170,ly+(r()-.5)*6,340,ly+(r()-.5)*6,380+r()*132,ly);g.stroke()}
      if(p>0){g.strokeStyle='#211914';g.lineWidth=2.6;g.beginPath();g.moveTo(0,y0);g.lineTo(512,y0);g.stroke()}
      if(nails){for(const nx of[26,486])for(const ny of[y0+ph*.32,y0+ph*.68]){g.fillStyle='#9ca3af';g.strokeStyle='#211914';g.lineWidth=1.6;g.beginPath();g.arc(nx,ny,4.2,0,Math.PI*2);g.fill();g.stroke()}}}
  },rx,ry,101),
  copper:(coils=16)=>canvasTex(g=>{
    g.fillStyle='#d68c59';g.fillRect(0,0,512,512);const st=512/coils;
    for(let i=0;i<coils;i++){const y=i*st;g.fillStyle='#efb082';g.fillRect(0,y+2,512,st*.3);g.strokeStyle='#2e1a10';g.lineWidth=2.2;g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke()}
  },1,1,12),
  container:(base='#d96b27',shadow='#be561b',ribs=16,stencil='')=>canvasTex(g=>{
    g.fillStyle=base;g.fillRect(0,0,512,512);const rw=512/ribs;
    for(let i=0;i<ribs;i++){const x=i*rw;g.fillStyle=shadow;g.fillRect(x,0,rw*.34,512);g.strokeStyle='#21150f';g.lineWidth=2;g.beginPath();g.moveTo(x,0);g.lineTo(x,512);g.stroke()}
    if(stencil){g.fillStyle='#fff9f0';g.strokeStyle='#21150f';g.lineWidth=4;g.font='900 36px Poppins,sans-serif';g.textAlign='right';g.strokeText(stencil,488,58);g.fillText(stencil,488,58)}
  },1,1,13),
  cardboard:(title='JAIL',sub='KEEP INSIDE')=>canvasTex((g,r)=>{
    g.fillStyle='#cfa06e';g.fillRect(0,0,512,512);g.strokeStyle='rgba(110,74,38,.22)';g.lineWidth=2;
    for(let i=0;i<50;i++){const x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+12+r()*22,y+(r()-.5)*4);g.stroke()}
    g.fillStyle='#b78452';g.fillRect(0,0,512,48);g.strokeStyle='#1c1917';g.lineWidth=3;g.beginPath();g.moveTo(0,48);g.lineTo(512,48);g.stroke();
    g.lineWidth=5;g.strokeRect(18,68,476,426);
    if(title){g.fillStyle='#1c1917';g.font='800 104px Poppins,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(title,256,245)}
    if(sub){g.fillStyle='#1c1917';g.font='800 30px Poppins,sans-serif';g.textAlign='center';g.fillText(sub,256,368)}
  },1,1,77),
  wallpaper:(pattern='diamond',base=null,accent=null,rx=3,ry=2)=>canvasTex((g,r)=>{
    const def={diamond:{b:'#79add4',a:'#6298c2'},stripes:{b:'#e5a956',a:'#d8953e'},leaves:{b:'#e89d72',a:'#d17c51'},dots:{b:'#8bc3be',a:'#6faaa4'},pegboard:{b:'#d9c8ac',a:'#9e8d74'}}[pattern]||{b:'#79add4',a:'#6298c2'};
    g.fillStyle=base||def.b;g.fillRect(0,0,512,512);const fg=accent||def.a;
    if(pattern==='diamond'){g.strokeStyle=fg;g.lineWidth=3;for(let i=-512;i<1024;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.moveTo(i+512,0);g.lineTo(i,512);g.stroke()}}
    else if(pattern==='stripes'){g.fillStyle=fg;for(let x=0;x<512;x+=64)g.fillRect(x,0,32,512)}
    else if(pattern==='leaves'){g.fillStyle=fg;for(let i=0;i<40;i++){g.save();g.translate(r()*512,r()*512);g.rotate(r()*Math.PI);g.beginPath();g.ellipse(0,0,12,5,0,0,Math.PI*2);g.fill();g.restore()}}
    else if(pattern==='dots'){g.fillStyle=fg;for(let y=24;y<512;y+=48)for(let x=24;x<512;x+=48){g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill()}}
    else if(pattern==='pegboard'){g.fillStyle=fg;for(let y=32;y<512;y+=64)for(let x=32;x<512;x+=64){g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill()}}
  },rx,ry,41),
  asphalt:(withYellow=true,rx=2,ry=2)=>canvasTex((g,r)=>{
    g.fillStyle='#7d838c';g.fillRect(0,0,512,512);g.fillStyle='rgba(52,56,63,.25)';
    for(let i=0;i<36;i++){g.beginPath();g.ellipse(r()*512,r()*512,12+r()*36,8+r()*24,r()*3,0,7);g.fill()}
    if(withYellow){g.fillStyle='#f2be22';g.strokeStyle='#1d1d21';g.lineWidth=3;for(const dx of[-18,6]){g.fillRect(256+dx,0,12,512);g.strokeRect(256+dx,-4,12,520)}}
  },rx,ry,72),
  gingham:(cA='#e35d52',cB='#fffaf4',rx=3,ry=2)=>canvasTex(g=>{
    const s=64;for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?cB:cA;g.fillRect(x*s,y*s,s,s);g.strokeStyle='rgba(24,24,27,.22)';g.lineWidth=1.5;g.strokeRect(x*s,y*s,s,s)}
  },rx,ry,17),
  hatch:(base='#8ea17d',stripe='#768966',rx=2,ry=2)=>canvasTex(g=>{
    g.fillStyle=base;g.fillRect(0,0,512,512);g.strokeStyle=stripe;g.lineWidth=8;
    for(let i=-512;i<1024;i+=24){g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.stroke()}
    g.strokeStyle='#2b3326';g.lineWidth=1.6;
    for(let i=-512;i<1024;i+=24){g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.stroke()}
  },rx,ry,23),
  tileFloor:(c1='#d8cbb8',c2='#cec0ac',rx=4,ry=4)=>canvasTex((g,r)=>{
    const s=512/6;for(let y=0;y<6;y++)for(let x=0;x<6;x++){g.fillStyle=r()>.5?c1:c2;g.fillRect(x*s,y*s,s,s);g.strokeStyle='#3a342e';g.lineWidth=2.4;g.strokeRect(x*s,y*s,s,s)}
  },rx,ry,15),
  sign:(text='SHERIFF',bg='#c85d44',color='#fffdf8')=>canvasTex(g=>{
    g.fillStyle=bg;g.fillRect(0,0,512,512);g.strokeStyle='#18181b';g.lineWidth=14;g.strokeRect(10,10,492,492);
    g.fillStyle=color;g.strokeStyle='#18181b';g.lineWidth=10;g.font='800 92px Poppins,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.strokeText(text,256,256,460);g.fillText(text,256,256,460);
  },1,1,99),
};
export function label(text,{w=1,h=.5,color='#1b1b1b',bg=null,size=150}={}){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');
  if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}
  g.fillStyle=color;g.font=`800 ${size}px Poppins`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,c.height/2,490);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true}));
}
export function add(p,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p.add(o);return o}
export const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cyl=(a,b,h,s=20)=>new THREE.CylinderGeometry(a,b,h,s), sph=(r)=>new THREE.SphereGeometry(r,24,18), cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,14), G=()=>new THREE.Group();
export function normalize(group,{targetWidth=null,targetHeight=null,pivot='bottom-center'}={}){
  group.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(group), sz=new THREE.Vector3(), ctr=new THREE.Vector3();
  b.getSize(sz);
  let sf=1;
  if(targetWidth&&sz.x>0)sf=targetWidth/sz.x;
  else if(targetHeight&&sz.y>0)sf=targetHeight/sz.y;
  if(sf!==1){group.scale.multiplyScalar(sf);group.updateMatrixWorld(true);b.setFromObject(group);b.getSize(sz)}
  b.getCenter(ctr);
  if(pivot==='bottom-center'){group.position.x-=ctr.x;group.position.z-=ctr.z;group.position.y-=b.min.y}
  else if(pivot==='center'){group.position.sub(ctr)}
  group.updateMatrixWorld(true);
  const fb=new THREE.Box3().setFromObject(group), fs=new THREE.Vector3();fb.getSize(fs);
  group.userData.boundsMeters=[+fs.x.toFixed(3),+fs.y.toFixed(3),+fs.z.toFixed(3)];
  return group;
}

// ---------- props (every builder returns a Group standing on y=0) ----------
export const props={
  tree(o={}){const g=G(),r=rng(o.seed||5),h=o.height||3.0,c=o.color||'#7fbf55',tr=mat(o.trunk||'#8a5a36');
    const t=add(g,new THREE.CylinderGeometry(.1,.2,h,14),tr,0,h/2);
    if(o.branches){for(const[x,y,rz,l]of[[.05,h*.6,-.9,1.1],[-.05,h*.75,.8,1.0],[.05,h*.9,-.5,.8]]){const b=add(g,new THREE.CylinderGeometry(.04,.09,l,10),tr,x+(rz<0?.4:-.4),y+.3,0,0,0,rz)}}
    [[0,h+.55,0,1.15],[-.85,h+.2,.15,.8],[.9,h+.25,-.1,.85],[.1,h+1.2,.05,.75],[.55,h+.95,.4,.6]].forEach(([x,y,z,s])=>{const b=add(g,sph(s),mat(c),x,y,z);b.scale.set(1.05,.82,1)});return g},
  bush(o={}){const g=G(),r=o.r||.5;const b=add(g,new THREE.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI/2),mat(o.color||'#4f9a62'),0,0,0);b.scale.set(r*1.5,r,r*1.2);return g},
  cloud(){const g=G(),m=new THREE.MeshBasicMaterial({color:'#f4f8fb'});[[0,0,1],[-1.1,-.25,.7],[1.1,-.2,.75]].forEach(([x,y,s])=>{const b=new THREE.Mesh(sph(s),m);b.position.set(x,y,0);b.scale.y=.6;g.add(b)});return g},
  house(o={}){const g=G(),w=o.w||4,h=o.h||2.6,d=o.d||3;add(g,box(w,h,d),mat(o.color||'#e8b54a',tex.paint()),0,h/2);
    const roof=add(g,new THREE.ConeGeometry(1,1,4),mat(o.roof||'#3f5784'),0,h+.7,0,0,Math.PI/4);roof.scale.set(w*.86,1.4,d*.86);
    for(const x of[-w/4,w/4]){add(g,box(.9,1,.06),mat('#f4ead2'),x,h*.58,d/2);add(g,box(.72,.82,.08),mat('#86bfe3'),x,h*.58,d/2);add(g,box(.05,.84,.1),mat('#f4ead2'),x,h*.58,d/2);add(g,box(.72,.05,.1),mat('#f4ead2'),x,h*.58,d/2)}
    add(g,box(.8,1.5,.08),mat('#8a4b34'),0,.75,d/2);return g},
  building(o={}){const g=G(),w=o.w||12,h=o.h||5;add(g,box(w,h,2),mat(o.color||'#c4533f',tex.bricks(w/2,h/2)),0,h/2);add(g,box(w+.3,.3,2.3),mat('#ead9b4'),0,h+.1);
    for(let x=-w/2+1.2;x<w/2-.8;x+=1.9){add(g,box(1,1.4,.1),mat('#f0e6cc'),x,h*.55,1);add(g,box(.82,1.22,.14),mat('#86bfe3'),x,h*.55,1)}
    if(o.sign){const s=label(o.sign,{w:2.6,h:.6,color:'#fff4d8'});s.position.set(0,h-.55,1.09);g.add(s)}return g},
  fence(o={}){const g=G(),len=o.len||14,h=o.h||1.6,m=mat(o.color||'#b97a46',tex.planks(.3,1));for(let x=-len/2;x<=len/2;x+=.3)add(g,box(.26,h,.06),m,x,h/2);
    for(const y of[h*.22,h*.8])add(g,box(len,.1,.08),mat('#9a6034'),0,y,.07);
    for(let x=-len/2;x<=len/2;x+=3.2){add(g,box(.14,h+.18,.14),mat('#a56a3a'),x,(h+.18)/2,.1);add(g,box(.2,.06,.2),mat('#c28a52'),x,h+.2,.1)}return g},
  table(o={}){const g=G(),w=o.w||2.2,m=mat(o.color||'#a8683f',tex.planks(1,1));for(let i=-2;i<=2;i++)add(g,box(w,.06,.19),m,0,.76,i*.2);
    for(const z of[-.85,.85]){add(g,box(w,.06,.27),m,0,.46,z);add(g,box(w-.1,.05,.08),mat('#8a5632'),0,.4,z*.9)}
    for(const x of[-w/2+.25,w/2-.25]){for(const s of[-1,1])add(g,box(.09,1.0,.07),m,x,.4,s*.52,s*-.5);add(g,box(.09,.07,1.85),m,x,.36,0);add(g,box(.09,.07,.9),m,x,.64,0)}return g},
  bench(o={}){const g=G(),m=mat(o.color||'#8a5632',tex.planks(1,1));for(let i=0;i<3;i++)add(g,box(1.5,.05,.12),m,0,.46,i*.13-.13);for(let i=0;i<3;i++)add(g,box(1.5,.12,.04),m,0,.75+i*.13,-.2);for(const x of[-.65,.65]){add(g,box(.06,.46,.06),mat('#2d3a3a'),x,.23,.1);add(g,box(.06,.9,.06),mat('#2d3a3a'),x,.45,-.2)}return g},
  trash(){const g=G();add(g,cyl(.28,.24,.8,16),mat('#2f6b4a'),0,.4);add(g,cyl(.3,.3,.07,16),mat('#2a5a40'),0,.84);return g},
  basket(o={}){const g=G(),m=mat('#d8a65e',tex.planks(3,1));add(g,new THREE.CylinderGeometry(.55,.4,.3,24,1,true),new THREE.MeshToonMaterial({color:'#d8a65e',map:tex.planks(3,1),gradientMap:grad,side:THREE.DoubleSide}),0,.17);add(g,new THREE.TorusGeometry(.55,.04,8,28),m,0,.32,0,Math.PI/2);add(g,cyl(.4,.4,.03,24),mat('#b98a45'),0,.03);return g},
  rug(o={}){const g=G(),w=o.w||4,d=o.d||2.8;add(g,box(w,.025,d),mat('#e9b83e'),0,.013);add(g,box(w-.35,.03,d-.35),mat(o.color||'#2f56a8',tex.paint()),0,.02);return g},
  desk(o={}){const g=G();add(g,box(1.6,.07,.8),mat('#c88c4a',tex.planks()),0,.78);add(g,box(.5,.7,.7),mat('#7fb3a6'),-.5,.38);add(g,box(.5,.7,.7),mat('#7fb3a6'),.5,.38);add(g,cyl(.04,.06,.35),mat('#2d6a55'),.55,1.0);add(g,new THREE.ConeGeometry(.16,.12,10),mat('#2d6a55'),.55,1.2);return g},
  hill(o={}){const g=G();const b=add(g,new THREE.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI/2),mat(o.color||'#a9cfb4'),0,0,0);b.scale.set(o.w||8,o.h||4,o.d||5);b.castShadow=false;return g},
  crate(o={}){const g=G(),w=o.w||1,h=o.h||1.3,d=o.d||.9;const m=o.xray?mat('#d9a566',null,{transparent:true,opacity:.35,depthWrite:false}):mat('#d9a566',tex.paint());add(g,box(w,h,d),m,0,h/2);
    if(o.text){const s=label(o.text,{w:w*.9,h:h*.4,size:200});s.position.set(0,h*.5,d/2+.01);g.add(s)}return g},
  sofa(o={}){const g=G(),m=mat(o.color||'#c8426e',tex.paint()),lg=mat('#f2e7d6');
    for(const x of[-.55,0,.55])add(g,box(.56,.2,.78),m,x,.4,.05);                         // seat cushions
    add(g,box(1.9,.3,.95),m,0,.22,0);
    for(const x of[-.6,0,.6]){const c=add(g,box(.58,.52,.2),m,x,.72,-.34,-.12);}          // back cushions
    for(const x of[-1,1]){const a=add(g,cyl(.16,.16,.9,16),m,x*1.0,.5,0,Math.PI/2);a.rotation.set(Math.PI/2,0,0);a.scale.set(1,1,1);add(g,box(.2,.5,.95),m,x*.98,.42,0)}
    for(const x of[-.85,.85])for(const z of[-.38,.38])add(g,cyl(.04,.025,.2,8),lg,x,.1,z);
    add(g,box(.5,.4,.14),mat('#e9c86a',tex.stripes(4)),.55,.7,-.12,-.25);return g},
  pool(o={}){const g=G(),w=o.w||3.6,d=o.d||2.6;const deck=tex.tiles(5,5);add(g,box(w+1.4,.08,d+1.4),mat('#e2c590',deck),0,.04);add(g,box(w+.32,.1,d+.32),mat('#f1dfb8'),0,.1);add(g,box(w+.12,.12,d+.12),mat('#2f72b5'),0,.1);
    const wt=add(g,box(w-.1,.12,d-.1),mat(o.color||'#4ab8ec',tex.paint()),0,.13);wt.castShadow=false;
    const rings=[];for(let i=0;i<3;i++){const rg=new THREE.Mesh(new THREE.TorusGeometry(.6,.012,6,40),new THREE.MeshBasicMaterial({color:'#e6f6ff',transparent:true,opacity:.7}));rg.rotation.x=Math.PI/2;rg.position.y=.2;g.add(rg);rings.push(rg)}
    g.userData.tick=t=>rings.forEach((r,i)=>{const p=((t*.5)+i/3)%1;r.scale.setScalar(.4+p*1.6);r.material.opacity=.7*(1-p);r.position.set(o.rx||0,.2,o.rz||0)});return g},
  lamp(){const g=G();add(g,cyl(.05,.09,2.9),mat('#25402f'),0,1.45);add(g,cyl(.14,.1,.12),mat('#25402f'),0,2.95);add(g,sph(.2),mat('#ffd75e',null,{emissive:'#7a5a10'}),0,3.12);add(g,new THREE.ConeGeometry(.26,.2,8),mat('#25402f'),0,3.36);return g},
  bars(o={}){const g=G(),w=o.w||2,h=o.h||2.3,d=o.d||2,m=mat(o.color||'#7b8aa8');const side=(len,px,pz,ry)=>{const s=G();for(let x=-len/2;x<=len/2+.01;x+=.2)add(s,cyl(.028,.028,h,10),m,x,h/2);for(const y of[.08,h*.55,h])add(s,box(len,.07,.07),m,0,y);s.position.set(px,0,pz);s.rotation.y=ry;g.add(s)};
    side(w,0,-d/2,0);side(w,0,d/2,0);side(d,-w/2,0,Math.PI/2);side(d,w/2,0,Math.PI/2);if(o.roof!==false)add(g,box(w+.2,.14,d+.2),mat('#d8d0bc'),0,h+.07);return g},
  rock(o={}){const g=G();add(g,new THREE.DodecahedronGeometry(o.r||.5),mat('#8f9297',tex.paint()),0,(o.r||.5)*.6).scale.y=.7;return g},
  // text: a sign standing in the world
  sign(o={}){const g=G();add(g,cyl(.04,.04,1),mat('#7a5232'),0,.5);add(g,box(1.1,.55,.07),mat('#e3bd80',tex.planks()),0,1.2);const s=label(o.text||'?',{w:1,h:.45});s.position.set(0,1.2,.045);g.add(s);return g},
  // generic composite: parts:[{shape:'box'|'cyl'|'sphere'|'cone'|'torus'|'capsule', size:[...], pos, rot, color, tex}]
  custom(o={}){const g=G();for(const p of o.parts||[]){const s=p.size||[1,1,1];const geo={box:()=>box(...s),cyl:()=>cyl(...s),sphere:()=>sph(s[0]),cone:()=>new THREE.ConeGeometry(s[0],s[1],24),torus:()=>new THREE.TorusGeometry(s[0],s[1],12,40),capsule:()=>cap(s[0],s[1])}[p.shape||'box']();
    add(g,geo,mat(p.color||'#cccccc',p.tex?tex[p.tex]():null),...(p.pos||[0,0,0]),...(p.rot||[0,0,0]))}return g},
  // spinning direction arrow, lies flat
  arrow(o={}){const g=G(),R=o.r||.5,m=new THREE.MeshBasicMaterial({color:o.color||'#ff9a2e'}),dir=o.ccw?-1:1;const s=G();const t=new THREE.Mesh(new THREE.TorusGeometry(R,.045,8,48,4.8),m);s.add(t);
    const a=dir>0?4.8:0;const h=new THREE.Mesh(new THREE.ConeGeometry(.13,.26,14),m);h.position.set(Math.cos(a)*R,Math.sin(a)*R,0);h.rotation.z=a+(dir>0?0:Math.PI);s.add(h);s.rotation.x=-Math.PI/2;g.add(s);g.userData.tick=t2=>{s.rotation.z=t2*2.4*dir};return g},
  cascade(o={}){const g=G(),rk=(c,r,x,y,z)=>add(g,sph(r),mat(c,tex.paint()),x,y,z).scale.set(1,.85,1);
    rk('#8f9297',.85,-1.15,.4,0);rk('#9aa0a6',.7,-1.0,1.0,-.2);rk('#8a8e93',.85,1.15,.4,0);rk('#a1a6ac',.65,1.0,1.0,-.2);rk('#979ca2',.9,0,.95,-.6);
    const ramp=G();ramp.position.set(0,.82,.42);ramp.rotation.x=.85;g.add(ramp);const L=1.75;
    const wm=new THREE.MeshToonMaterial({color:'#6ccdf4',gradientMap:grad});const w=new THREE.Mesh(box(.75,.05,L),wm);w.receiveShadow=true;ramp.add(w);
    const sm=new THREE.MeshBasicMaterial({color:'#e9f9ff'}),st=[];for(let i=0;i<9;i++){const s=new THREE.Mesh(box(.035,.012,.28),sm);s.position.set(((i*37)%9-4)*.075,.035,0);ramp.add(s);st.push(s)}
    const fm=new THREE.MeshBasicMaterial({color:'#f4fcff'}),foam=[];for(let i=0;i<7;i++){const f=new THREE.Mesh(sph(.14),fm);f.position.set((i-3)*.12,.1,1.12+(i%2)*.08);g.add(f);foam.push(f)}
    const pd=add(g,cyl(.9,.9,.03,28),mat('#6ccdf4'),0,.025,1.2);pd.castShadow=false;
    g.userData.tick=t=>{st.forEach((s,i)=>s.position.z=((t*.85+i/9)%1-.5)*(L-.3));foam.forEach((f,i)=>{const p=1+.25*Math.sin(t*6+i*1.7);f.scale.set(p,.55*p,p)})};return g},
  cross(o={}){const g=G(),m=new THREE.MeshBasicMaterial({color:'#e8392f'});for(const r of[.79,-.79]){const b=new THREE.Mesh(box((o.r||.5)*2,.09,.09),m);b.rotation.z=r;g.add(b)}return g},

  // ---------- characters (original design, realistic mannequin proportions ~7.4 heads) ----------
  person(o={}){
    const g=G(),root=G();g.add(root);
    const skin=mat(o.skin||'#f0b690',null,{emissive:o.skin||'#f0b690',emissiveIntensity:.1}),shirt=mat(o.shirt||'#d9482f',o.plaid?tex.plaid(o.shirt,o.plaid):tex.paint()),sleeveM=o.long?shirt:shirt,pants=mat(o.pants||'#2f4f8c',tex.paint()),shoeM=mat(o.shoe||'#34323a'),hairM=mat(o.hair||'#6a4128'),
      ink=new THREE.MeshBasicMaterial({color:'#2a1a14'});
    const tube=(r0,r1,len)=>{const q=new THREE.CylinderGeometry(r0,r1,len,18);q.translate(0,-len/2,0);return q};
    const torso=G();torso.position.y=.93;root.add(torso);
    const tp=new THREE.SplineCurve([[0,0],[.128,0],[.15,.05],[.138,.2],[.125,.32],[.15,.43],[.172,.51],[.17,.57],[.12,.615],[.06,.64],[0,.65]].map(([r,y])=>new THREE.Vector2(r,y))).getPoints(36);
    const tor=add(torso,new THREE.LatheGeometry(tp,30),shirt,0,0,0);tor.scale.set(1.18,1,.64);add(root,sph(.14),pants,0,.93,0).scale.set(1,.6,.7);
    add(torso,sph(.2),shirt,0,.53).scale.set(.93,.26,.5);                 // shoulder line
    add(torso,cyl(.045,.052,.12),skin,0,.64);
    add(torso,new THREE.TorusGeometry(.052,.012,8,20),shirt,0,.62,0,Math.PI/2);
    const belt=mat(o.belt||'#3a2a20');add(torso,new THREE.TorusGeometry(.137,.017,8,36),belt,0,.012,0,Math.PI/2).scale.set(1.17,.66,1);
    add(torso,box(.045,.035,.016),mat('#e8c55a'),0,.012,.097);
    for(const x of[-1,1])add(torso,box(.05,.014,.05),mat(o.collar||'#f4efe2'),x*.038,.612,.052,.35,x*.5,x*-.35);
    if(o.apron){const ap=mat(o.apron,tex.paint()),panel=(r,y0,y1,arc)=>{const q=new THREE.CylinderGeometry(r,r*1.04,y1-y0,24,1,true,-arc/2,arc);const m=add(torso,q,ap,0,(y0+y1)/2,0);m.material.side=THREE.DoubleSide;m.scale.set(1.2,1,.74);return m};
      panel(.162,-.3,.2,2.3);panel(.158,.2,.43,1.25);
      for(const x of[-1,1])add(torso,box(.022,.24,.012),ap,x*.085,.52,.098,-.22,0,x*-.12);
      add(torso,box(.13,.085,.014),mat('#f4efe2'),0,-.07,.123)}
    const eyes=[],brows=[];const head=G();head.position.set(0,.77,.012);torso.add(head);
    const A=.092,B=.125,C=.105;add(head,sph(1),skin).scale.set(A,B,C);
    const onF=(x,y)=>C*Math.sqrt(Math.max(.05,1-(x/A)**2-(y/B)**2));
    for(const x of[-.036,.036]){const e=new THREE.Mesh(sph(1),ink);e.scale.set(.0085,.012,.004);e.position.set(x,.018,onF(x,.018)+.001);head.add(e);eyes.push(e);
      const br=new THREE.Mesh(box(.03,.006,.004),new THREE.MeshBasicMaterial({color:o.hair?'#2a1a14':'#4a2c1a'}));br.position.set(x,.052,onF(x,.052)+.001);br.rotation.z=x>0?-.12:.12;head.add(br);brows.push(br)}
    const nose=add(head,sph(1),mat(o.skin||'#e9a47c'),0,-.012,onF(0,-.012)+.006);nose.scale.set(.014,.024,.02);nose.userData.noInk=true;
    // mouth: a curved line (smile / frown) plus an oval that opens for surprise
    const lip=new THREE.MeshBasicMaterial({color:'#5a2a22',side:THREE.DoubleSide});
    const mouth=G();mouth.position.set(0,-.062,onF(0,-.062)+.003);head.add(mouth);
    const smile=new THREE.Mesh(new THREE.TorusGeometry(.028,.0033,6,18,2.0),lip);smile.rotation.z=-Math.PI/2-1.0;smile.position.y=.028;mouth.add(smile);
    const gape=new THREE.Mesh(sph(1),lip);gape.scale.set(.014,.019,.004);gape.visible=false;mouth.add(gape);
    for(const x of[-1,1])add(head,sph(1),skin,x*A*1.0,-.008,-.004).scale.set(.012,.026,.018);
    // hair: one shell with a shaped hairline (high at the forehead, low at the nape), so it has a single clean outline
    const hg=new THREE.SphereGeometry(1,64,40),hp=hg.attributes.position;
    const line=[[0,.6],[.7,.5],[1.15,.3],[1.6,.12],[2.2,-.3],[3.1416,-.45]];
    for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);const az=Math.abs(Math.atan2(x,z));
      let j=1;while(j<line.length-1&&az>line[j][0])j++;const[a0,y0]=line[j-1],[a1,y1]=line[j];
      const edge=y0+(y1-y0)*Math.min(1,(az-a0)/(a1-a0))+(z>0?x*.14:0); // swept fringe
      let k=1+.07*Math.max(0,y)*Math.max(0,z+.3);
      if(y<edge){const r=Math.hypot(x,z)||1e-6,q=Math.sqrt(Math.max(0,1-edge*edge))/r;x*=q;z*=q;y=edge;k=.93}
      hp.setXYZ(i,x*k,y*k,z*k)}
    hg.computeVertexNormals();add(head,hg,hairM,0,.006,-.004).scale.set(A*1.1,B*1.1,C*1.13);
    if(o.cap){add(head,new THREE.SphereGeometry(1,22,12,0,Math.PI*2,0,1.45),mat(o.cap),0,.03,0).scale.set(A*1.12,B*1.0,C*1.12);add(head,cyl(.1,.1,.012,20),mat(o.cap),0,.056,.09).scale.z=1.35}
    if(o.helmet){add(head,new THREE.SphereGeometry(1,22,12,0,Math.PI*2,0,1.5),mat(o.helmet),0,.025,0).scale.set(A*1.14,B*1.08,C*1.14);add(head,cyl(.115,.115,.012,24),mat(o.helmet),0,.046,.02).scale.z=1.2}
    const mkArm=side=>{const sh=G();sh.position.set(side*.215,.56,0);torso.add(sh);
      add(sh,sph(.05),shirt);add(sh,tube(.05,.046,o.long?.3:.17),shirt);if(!o.long)add(sh,tube(.043,.04,.3),skin,0,0,0);
      const el=G();el.position.y=-.3;sh.add(el);add(el,sph(.04),o.long?shirt:skin);add(el,tube(.04,.032,.27),o.long?shirt:skin);
      const wr=G();wr.position.y=-.27;el.add(wr);const finger=(r,len,x,y,z,rz=0)=>{const fm=add(wr,cap(r,len),skin,x,y,z,0,0,rz);fm.userData.noInk=true;
        const hull=add(wr,cap(r+.0042,len),inkHull,x,y,z,0,0,rz);hull.userData.noInk=true;hull.castShadow=false};
      finger(.032,.035,0,-.04,0);
      [-.027,-.009,.009,.027].forEach((fx,i)=>finger(.0105,.042+(i%3?.01:0),fx,-.098,.004));
      finger(.012,.032,side*-.042,-.056,.008,side*.75);
      return{sh,el,wr}};
    const arms=[mkArm(-1),mkArm(1)];
    const mkLeg=side=>{const hp=G();hp.position.set(side*.088,.93,0);root.add(hp);
      add(hp,sph(.09),pants);add(hp,tube(.092,.07,.46),pants);
      const kn=G();kn.position.y=-.46;hp.add(kn);add(kn,sph(.07),pants);add(kn,tube(.07,.052,.42),pants);
      const an=G();an.position.y=-.42;kn.add(an);add(an,sph(1),shoeM,0,-.035,.05).scale.set(.058,.048,.13);add(an,box(.105,.02,.27),mat('#d8d8d2'),0,-.075,.055);
      return{hp,kn,an}};
    const legs=[mkLeg(-1),mkLeg(1)];
    if(o.backpack){const bp=G();bp.position.set(0,.3,-.13);torso.add(bp);add(bp,box(.28,.38,.14),mat(o.backpack),0,0,0);for(const x of[-.11,.11])add(torso,box(.04,.5,.03),mat('#2a2f36'),x,.34,.11).rotation.x=.04}
    g.userData.stride=2.3;
    const tools={};{const w=arms[0].wr,mk=(n)=>{const t=G();t.position.set(0,-.07,.02);t.visible=false;w.add(t);tools[n]=t;return t},metal=mat('#c3cad3'),black=mat('#2a2d33');
      const d=mk('drill');add(d,box(.07,.13,.07),mat('#e8a13a'),0,0,0);add(d,cyl(.012,.012,.14,8),metal,0,-.13,0);add(d,box(.05,.06,.11),black,0,.04,-.07);
      const to=mk('weld');add(to,cyl(.024,.024,.14,10),black,0,0,0);add(to,cyl(.009,.012,.14,8),metal,0,-.12,0);add(to,sph(.017),mat('#ffd23f',null,{emissive:'#ffb000',emissiveIntensity:1}),0,-.2,0);
      const sw=mk('saw');add(sw,box(.02,.34,.07),metal,0,-.18,0);add(sw,box(.04,.1,.09),mat('#d9482f'),0,0,0)}
    // grip([rightHandWorld|null, leftHandWorld|null], [w0, w1]): IK the arms onto points, over whatever pose is active.
    g.userData.grip=(targets,weights)=>{
      const L1=.3,L2=.31,down=new THREE.Vector3(0,-1,0),used=targets.map((p,i)=>p&&weights[i]>0?i:-1).filter(i=>i>=0);
      if(!used.length)return;
      const w=Math.max(...used.map(i=>weights[i]));g.updateMatrixWorld(true);
      const local=i=>g.worldToLocal(targets[i].clone());
      const low=Math.min(...used.map(i=>local(i).y)),squat=Math.min(1,Math.max(0,(.8-low)/.55))*w; // bend the knees for low things
      if(squat>0){legs.forEach(l=>{l.hp.rotation.x+=-1.4*squat;l.kn.rotation.x+=2.1*squat;l.an.rotation.x+=-.7*squat});root.position.y-=.45*squat}
      const base=torso.rotation.x,far=()=>{g.updateMatrixWorld(true);return used.some(i=>torso.worldToLocal(targets[i].clone()).distanceTo(arms[i].sh.position)>(L1+L2)*.93)};
      for(let lean=0;lean<=.85&&far();lean+=.05)torso.rotation.x=base+lean*w;
      g.updateMatrixWorld(true);
      for(const i of used){const a=arms[i],side=i?1:-1,T=torso.worldToLocal(targets[i].clone()),v=T.clone().sub(a.sh.position);
        const d=Math.min(L1+L2-.002,Math.max(.08,v.length())),dir=v.normalize(),pole=new THREE.Vector3(side*.8,-1,-.3);
        pole.addScaledVector(dir,-pole.dot(dir)).normalize();
        const alpha=Math.acos(Math.min(1,Math.max(-1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
        const u=dir.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(pole,Math.sin(alpha));
        const qs=new THREE.Quaternion().setFromUnitVectors(down,u),elbow=a.sh.position.clone().addScaledVector(u,L1);
        const fore=T.clone().sub(elbow).normalize().applyQuaternion(qs.clone().invert());
        a.sh.quaternion.slerp(qs,weights[i]);a.el.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(down,fore),weights[i]);a.wr.quaternion.identity()}
    };
    // m: {land 0..1, anti 0..1, air 0..1, hop 0..1, speed, phase, seed, moving} added on top of the current pose
    g.userData.head=head;head.traverse(x=>{x.receiveShadow=false}); // faces stay clean: no hat or hair shadow across them
    g.userData.motion=(m,t)=>{
      const bend=Math.max(m.land,m.anti*.75);
      if(bend>0){legs.forEach(l=>{l.hp.rotation.x-=1.05*bend;l.kn.rotation.x+=1.75*bend;l.an.rotation.x-=.7*bend});root.position.y-=.3*bend;torso.rotation.x+=.34*bend;head.rotation.x-=.18*bend;
        arms.forEach((a,i)=>{a.sh.rotation.x-=(m.land*.95-m.anti*.55);a.el.rotation.x-=.3*bend;a.sh.rotation.z+=(i?1:-1)*.12*bend})}
      if(m.air>0){legs.forEach((l,i)=>{l.hp.rotation.x-=(i?.75:.45)*m.air;l.kn.rotation.x+=1.1*m.air});arms.forEach((a,i)=>{a.sh.rotation.z+=(i?1:-1)*.7*m.air;a.sh.rotation.x-=.5*m.air})}
      if(m.hop>0){arms.forEach((a,i)=>{a.sh.rotation.z+=(i?1:-1)*.4*m.hop});head.rotation.x-=.16*m.hop}
      if(m.glide){const s=Math.min(1,m.speed/.8),q=Math.sin(m.phase),c=Math.cos(m.phase); // travelling in a non-walk pose: still take steps
        legs.forEach((l,i)=>{const w=i?-q:q,sw=Math.max(0,(i?-c:c));l.hp.rotation.x=l.hp.rotation.x*(1-s)-w*.55*s;l.kn.rotation.x=l.kn.rotation.x*(1-s)+(.08+sw*.9)*s;l.an.rotation.x=l.an.rotation.x*(1-s)+w*.18*s})}
      if(m.moving){const s=Math.min(1,m.speed/1.2),q=Math.sin(m.phase);torso.rotation.y+=q*.11*s;head.rotation.y-=q*.08*s;torso.rotation.x+=.07*s;root.position.y+=(Math.abs(Math.cos(m.phase))-.6)*.045*s}
      else{const o=m.seed*2.4; // a held pose never freezes: breathing, weight shift, small glances
        torso.rotation.x+=Math.sin(t*2.2+o)*.018;torso.rotation.z+=Math.sin(t*.93+o)*.022;root.position.x+=Math.sin(t*.93+o)*.014;
        head.rotation.y+=Math.sin(t*.71+o)*Math.sin(t*.29+o*2)*.2;head.rotation.x+=Math.sin(t*1.37+o)*.03;
        arms.forEach((a,i)=>{a.sh.rotation.z+=Math.sin(t*2.2+o+i*1.7)*.022;a.el.rotation.x+=Math.sin(t*1.6+o+i*2.6)*.045})}
    };
    g.userData.pose=(anim,t,ph=0,sp=0,face='neutral')=>{
      for(const k in tools)tools[k].visible=k===anim;
      if((anim==='walk'||anim==='run')&&sp<.06)anim='idle';
      // [brow tilt, brow height, smile curve (negative = frown), open mouth, eye height]
      const F={neutral:[.12,.052,.45,0,1],happy:[.02,.058,1.15,0,1],sad:[-.3,.05,-.8,0,1],angry:[.45,.045,-.55,0,.9],shocked:[.05,.07,0,1,1.35],sleep:[.05,.05,.2,0,.08]}[face]||[.12,.052,.45,0,1];
      brows.forEach((br,i)=>{br.rotation.z=(i?-1:1)*F[0];br.position.y=F[1]});smile.visible=!F[3];gape.visible=!!F[3];smile.scale.y=F[2]||.01;
      const sw=Math.sin(t*7.5),b=Math.sin(t*2.2),bt=(t+.7)%3.4,bl=bt<.12?Math.sin(bt/.12*Math.PI):0;
      eyes.forEach(e=>e.scale.y=.012*F[4]*(1-.93*bl));
      for(const a of arms){a.sh.rotation.set(0,0,0);a.el.rotation.set(0,0,0);a.wr.rotation.set(-.12,0,0)}
      for(const l of legs){l.hp.rotation.set(0,0,0);l.kn.rotation.set(0,0,0);l.an.rotation.set(0,0,0)}
      root.position.set(0,0,0);root.rotation.set(0,0,0);torso.rotation.set(0,0,0);torso.scale.set(1,1+b*.008,1);head.rotation.set(0,0,0);
      arms[0].sh.rotation.z=-.07;arms[1].sh.rotation.z=.07;arms[0].el.rotation.x=arms[1].el.rotation.x=-.12;
      if(anim==='walk'||anim==='run'){const k=(anim==='run'?1.45:1)*Math.min(1,sp/.8),q=Math.sin(ph),c=Math.cos(ph);
        legs.forEach((l,i)=>{const d=i?1:-1;l.hp.rotation.x=-q*d*.4*k;l.kn.rotation.x=(Math.max(0,c*d)*1.0+.05)*k;l.an.rotation.x=-(l.hp.rotation.x+l.kn.rotation.x)*.55});
        arms.forEach((a,i)=>{const s=i?1:-1;a.sh.rotation.x=q*s*.38*k;a.el.rotation.x=-.25-Math.max(0,-q*s)*.55*k});
        root.position.y=(1-Math.abs(q))*.032*k-.008;root.position.x=q*.012;root.rotation.y=-q*.09*k;torso.rotation.y=q*.13*k;torso.rotation.x=anim==='run'?.2:.04;head.rotation.y=-q*.05;head.rotation.x=-torso.rotation.x*.6}
      else if(anim==='wave'){arms[1].sh.rotation.z=2.5;arms[1].el.rotation.z=.5+sw*.45;torso.rotation.z=-.03;head.rotation.z=.05}
      else if(anim==='cheer'){const j=Math.abs(sw);arms[0].sh.rotation.z=-2.75-j*.1;arms[1].sh.rotation.z=2.75+j*.1;root.position.y=j*.09;legs.forEach(l=>{l.kn.rotation.x=(1-j)*.2;l.an.rotation.x=-.05})}
      else if(anim==='panic'){arms.forEach((a,i)=>{a.sh.rotation.z=(i?1:-1)*2.3;a.el.rotation.z=(i?1:-1)*(.7+sw*.25)});head.rotation.y=Math.sin(t*9)*.28;root.position.y=Math.abs(Math.sin(t*9))*.02;torso.rotation.x=-.08}
      else if(anim==='think'){arms[1].sh.rotation.x=-.9;arms[1].el.rotation.x=-2.2;arms[0].sh.rotation.x=-.5;arms[0].el.rotation.x=-1.6;head.rotation.z=.1;head.rotation.x=.06;root.position.x=Math.sin(t*.7)*.01}
      else if(anim==='point'){arms[1].sh.rotation.x=-1.5;arms[1].el.rotation.x=-.05;arms[1].wr.rotation.x=0;torso.rotation.y=-.15;head.rotation.y=.12}
      else if(anim==='hold'){arms.forEach(a=>{a.sh.rotation.x=-.75;a.el.rotation.x=-1.0})}
      else if(anim==='sit'){legs.forEach(l=>{l.hp.rotation.x=-1.52;l.kn.rotation.x=1.52;l.an.rotation.x=-.1});root.position.y=-.46;torso.rotation.x=.05;arms.forEach(a=>{a.sh.rotation.x=-.5;a.el.rotation.x=-.9})}
      else if(anim==='drill'||anim==='weld'||anim==='saw'){g.updateMatrixWorld(true);const W=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
        const j=anim==='saw'?Math.sin(t*13)*.11:Math.sin(t*41)*.008;
        g.userData.grip([W(-.09,1.04+j*.2,.42+j),W(.13,.98,.36)],[1,1]);head.rotation.x=.3;torso.rotation.x+=.12}
      else if(anim==='push'){g.updateMatrixWorld(true);const W=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
        if(sp>.06){const q=Math.sin(ph);legs.forEach((l,i)=>{const s=i?-q:q;l.hp.rotation.x=-s*.55;l.kn.rotation.x=.15+Math.max(0,(i?-1:1)*Math.cos(ph))*.8})}
        torso.rotation.x=.34;g.userData.grip([W(-.17,1.0,.5),W(.17,1.0,.5)],[1,1]);head.rotation.x=-.18}
      else if(anim==='faceCover'||anim==='handsHips'){g.updateMatrixWorld(true);const W=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
        if(anim==='faceCover'){g.userData.grip([W(-.075,1.66,.15),W(.075,1.66,.15)],[1,1]);head.rotation.x=.22;head.rotation.y=Math.sin(t*9)*.09;torso.rotation.x=.1}
        else{g.userData.grip([W(-.2,1.02,.06),W(.2,1.02,.06)],[1,1]);torso.rotation.x=-.06;head.rotation.x=-.08;head.rotation.y=Math.sin(t*2)*.14}}
      else if(anim==='footItch'){const q=Math.sin(t*15);legs[0].hp.rotation.x=-.85;legs[0].kn.rotation.x=1.55+q*.16;legs[0].an.rotation.x=q*.3;torso.rotation.x=.2;torso.rotation.z=-.05;head.rotation.x=.48;arms.forEach((a,i)=>{a.sh.rotation.z=(i?1:-1)*.42})}
      else if(anim==='confused'){head.rotation.x=-.34;head.rotation.z=.19+Math.sin(t*2.2)*.05;head.rotation.y=Math.sin(t*1.1)*.12;arms.forEach((a,i)=>{a.sh.rotation.z=(i?1:-1)*.2;a.el.rotation.x=-.12})}
      else if(anim==='sit'){legs.forEach((l,i)=>{l.hp.rotation.x=-1.52;l.kn.rotation.x=1.5+Math.sin(t*2.4+i*2)*.14;l.an.rotation.x=0});root.position.y=-.44;arms.forEach(a=>{a.sh.rotation.x=-.45;a.el.rotation.x=-.75});head.rotation.y=Math.sin(t*.9)*.2}
      else if(anim==='slap'||anim==='scratch'||anim==='scrub'){
        g.updateMatrixWorld(true);const W=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
        if(anim==='slap'){const k=(t*1.7)%1,open=k<.62?.26*Math.sin(Math.min(1,k/.45)*Math.PI/2):.26*Math.max(0,1-(k-.62)/.1);
          g.userData.grip([W(-.035-open,1.42,.4),W(.035+open,1.42,.4)],[1,1]);head.rotation.x=.08}
        else if(anim==='scratch'){g.userData.grip([W(-.13,1.7+Math.sin(t*17)*.025,.04),null],[1,0]);head.rotation.z=-.14;head.rotation.y=.12}
        else{const a=t*9;g.userData.grip([W(-.14+Math.cos(a)*.08,.5+Math.sin(a)*.05,.42),W(.14+Math.cos(a)*.08,.5+Math.sin(a)*.05,.42)],[1,1]);head.rotation.x=.25}}
      else if(anim==='crossArms'){arms.forEach((a,i)=>{const s=i?1:-1;a.sh.rotation.x=-.42-i*.05;a.sh.rotation.z=s*.1;a.el.rotation.set(-.35,0,-s*1.62)});head.rotation.x=.06}
      else if(anim==='handsHead'){arms.forEach((a,i)=>{const s=i?1:-1;a.sh.rotation.set(-.2,0,s*2.5);a.el.rotation.set(-.15,0,s*2.1)});head.rotation.x=.12;head.rotation.y=Math.sin(t*3)*.08}
      else if(anim==='lookUp'){head.rotation.x=-.52;torso.rotation.x=-.07;head.rotation.y=Math.sin(t*1.3)*.1}
      else if(anim==='lie'){root.rotation.x=-Math.PI/2;root.position.set(0,.13,.85);torso.scale.set(1,1+b*.02,1)}
      else if(anim==='crouch'){legs.forEach(l=>{l.hp.rotation.x=-1.5;l.kn.rotation.x=2.25;l.an.rotation.x=-.75});root.position.y=-.48;torso.rotation.x=.45;head.rotation.x=-.3;arms.forEach(a=>{a.sh.rotation.x=-.9;a.el.rotation.x=-.6+sw*.05})}
      else if(anim==='reach'){arms.forEach((a,i)=>{a.sh.rotation.x=-2.55+Math.sin(t*4+i*2)*.12;a.el.rotation.x=-.1});head.rotation.x=-.4;root.position.y=Math.abs(Math.sin(t*4))*.02}
      else if(anim==='phone'){arms[1].sh.rotation.x=-.75;arms[1].el.rotation.x=-1.55;head.rotation.x=.32;arms[0].el.rotation.x=-.2}
      else if(anim==='work'){arms.forEach((a,i)=>{a.sh.rotation.x=-.85+Math.sin(t*9+i*3.14)*.3;a.el.rotation.x=-.9});torso.rotation.x=.24;head.rotation.x=.2}
      else if(anim==='shiver'){arms.forEach((a,i)=>{const s=i?1:-1;a.sh.rotation.x=-.5;a.el.rotation.set(-.4,0,-s*1.5)});root.position.x=Math.sin(t*46)*.008;torso.rotation.x=.12;head.rotation.z=Math.sin(t*41)*.03}
      else{root.position.y=b*.006;root.position.x=Math.sin(t*.7)*.012;torso.rotation.z=Math.sin(t*.7)*.015;torso.rotation.y=Math.sin(t*.45)*.04;head.rotation.y=Math.sin(t*.9)*.1+Math.sin(t*.31)*.08;head.rotation.x=Math.sin(t*.6)*.03;arms.forEach((a,i)=>{a.sh.rotation.x=Math.sin(t*1.6+i)*.03;a.el.rotation.x=-.14+Math.sin(t*1.6+i)*.02});legs[0].hp.rotation.z=.02;legs[1].hp.rotation.z=-.02}
    };g.userData.pose('idle',0);return g},

  // ---------- animals: tiger | dog | cat (kind), cub:true for a small head-heavy baby ----------
  animal(o={}){
    const kind=o.kind||'tiger',cub=!!o.cub,S=o.scale||1;
    const P={tiger:{c:'#f08a2c',belly:'#f7ecd6',snout:.1,ear:'round',tail:.7,len:.6,h:.58},dog:{c:'#a4552f',belly:'#d7a073',snout:.12,ear:'flop',tail:.4,len:.5,h:.46},cat:{c:o.color||'#c9ccd1',belly:'#f4f1ea',snout:.06,ear:'point',tail:.55,len:.38,h:.4}}[kind];
    const col=o.color||P.c;
    const bodyTex=kind==='tiger'?tex.tigerBody():null;
    const g=G(),root=G();g.add(root);
    const prof=new THREE.SplineCurve([[0,-.78],[.08,-.74],[.17,-.62],[.215,-.42],[.19,-.18],[.175,0],[.2,.2],[.25,.42],[.235,.6],[.18,.76],[.14,.88],[.115,.93],[.07,.97],[0,.99]].map(([r,y])=>new THREE.Vector2(r,y))).getPoints(44);
    const body=new THREE.Mesh(new THREE.LatheGeometry(prof,30),bodyTex?new THREE.MeshToonMaterial({color:'#fff',map:bodyTex,gradientMap:grad}):mat(col,tex.paint()));
    body.scale.set(.9,P.len/.7,1);body.rotation.x=Math.PI/2;body.position.set(0,P.h+.12,-.06);body.castShadow=body.receiveShadow=true;root.add(body);
    for(const x of[-1,1]){const hn=add(root,sph(1),mat(col,tex.paint()),x*.13,P.h+.08,-P.len*.55);hn.scale.set(.1,.17,.2)}
    if(kind!=='tiger'){const bl=add(root,sph(1),mat(P.belly),0,P.h+.0,.05);bl.scale.set(.15,.1,P.len*.6)}
    const skinM=bodyTex?new THREE.MeshToonMaterial({color:'#fff',map:tex.tigerLeg(),gradientMap:grad}):mat(col);
    const legs=[[-.12,P.len*.62,1],[.12,P.len*.62,1],[-.11,-P.len*.58,0],[.11,-P.len*.58,0]].map(([x,z])=>{
      const hp=G();hp.position.set(x,P.h+.1,z);root.add(hp);
      const up=new THREE.CylinderGeometry(.075,.05,P.h*.58,14);up.translate(0,-P.h*.27,0);const u=new THREE.Mesh(up,skinM);u.castShadow=true;hp.add(u);
      const kn=G();kn.position.y=-P.h*.52;hp.add(kn);const lo=new THREE.CylinderGeometry(.045,.038,P.h*.5,12);lo.translate(0,-P.h*.24,0);const l=new THREE.Mesh(lo,mat(col));l.castShadow=true;kn.add(l);
      add(kn,sph(1),mat(P.belly),0,-P.h*.49,.025).scale.set(.07,.05,.1);return{hp,kn}});
    const eyeM=[];const head=G();head.position.set(0,P.h+.27,P.len+.1);root.add(head);const hs=cub?1.18:1;head.scale.setScalar(hs);
    const nk=add(root,sph(1),mat(col,tex.paint()),0,P.h+.21,P.len*.8);nk.scale.set(.16,.18,.24);nk.rotation.x=-.5;
    add(head,sph(1),mat(col,tex.paint())).scale.set(.115,.1,.145);
    const sn=add(head,sph(1),mat(P.belly),0,-.035,.13);sn.scale.set(.058,.045,P.snout);
    for(const x of[-1,1]){add(head,sph(1),mat(P.belly),x*.085,-.04,.07).scale.set(.035,.042,.055);const e=add(head,sph(1),new THREE.MeshBasicMaterial({color:'#e8c43a'}),x*.06,.03,.115);e.scale.set(.021,.017,.01);const p=add(head,sph(1),new THREE.MeshBasicMaterial({color:'#1b1210'}),x*.06,.03,.123);p.scale.set(.01,.012,.005)}
    add(head,sph(1),new THREE.MeshBasicMaterial({color:kind==='tiger'?'#e07a86':'#2a1c18'}),0,-.005,.13+P.snout*.9).scale.set(.022,.016,.016);
    for(const x of[-1,1]){
      if(P.ear==='flop'){const e=add(head,sph(1),mat('#7d3d22'),x*.125,.0,-.02,0,0,x*.4);e.scale.set(.03,.09,.065);e.position.y=-.03}
      else if(P.ear==='point'){const e=add(head,new THREE.ConeGeometry(.055,.11,4),mat(col),x*.09,.13,-.01,0,0,-x*.25)}
      else{add(head,sph(1),mat(col),x*.08,.092,-.03).scale.set(.04,.04,.02);add(head,sph(1),mat('#2a1c18'),x*.08,.092,-.018).scale.set(.024,.024,.01)}}
    head.traverse(m=>{if(m.isMesh&&m.material.color&&['e8c43a','1b1210'].includes(m.material.color.getHexString()))eyeM.push([m,m.scale.y])});
    const jaw=G();jaw.position.set(0,-.045,.05);head.add(jaw);add(jaw,sph(1),mat(P.belly),0,-.02,.08).scale.set(.045,.022,P.snout*.85);
    add(jaw,sph(1),new THREE.MeshBasicMaterial({color:'#c94a5c'}),0,.004,.08).scale.set(.038,.01,P.snout*.7);
    add(head,sph(1),new THREE.MeshBasicMaterial({color:'#b83e52'}),0,-.052,.1).scale.set(.036,.006,.07);
    if(kind==='tiger'){const dk=mat('#1d1512');for(const x of[-.03,0,.03]){const f=add(head,box(.012,.045,.004),dk,x,.064,.11);f.rotation.x=-.85}
      for(const x of[-1,1])for(let k=0;k<3;k++){const f=add(head,box(.045,.01,.004),dk,x*.106,.03-k*.03,.06,0,x*.9,x*(.2-k*.2))}}
    if(kind==='dog'){const c=add(root,new THREE.TorusGeometry(.11,.018,8,20),mat('#2aa6a0'),0,P.h+.22,P.len*.82,Math.PI/2.4)}
    const tail=G();tail.position.set(0,P.h+.2,-P.len);root.add(tail);const segs=[];let prev=tail;
    for(let i=0;i<5;i++){const sg=G();sg.position.z=i?-.0:0;const m=add(sg,cap(.038-i*.004,P.tail/5),kind==='tiger'&&i%2?mat('#201512'):mat(col),0,0,-P.tail/10,Math.PI/2);if(i){sg.position.z=-P.tail/5}prev.add(sg);segs.push(sg);prev=sg}
    const wake=[];for(let i=0;i<3;i++){const rg=new THREE.Mesh(new THREE.TorusGeometry(.5,.014,6,40),new THREE.MeshBasicMaterial({color:'#eefaff',transparent:true,opacity:.8}));rg.rotation.x=Math.PI/2;rg.scale.set(1,1.9,1);rg.position.set(0,o.water??.45,.35);rg.visible=false;g.add(rg);wake.push(rg)}
    g.scale.setScalar(S*(cub?.55:1)*(o.size||1));
    g.userData.stride=2*Math.PI*.4*(P.h+.1)*S*(cub?.55:1)*(o.size||1);
    g.userData.pose=(anim,t,ph=0,sp=0)=>{
      if((anim==='walk'||anim==='run')&&sp<.06)anim='idle';
      root.position.set(0,0,0);root.rotation.set(0,0,0);head.rotation.set(0,0,0);jaw.rotation.x=0;head.position.set(0,P.h+.27,P.len+.1);
      const bt=(t+1.3)%3.9,bl=bt<.14?Math.sin(bt/.14*Math.PI):0;eyeM.forEach(([m,s0])=>m.scale.y=s0*(1-.9*bl));
      const q=Math.sin(ph),c=Math.cos(ph),run=anim==='run';
      legs.forEach((l,i)=>{l.hp.rotation.set(0,0,0);l.kn.rotation.set(0,0,0);
        if(anim==='walk'||anim==='run'){const s=(i===0||i===3)?1:-1,A=run?.55:.4;l.hp.rotation.x=-s*q*A;l.kn.rotation.x=(Math.max(0,c*s)*.9+.05)*(run?1.3:1)}
        else if(anim==='swim'){const s=(i===0||i===3)?1:-1;l.hp.rotation.x=Math.sin(t*6)*s*.5;l.kn.rotation.x=Math.max(0,-Math.sin(t*6)*s)*.8}});
      segs.forEach((s,i)=>{s.rotation.y=Math.sin(t*(anim==='idle'?2:5)-i*.7)*.25;s.rotation.x=i===0?-.5:.1});
      const inW=anim==='swim'||anim==='float'||anim==='yawn';wake.forEach((r,i)=>{r.visible=inW;if(inW){const p=((t*.55)+i/3)%1;r.scale.set(.8+p*.7,(.8+p*.7)*1.9,1);r.material.opacity=.8*(1-p)}});
      if(anim==='walk'||anim==='run'){root.position.y=(1-Math.abs(Math.sin(ph*2)))*.03;root.rotation.z=q*.03;root.rotation.y=q*.04;head.rotation.x=.08+Math.sin(ph*2)*.03;head.rotation.y=-q*.05;segs.forEach((s,i)=>s.rotation.y=Math.sin(ph-i*.8)*.3)}
      else if(anim==='jump'){root.position.y=Math.abs(Math.sin(t*4))*.5;legs.forEach((l,i)=>{l.hp.rotation.x=i<2?-.9:.9})}
      else if(anim==='yawn'){const op=(Math.sin(t*2.4-1.2)+1)/2;root.position.y=-.36+Math.sin(t*1.4)*.02;head.position.y+=.1;head.rotation.x=-.18-.35*op;jaw.rotation.x=.8*op}
      else if(anim==='float'){root.position.y=-.36+Math.sin(t*1.4)*.02;head.position.y+=.1;head.rotation.x=-.2;segs.forEach((s,i)=>s.rotation.y=Math.sin(t*1.5-i*.8)*.4)}
      else if(anim==='swim'){root.position.y=-.38+Math.sin(t*3)*.02;root.rotation.z=Math.sin(t*3)*.05;head.position.y+=.08;head.rotation.x=-.15+Math.sin(t*3)*.04;head.rotation.y=Math.sin(t*1.5)*.12}
      else if(anim==='lie'){root.position.y=-.2;legs.forEach((l,i)=>{l.hp.rotation.x=i<2?-1.2:1.2;l.kn.rotation.x=i<2?2:-2});head.position.y-=.05}
      else if(anim==='sit'){root.rotation.x=-.5;root.position.y=.12;legs.slice(0,2).forEach(l=>l.hp.rotation.x=.5)}
      else if(anim==='roll'){root.rotation.z=t*3;root.position.y=.3}
      else{const br=Math.sin(t*2.1);root.position.y=br*.004;body.scale.y=(P.len/.7)*(1+br*.006);head.rotation.y=Math.sin(t*1.3)*.25;head.rotation.x=Math.sin(t*.9)*.06;legs.forEach((l,i)=>{l.hp.rotation.x=i>1?.05:-.03})}
    };g.userData.pose('idle',0);return g},
};
props.critter=o=>props.animal({kind:'tiger',...o});

// ---------- sets ----------
function put(s,name,o,x,y,z,ry=0){const g=props[name](o);g.position.set(x,y,z);g.rotation.y=ry;s.add(g);return g}
function ground(s,color,map){const p=add(s,new THREE.PlaneGeometry(90,90),mat(color,map),0,0,0,-Math.PI/2);p.castShadow=false}
function tufts(s,n=520,area=[24,18],cz=-1){const r=rng(9),geo=[];const parts=[];for(let i=0;i<5;i++){const c=new THREE.ConeGeometry(.014,.22+(i%2)*.08,3);c.translate(0,.15,0);c.rotateZ((i-2)*.22);c.rotateY(i*1.3);parts.push(c)}
  const pos=[],idx=[];let off=0;for(const c of parts){const p=c.attributes.position;for(let i=0;i<p.count;i++)pos.push(p.getX(i),p.getY(i),p.getZ(i));for(const i of c.index.array)idx.push(i+off);off+=p.count}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setIndex(idx);
  const m=new THREE.InstancedMesh(gg,new THREE.MeshBasicMaterial({color:'#3f8f3a'}),n),d=new THREE.Object3D();
  for(let i=0;i<n;i++){d.position.set((r()-.5)*area[0],0,cz+(r()-.5)*area[1]);d.rotation.set(0,r()*6,0);d.scale.setScalar(.6+r()*.7);d.updateMatrix();m.setMatrixAt(i,d.matrix)}s.add(m)}
const skyline=s=>{[[-9,9,-22],[3,11,-26],[12,8,-20]].forEach(a=>put(s,'cloud',{},...a))};
export const sets={
  yard(s){ground(s,'#97d466',tex.grass());tufts(s);skyline(s);put(s,'fence',{len:30},0,0,-7);[[-8,'#e8b54a','#6d5a80'],[0,'#d9806a','#46597a'],[8,'#a987c4','#9c4a3c']].forEach(([x,c,r])=>put(s,'house',{color:c,roof:r},x,0,-11));[[-5,-8.5],[4.5,-8.2],[10,-5]].forEach(([x,z],i)=>put(s,'tree',{seed:i+2},x,0,z));put(s,'bush',{r:.7},-3.6,0,-6.2);put(s,'bush',{r:.7},6,0,-6.3)},
  park(s){ground(s,'#8dcc5c',tex.grass());tufts(s);skyline(s);put(s,'hill',{color:'#d9b576',w:14,h:6,d:5},-6,-.2,-19);put(s,'hill',{color:'#a8cfb2',w:12,h:7,d:5},7,-.2,-22);put(s,'hill',{color:'#7f9bd0',w:18,h:8,d:6},0,-.2,-28);
    [[-14,-33],[13,-35]].forEach(([x,z])=>{add(s,new THREE.ConeGeometry(8,13,5),mat('#97a7c9'),x,5,z);add(s,new THREE.ConeGeometry(2.6,4.2,5),mat('#f2f5f8'),x,9.6,z)});
    for(let i=0;i<9;i++)put(s,'bush',{color:['#3b8f6b','#c4523a','#d9813a','#2f7a62'][i%4],r:1.2},-11+i*2.8,0,-8);[[-4,-6],[5,-7],[-8,-4]].forEach(([x,z],i)=>put(s,'tree',{color:['#d9702f','#e9a83a','#c4523a'][i],seed:i+4,branches:true,height:3.6},x,0,z));put(s,'lamp',{},3,0,-4);
    const path=add(s,new THREE.PlaneGeometry(40,2.4),mat('#dcc59d',tex.tiles(20,1.4)),0,.012,-4.6,-Math.PI/2);path.castShadow=false},
  compound(s){ground(s,'#97d466',tex.grass());skyline(s);put(s,'building',{sign:'',w:16},0,0,-10);put(s,'fence',{len:26,h:1.1,color:'#9aa1ad'},0,0,-7);[[-9,-6],[9,-6]].forEach(([x,z],i)=>put(s,'tree',{seed:i+8},x,0,z))},
  room(s,o={}){ground(s,'#b97747',tex.planks(30,30));const wall=mat('#8fc0d8',tex.stripes(20));add(s,box(14,6,.2),wall,0,3,-3.4);add(s,box(.2,6,10),wall,-4.4,3,1);add(s,box(14,.16,.24),mat('#f0e3c4'),0,.08,-3.3);
    if(o.window!==false){add(s,box(1.6,1.7,.08),mat('#f4ead2'),1.6,2.5,-3.28);add(s,box(1.36,1.46,.1),mat('#a9d6ee'),1.6,2.5,-3.27);add(s,box(.07,1.5,.13),mat('#f4ead2'),1.6,2.5,-3.26);for(const x of[.55,2.65])add(s,box(.36,2,.14),mat('#e2a83c',tex.stripes(3)),x,2.4,-3.2);}
    add(s,box(4.4,.03,3),mat('#e9c04c'),0,.015,0);add(s,box(4,.04,2.6),mat('#2f5aa8',tex.paint()),0,.02,0)},
  studio(s){ground(s,'#e7d3ad',tex.tiles(30,30));skyline(s)},
};

const inkHull=new THREE.MeshBasicMaterial({color:'#1b1613',side:THREE.BackSide});
export const kit = { THREE, rng, grad, mat, tex, label, add, box, cyl, sph, cap, G, normalize, props, sets };

export function registerAssetModule(mod, aliasId = null) {
  const fn = mod?.createAsset || mod?.default;
  if (typeof fn !== 'function') throw new Error('Asset module must export createAsset(kit, options)');
  const meta = mod.ASSET_META || {};
  const id = aliasId || meta.id;
  if (!id) throw new Error('Asset module missing ASSET_META.id');
  if (meta.kind === 'set') {
    sets[id] = (scene, o = {}) => {
      const g = fn(kit, o);
      if (g) scene.add(g);
      return g;
    };
  } else {
    props[id] = (o = {}) => fn(kit, o);
  }
  return { id, kind: meta.kind || 'prop', meta };
}
