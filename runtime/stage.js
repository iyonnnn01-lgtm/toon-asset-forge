// Deterministic renderer: window.__init(video) once, then window.__seek(t).
import {THREE,props,sets,kit,registerAssetModule} from './kit.js';
const W=1080,H=1920,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,back=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2);
const lerp=(a,b,p)=>a.map((v,i)=>v+(b[i]-v)*p);
let V,R,scene,cam,sun,hemi,rtC,rtN,qs,qc,pm,actors=[];
const ov=document.getElementById('ov'),vig=document.getElementById('vig');
const normalMat=new THREE.MeshNormalMaterial();

window.__init=async video=>{
  V=video;await Promise.all([600,800].map(w=>document.fonts.load(`${w} 40px Poppins`)));
  R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;document.body.prepend(R.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(V.sky||'#93cbe8');
  cam=new THREE.PerspectiveCamera(38,W/H,.1,200);
  hemi=new THREE.HemisphereLight('#fff6e6','#7d8fa8',1.3);scene.add(hemi);
  sun=new THREE.DirectionalLight('#fff0d4',2.1);sun.position.set(6,11,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,far:40});scene.add(sun);
  // Dynamically load external .js asset modules listed in storyboard.json `assets: [...]`
  for(const entry of V.assets||[]){
    const spec=typeof entry==='string'?{file:entry}:entry;
    const rawFile=spec.file||spec.id;
    const fname=rawFile.endsWith('.js')?rawFile:rawFile+'.js';
    const url=fname.startsWith('http')||fname.startsWith('/')?fname:`./assets/${fname}`;
    const mod=await import(url);
    registerAssetModule(mod,spec.as||null);
  }
  const setFn=sets[V.set||'yard'];
  if(!setFn)throw new Error('unknown set '+(V.set||'yard'));
  setFn(scene,V.setOptions||{});
  for(const a of V.actors||[]){if(!props[a.type])throw new Error('unknown type '+a.type);const g=props[a.type](a);scene.add(g);actors.push({a,g,keys:[...(a.keys||[])].sort((x,y)=>x.at-y.at)})}
  const FPS=60,T=Math.ceil((V.duration||40)*FPS)+3;
  for(const x of actors){x.cum=new Float32Array(T);let pv=actorState(x,0).pos,d=0;for(let i=1;i<T;i++){const p=actorState(x,i/FPS).pos;d+=Math.hypot(p[0]-pv[0],p[2]-pv[2]);x.cum[i]=d;pv=p}}
  const rt=(depth)=>{const t=new THREE.WebGLRenderTarget(W,H,{samples:4});if(depth)t.depthTexture=new THREE.DepthTexture(W,H);return t};
  rtC=rt();rtN=rt(true);qs=new THREE.Scene();qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  // ink outlines from depth + normal edges, plus paper grain
  pm=new THREE.ShaderMaterial({uniforms:{c:{value:rtC.texture},n:{value:rtN.texture},d:{value:rtN.depthTexture},px:{value:new THREE.Vector2(1/W,1/H)}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D c,n,d;uniform vec2 px;varying vec2 v;
    float z(vec2 u){float x=texture2D(d,u).x*2.-1.;return 20./(200.1-x*199.9);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 o=px*2.4;float z0=z(v);
      float l=z(v-vec2(o.x,0.)),r=z(v+vec2(o.x,0.)),u=z(v+vec2(0.,o.y)),b=z(v-vec2(0.,o.y));
      float de=step(.006,(abs(l+r-2.*z0)+abs(u+b-2.*z0))/z0);
      vec3 n0=texture2D(n,v).xyz;float ne=step(.3,distance(n0,texture2D(n,v+vec2(o.x,0.)).xyz)+distance(n0,texture2D(n,v+vec2(0.,o.y)).xyz));
      float e=max(de,ne*step(z0,28.));
      vec3 col=texture2D(c,v).rgb;col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,.8);col*=.95+.07*no(v/px/34.)+.035*no(v/px/3.);
      gl_FragColor=vec4(mix(col,vec3(.04,.03,.03),e),1.);
      #include <colorspace_fragment>
    }`});
  qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),pm));
};

function actorState({a},t){
  let pos=a.pos||[0,0,0],rot=a.rot||0,scale=a.scale||1,anim=a.anim||'idle',show=!a.hidden,pop=null;
  for(const k of actors.find(x=>x.a===a).keys){
    if(t<k.at)break;const p=ease(clamp((t-k.at)/(k.dur||.6)));
    if(k.to)pos=lerp(pos,k.to,p);if(k.rot!==undefined)rot=rot+(k.rot-rot)*p;if(k.scale!==undefined)scale=scale+(k.scale-scale)*p;
    if(k.anim)anim=k.anim;if(k.show!==undefined){show=k.show;pop=k.show?k.at:null}
  }
  if(pop!==null)scale*=Math.max(.001,back(clamp((t-pop)/.3)));
  return{pos,rot,scale,anim,show};
}
// camera: eased moves between keys, slow push-in while holding
function camAt(t){
  const K=V.camera,drift=(k,s)=>lerp(k.pos,k.look,Math.min(.09,Math.max(0,s)*.018));
  let i=0;while(i+1<K.length&&K[i+1].at<=t)i++;const k=K[i];
  if(!i)return{pos:drift(k,t-k.at),look:k.look,fov:k.fov||38};
  const q=K[i-1],m=k.move??.6,p=m?ease(clamp((t-k.at)/m)):1;
  return{pos:lerp(drift(q,k.at-q.at),drift(k,t-k.at-m),p),look:lerp(q.look,k.look,p),fov:(q.fov||38)+((k.fov||38)-(q.fov||38))*p};
}
function text(html,y,size,color,s,extra=''){const d=document.createElement('div');d.className='t';d.style.cssText=`top:${y}%;font-size:${size}px;color:${color};font-weight:800;--s:${s}px;${extra}`;d.innerHTML=html;ov.appendChild(d);return d}
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const pill='background:#fdf3da;border:6px solid #1b1b1b;border-radius:28px;padding:6px 30px;';
function overlay(o,t){
  const age=t-o.at,pop=`transform:translate(-50%,-50%) scale(${back(clamp(age/.22)).toFixed(3)});`;
  if(o.type==='title'){text(esc(o.text),o.y||19,o.size||132,'#ffc93c',18,pop);if(o.sub)text(esc(o.sub),(o.y||19)+5.2,56,'#fff',11,pop)}
  else if(o.type==='ff')text('▶▶',11,80,'#fdf3da',8,`opacity:${.6+.4*Math.sin(t*9)};letter-spacing:-12px`);
  else if(o.type==='pill')text(esc(o.text),o.y||12,58,'#1b1b1b',0,pill+pop);
  else if(o.type==='label')text('◷ '+esc(o.text),o.y||11,42,'#fdf3da',6,'letter-spacing:2px;opacity:.9');
  else if(o.type==='badge'){const d=text(esc(o.icon||'!'),o.y||24,76,'#1b1b1b',0,pill+pop+`left:${o.x||50}%;width:80px;height:104px;padding:14px 22px;border-radius:50%;line-height:104px`);
    if(o.crossed)text('✕',o.y||24,210,'#e8392f',6,pop+`left:${o.x||50}%`)}
}
window.__seek=t=>{
  for(const x of actors){const s=actorState(x,t),g=x.g;g.visible=s.show;g.position.set(...s.pos);g.rotation.y=s.rot;g.scale.setScalar(s.scale);const dist=u=>{const f=Math.min(x.cum.length-2,Math.max(0,u*60)),i=Math.floor(f);return x.cum[i]+(x.cum[i+1]-x.cum[i])*(f-i)};
    const d=dist(t),sp=(d-dist(Math.max(0,t-.1)))/.1;g.userData.pose?.(s.anim,t,2*Math.PI*d/(g.userData.stride||2),sp);g.userData.tick?.(t)}
  const c=camAt(t);cam.position.set(c.pos[0]+Math.sin(t*.8)*.012,c.pos[1]+Math.sin(t*1.1+1)*.01,c.pos[2]);cam.fov=c.fov;cam.updateProjectionMatrix();cam.lookAt(...c.look);
  const night=(V.night||[]).reduce((m,[a,b])=>Math.max(m,clamp((t-a)/.4)*clamp((b-t)/.4)),0);
  vig.style.opacity=night;hemi.intensity=1.3-night*.7;sun.intensity=2.1-night*1.6;
  scene.background.set(V.sky||'#93cbe8').lerp(new THREE.Color('#2a3766'),night);
  R.setRenderTarget(rtC);R.render(scene,cam);
  // normal pass: hide unlit text/FX so they get no ink edges
  const hidden=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&(o.material.isMeshBasicMaterial||o.material.transparent)){o.visible=false;hidden.push(o)}});
  const bg=scene.background;scene.background=null;scene.overrideMaterial=normalMat;R.setRenderTarget(rtN);R.render(scene,cam);scene.overrideMaterial=null;scene.background=bg;hidden.forEach(o=>o.visible=true);
  R.setRenderTarget(null);R.render(qs,qc);
  ov.innerHTML='';
  for(const o of V.overlays||[])if(t>=o.at&&t<o.at+(o.dur||1.2))overlay(o,t);
  const g=(V.captions||[]).find(g=>t>=g.s&&t<g.e);
  if(g){const d=text(esc(g.text),68,72,'#fff',10,`transform:translate(-50%,-50%) scale(${.92+.08*clamp((t-g.s)/.08)})`);d.id='cap';d.style.fontWeight=600}
};
window.__kit=kit;
window.__ready=true;
