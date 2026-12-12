/* ===== game: renderer, sky, input, UI, permanent saving ===== */
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe8ff,45,130);
const camera=new THREE.PerspectiveCamera(50,1,.1,500);
const hemi=new THREE.HemisphereLight(0xffffff,0x6f8f5f,.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,1.15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
{const c=sun.shadow.camera;c.left=c.bottom=-22;c.right=c.top=22;c.near=1;c.far=140;c.updateProjectionMatrix()}sun.shadow.bias=-.0006;scene.add(sun,sun.target);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const ov=$('ov');
function mkLabel(){const e=document.createElement('div');e.className='tb';ov.appendChild(e);return e}

/* sky, stars, moon, clouds, rain */
const sky=new THREE.Mesh(new THREE.SphereGeometry(200,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:new THREE.Color()},b:{value:new THREE.Color()}},
 vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 t;uniform vec3 b;varying float h;void main(){gl_FragColor=vec4(mix(b,t,smoothstep(-.05,.6,h)),1.);}'}));scene.add(sky);
const sp=new Float32Array(750);for(let i=0;i<250;i++){const u=R()*TAU,v=.12+R()*.88,r=Math.sqrt(1-v*v);sp[i*3]=Math.cos(u)*r*180;sp[i*3+1]=v*180;sp[i*3+2]=Math.sin(u)*r*180}
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
const starsM=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});scene.add(new THREE.Points(sg,starsM));
const moon=mesh(new THREE.SphereGeometry(5,16,12),new THREE.MeshBasicMaterial({color:0xf3f1e0,fog:false}),-70,100,-120,scene);moon.castShadow=false;moon.visible=false;
const clouds=[],cmat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.92});
for(let i=0;i<9;i++){const g=new THREE.Group();for(let j=0;j<4;j++){const o=new THREE.Mesh(new THREE.BoxGeometry(5+R()*5,1.6+R(),4+R()*3),cmat);o.position.set(j*4-6,R()*.8,R()*3);g.add(o)}g.position.set(R()*160-80,34+R()*8,R()*160-80);scene.add(g);clouds.push(g)}
const cols={dT:new THREE.Color(0x3f86d8),dB:new THREE.Color(0xcfe8ff),nT:new THREE.Color(0x050918),nB:new THREE.Color(0x131c33),rT:new THREE.Color(0x77838f),rB:new THREE.Color(0x9aa5b0),dusk:new THREE.Color(0xff9a5a)},tc=new THREE.Color(),bc=new THREE.Color();
const RN=700,rp=new Float32Array(RN*6),rattr=new THREE.BufferAttribute(rp,3),rg=new THREE.BufferGeometry();rg.setAttribute('position',rattr);
const rainM=new THREE.LineBasicMaterial({color:0xcfe3f5,transparent:true,opacity:0,fog:false}),rain=new THREE.LineSegments(rg,rainM);rain.frustumCulled=false;scene.add(rain);
const rd=[];for(let i=0;i<RN;i++)rd.push({x:(R()-.5)*50,y:R()*25,z:(R()-.5)*50});
const campLights=[0,1].map(()=>{const l=new THREE.PointLight(0xffa24a,0,12,2);scene.add(l);return l});

/* vegetation: trees, rocks, bushes, logs, stones; grass and flowers as instances */
function populate(inArea){const dr=mulberry(T.seed*7+(T.popN=(T.popN||0)+1));
 for(let x=-N/2+3;x<N/2-3;x+=1.7)for(let z=-N/2+3;z<N/2-3;z+=1.7){const px=x+(dr()-.5)*1.5,pz=z+(dr()-.5)*1.5;if(inArea&&!inArea(px,pz))continue;
  const h=gy(px,pz);if(h<.9||slopeAt(px,pz)>.75||Math.hypot(px,pz)<3.5)continue;
  const f=fbm(px*.09,pz*.09,T.seed+31,3),p=dr(),pt=h>8.4?0:f>.52?.4:.03,pr=.02+(h>4?.07:0),pb=.03+(f>.4&&f<.55?.04:0);let c=pt;
  if(p<c)mkTree(px,pz);else if(p<(c+=pr))mkRock(px,pz);else if(p<(c+=pb))mkBush(px,pz);else if(p<(c+=.012))mkLog(px,pz);else if(p<(c+=.015))mkStone(px,pz)}}
const DEC={g:null,f:null,list:[],dm:new THREE.Object3D()};
function genDecor(){const dr=mulberry(T.seed*3+1);DEC.list=[];for(let k=0;k<3200&&DEC.list.length<1900;k++){const x=(dr()*2-1)*(N/2-4),z=(dr()*2-1)*(N/2-4);DEC.list.push({x,z,fl:dr()<.2,s:.7+dr()*.8,r:dr()*3,c:Math.floor(dr()*4)})}
 if(!DEC.g){DEC.g=new THREE.InstancedMesh(new THREE.BoxGeometry(.1,.35,.1),new THREE.MeshStandardMaterial({color:0x5aa648,roughness:1}),1600);DEC.f=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.13,.13),new THREE.MeshStandardMaterial({roughness:.7}),420);
  const fc=[0xff7aa8,0xffd84a,0xffffff,0xb48cff];for(let i=0;i<420;i++)DEC.f.setColorAt(i,new THREE.Color(fc[i%4]));DEC.g.receiveShadow=true;scene.add(DEC.g,DEC.f)}}
function layoutDecor(){if(!DEC.g)return;let gi=0,fi=0;const dm=DEC.dm;
 for(const d of DEC.list){const h=gy(d.x,d.z),ok=h>.7&&h<6.5&&slopeAt(d.x,d.z)<.9;if(d.fl){if(fi>=420)continue;dm.position.set(d.x,h+.18,d.z);dm.scale.setScalar(ok?1:0);dm.rotation.y=d.r;dm.updateMatrix();DEC.f.setMatrixAt(fi++,dm.matrix)}
  else{if(gi>=1600)continue;dm.position.set(d.x,h+.17*d.s,d.z);dm.scale.setScalar(ok?d.s:0);dm.rotation.y=d.r;dm.updateMatrix();DEC.g.setMatrixAt(gi++,dm.matrix)}}
 if(DEC.g.instanceMatrix)DEC.g.instanceMatrix.needsUpdate=true;if(DEC.f.instanceMatrix)DEC.f.instanceMatrix.needsUpdate=true;T.decorDirty=false}

/* ---------- permanent saving ---------- */
const KEY='pip-world-v2';
const b64=a=>{let s='';const u=new Uint8Array(a.buffer);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const unb64=(s,C)=>{const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new C(u.buffer)};
function serialize(){const q=a=>{const o=new Int16Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.round(a[i]*100);return o},objs=[];
 for(const o of W.objs){if(o.type==='human'||o.gone)continue;const d={id:o.id,t:o.type,x:+o.x.toFixed(2),z:+o.z.toFixed(2)};
  if(o.type==='tree')Object.assign(d,{sp:o.sp,s:+o.s.toFixed(2),hp:o.hp});else if(o.type==='rock')Object.assign(d,{s:+o.s.toFixed(2),hp:o.hp});else if(o.type==='bush')Object.assign(d,{food:o.food,regrow:o.regrow});
  else if(o.kind==='animal')Object.assign(d,{yaw:+o.yaw.toFixed(2),prod:o.prod,ready:o.ready,grumpy:o.grumpy});
  else if(o.kind==='struct')Object.assign(d,{yaw:o.yaw,done:o.done,i:o.i,owner:o.owner,crops:o.crops.map(c=>+c.grow.toFixed(2))});objs.push(d)}
 const humans=W.humans.map(h=>({id:h.id,role:h.role,name:h.name,pal:h.pal,x:+h.x.toFixed(2),z:+h.z.toFixed(2),yaw:h.yaw,n:h.n,em:h.em,tr:h.tr,inv:h.inv,tl:h.tl,mem:h.mem,known:h.known,epi:h.epi,pref:h.pref,rel:h.rel,thoughts:h.thoughts,disc:h.disc,self:h.self,goal:h.goal,status:h.status,home:h.home,value:h.value,count:h.count,stats:h.stats,proj:h.proj?{type:h.proj.type,oid:h.proj.obj.id,i:h.proj.i}:null}));
 return JSON.stringify({v:2,seed:T.seed,R0:T.R0,H:b64(q(T.H)),H0:b64(q(T.H0)),rev:[...T.rev],tod:W.tod,day:W.day,time:W.time,rainT:W.rainT,rain:W.rain,rainWait:W.rainWait,nid:_id,objs,humans})}
function clearWorld(){for(const o of W.objs.slice())unreg(o);for(const f of W.floats)f.e.remove&&f.e.remove();W.floats=[];W.pops=[];select(null)}
function restoreStruct(d){const so=mkStruct(d.t,d.x,d.z,d.yaw,{id:d.id,owner:d.owner}),bl=BP[d.t]();for(let i=0;i<d.i;i++)putBlock(so,bl[i],false);so.i=d.i;if(d.done)finishStruct(so);so.crops.forEach((c,k)=>{if(d.crops&&d.crops[k]!=null)c.grow=d.crops[k]})}
function loadState(s){const d=typeof s==='string'?JSON.parse(s):s;clearWorld();T.seed=d.seed;T.R0=d.R0;
 const a=unb64(d.H,Int16Array),b=unb64(d.H0,Int16Array);for(let i=0;i<V*V;i++){T.H[i]=a[i]/100;T.H0[i]=b[i]/100}computeStash(0,V*V);T.rev=new Set(d.rev);
 if(T.mesh)refreshTerrain(0,N,0,N);else buildTerrain();
 W.tod=d.tod;W.day=d.day;W.time=d.time;W.rainT=d.rainT;W.rain=d.rain;W.rainWait=d.rainWait;_id=d.nid;
 const mk={tree:mkTree,rock:mkRock,log:mkLog,stone:mkStone,bush:mkBush,food:mkFood};
 for(const o of d.objs){if(mk[o.t])mk[o.t](o.x,o.z,o);else if(ITEMS.includes(o.t))spawnItem(o.t,o.x,o.z,false,o);else if(PETS[o.t])mkAnimal(o.t,o.x,o.z,o);else restoreStruct(o)}
 for(const h of d.humans){const hh=addHuman(h.role,h.x,h.z,h);if(hh&&h.proj){const so=W.byId[h.proj.oid];if(so)hh.proj={type:h.proj.type,obj:so,blocks:BP[h.proj.type](),i:h.proj.i}}}
 genDecor();layoutDecor();T.dirty=true;rebuildBlocked()}
let toastT=0;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity='1';toastT=2.2}
function saveWorld(quiet){try{localStorage.setItem(KEY,serialize());if(!quiet)toast('Saved');return true}catch(e){toast('Could not save');return false}}
function startSpot(){for(let r=0;r<12;r+=1)for(let k=0;k<12;k++){const a=k/12*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r;if(landAt(x,z)&&gy(x,z)>.9&&slopeAt(x,z)<.5)return[x,z]}return[0,0]}
function ensureResources(){const want={tree:20,rock:9,bush:6,log:3,stone:4},mk={tree:mkTree,rock:mkRock,bush:mkBush,log:mkLog,stone:mkStone};
 for(const t in want){let have=W.objs.filter(o=>o.type===t).length,tries=0;while(have<want[t]&&tries++<800){const a=R()*TAU,r=4+R()*18,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!landAt(x,z)||gy(x,z)<.9||slopeAt(x,z)>.6)continue;if(W.objs.some(o=>Math.hypot(o.x-x,o.z-z)<1.5))continue;mk[t](x,z);have++}}}
function reachCount(sx,sz){const q=[Math.round(sz+N/2)*V+Math.round(sx+N/2)],seen=new Uint8Array(V*V);seen[q[0]]=1;let n=0;while(q.length){const c=q.pop();n++;const cx=c%V,cz=(c/V)|0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(nx<2||nz<2||nx>N-2||nz>N-2)continue;const j=nz*V+nx;if(seen[j]||T.H[j]<SEA+.3)continue;if(Math.abs(T.H[j]-T.H[c])>1.1*(dx&&dz?1.414:1))continue;seen[j]=1;q.push(j)}}return n}
function genNew(){clearWorld();T.rev.clear();T.popN=0;T.R0=16;let seed=0,tries=0;do{seed=1+Math.floor(R()*99999);genTerrain(seed);const[sx,sz]=startSpot();if(reachCount(sx,sz)>=260)break}while(++tries<8);if(T.mesh)refreshTerrain(0,N,0,N);else buildTerrain();
 W.tod=.32;W.day=1;W.time=0;W.rainT=0;W.rain=0;W.rainWait=160;populate();ensureResources();genDecor();layoutDecor();rebuildBlocked();
 for(const[k,x,z]of[['chicken',-5,3],['chicken',-4,4.5],['chicken',6,2],['cow',7,5],['cow',5,-2],['dog',-3,-4]]){let px=x,pz=z;if(!landAt(px,pz)){[px,pz]=startSpot();px+=2}mkAnimal(k,px,pz)}
 const[sx,sz]=startSpot();addHuman('builder',sx,sz)}

/* ---------- camera and input ---------- */
const cam={yaw:.6,pitch:.8,dist:16,tx:0,tz:0,follow:true};let sel=null,tool='hand',lastBrush=0;
const focusObj=()=>(sel&&sel.type==='human')?sel:W.humans[0];
function updateCam(dt){const f=cam.follow&&focusObj();if(f){cam.tx+=(f.x-cam.tx)*Math.min(1,dt*3);cam.tz+=(f.z-cam.tz)*Math.min(1,dt*3)}
 const gyc=gy(cam.tx,cam.tz);camera.position.set(cam.tx+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,Math.max(gyc+2,gyc+Math.sin(cam.pitch)*cam.dist),cam.tz+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);camera.lookAt(cam.tx,gyc+.8,cam.tz)}
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function pickObj(e){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1));ray.setFromCamera(ndc,camera);
 for(const h of ray.intersectObjects(scene.children,true)){let m=h.object;while(m&&!(m.userData&&m.userData.o))m=m.parent;if(m&&m.userData.o&&!m.userData.o.gone)return m.userData.o}return null}
function groundAt(e){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1));ray.setFromCamera(ndc,camera);const h=ray.intersectObject(T.mesh);return h.length?{x:h[0].point.x,z:h[0].point.z}:null}
const BR={raise:[2.4,.3],lower:[2.4,.3],water:[3,1],dig:[1.4,.3]};
function brush(e){const now=performance.now();if(now-lastBrush<70)return;lastBrush=now;const g=groundAt(e);if(g){const b=BR[tool];editTerrain(g.x,g.z,b[0],b[1],tool)}}
const ptrs=new Map();let drag=null,pinch=0;const dom=renderer.domElement;
dom.addEventListener('pointerdown',e=>{if(dom.setPointerCapture)try{dom.setPointerCapture(e.pointerId)}catch(x){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptrs.size===1){if(tool!=='hand'){drag={brush:true};brush(e);return}drag={o:pickObj(e),sx:e.clientX,sy:e.clientY,moved:false,lx:e.clientX,ly:e.clientY}}
 else{if(drag&&drag.o&&drag.on)dropObj(drag.o);drag=null;const p=[...ptrs.values()];pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}});
dom.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const px=p.x,py=p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size>=2){const q=[...ptrs.values()],d=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y);if(pinch>0)cam.dist=clamp(cam.dist*pinch/d,5,70);pinch=d;
  const mx=((e.clientX-px)/2)*.04,my=((e.clientY-py)/2)*.04;cam.follow=false;$('bFol').classList.remove('on');cam.tx-=(Math.cos(cam.yaw)*mx+Math.sin(cam.yaw)*my);cam.tz-=(-Math.sin(cam.yaw)*mx+Math.cos(cam.yaw)*my);return}
 if(!drag)return;if(drag.brush){brush(e);return}
 if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>8)drag.moved=true;
 if(drag.o&&drag.moved){if(!drag.on){drag.on=true;drag.o.held=true;if(drag.o.type==='human'){drag.o.task=null}}const g=groundAt(e);if(g){drag.o.x=clamp(g.x,-N/2+3,N/2-3);drag.o.z=clamp(g.z,-N/2+3,N/2-3)}}
 else if(drag.moved){cam.yaw-=(e.clientX-drag.lx)*.007;cam.pitch=clamp(cam.pitch+(e.clientY-drag.ly)*.006,.25,1.45)}
 drag.lx=e.clientX;drag.ly=e.clientY});
function dropObj(o){o.held=false;if(gy(o.x,o.z)<SEA+.2){const[sx,sz]=startSpot();o.x=sx+1;o.z=sz+1}if(o.type==='human'){o.task=null;o.gt=-9;o.px=null}noticeNew(o);T.dirty=true}
function up(e){ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;if(drag&&ptrs.size===0){if(drag.on)dropObj(drag.o);else if(!drag.brush&&!drag.moved)select(drag.o||null);drag=null}}
dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',up);
dom.addEventListener('wheel',e=>{cam.dist=clamp(cam.dist*(1+Math.sign(e.deltaY)*.08),5,70)},{passive:true});

/* ---------- UI ---------- */
const selEl=$('sel');
function select(o){sel=o;if(!o){selEl.style.display='none';return}selEl.style.display='block';
 selEl.innerHTML='<b>'+(o.type==='human'?o.name+' ('+o.ht.label+')':NAMES[o.type]||o.type)+'</b>'+(o.kind==='struct'&&!o.done?' (building)':'')+'<br><button id="del">Delete</button>';
 $('del').onclick=()=>{const t=sel;select(null);if(t)unreg(t)}}
let htype='builder',spdI=0;
const spot=()=>{const a=R()*TAU,d=1.5+R()*2.5;let x=clamp(cam.tx+Math.cos(a)*d,-N/2+4,N/2-4),z=clamp(cam.tz+Math.sin(a)*d,-N/2+4,N/2-4);if(!landAt(x,z)){const[sx,sz]=startSpot();x=sx+R()*2;z=sz+R()*2}return[x,z]};
const drop=o=>{if(o){o.y=3;o.vy=0;noticeNew(o)}return o};
$('bH').onclick=()=>{const[x,z]=spot();drop(addHuman(htype,x,z))};
$('bHT').onclick=()=>{htype=htype==='builder'?'farmer':htype==='farmer'?'explorer':'builder';$('bHT').textContent=ROLES[htype].label};
for(const[id,k]of[['bDog','dog'],['bCow','cow'],['bChi','chicken']])$(id).onclick=()=>{if(W.animals.length<24){const[x,z]=spot();drop(mkAnimal(k,x,z))}};
$('bTree').onclick=()=>{const[x,z]=spot();drop(mkTree(x,z))};$('bRock').onclick=()=>{const[x,z]=spot();drop(mkRock(x,z))};$('bFood').onclick=()=>{const[x,z]=spot();drop(mkFood(x,z))};
for(const[id,t]of[['bRaise','raise'],['bLower','lower'],['bWater','water'],['bDig','dig']])$(id).onclick=()=>{tool=tool===t?'hand':t;for(const[i2,t2]of[['bRaise','raise'],['bLower','lower'],['bWater','water'],['bDig','dig']])$(i2).classList.toggle('on',tool===t2);toast(tool==='hand'?'Hand tool':'Drag on the land to '+tool)};
$('bExp').onclick=()=>{const old=new Float32Array(T.H),g=expandLand();populate((x,z)=>old[Math.round(z+N/2)*V+Math.round(x+N/2)]<.9);toast('Land grew by '+g+' tiles');saveWorld(true)};
$('bRain').onclick=()=>{W.rainT=W.rainT?0:1;W.rainWait=90;$('bRain').classList.toggle('on',!!W.rainT)};
$('bNight').onclick=()=>{W.tod=W.night>.5?.32:.82;toast(W.night>.5?'Morning':'Night')};
$('bFol').onclick=()=>{cam.follow=!cam.follow;$('bFol').classList.toggle('on',cam.follow)};
$('bSp').onclick=()=>{spdI=(spdI+1)%3;W.speed=[1,3,8][spdI];$('bSp').textContent='Speed '+W.speed+'x'};
let newArm=0;$('bNew').onclick=()=>{if(W.time-newArm<4&&newArm){newArm=0;$('bNew').textContent='New World';genNew();saveWorld(true);toast('A new world')}else{newArm=W.time||.01;$('bNew').textContent='Tap again to erase';setTimeout(()=>{$('bNew').textContent='New World';newArm=0},4500)}};
let mindOpen=false;$('bMind').onclick=()=>{mindOpen=!mindOpen;$('mind').style.display=mindOpen?'block':'none';$('bMind').classList.toggle('on',mindOpen)};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function bars(h){const f=(l,v,c)=>'<div class="nb"><span>'+l+'</span><div class="bar"><i style="width:'+Math.round(clamp(v,0,1)*100)+'%;background:'+c+'"></i></div></div>',I=h.inv,tn=['none','stone','iron'];
 return '<b>'+esc(h.name)+'</b> <small>'+h.ht.label+' | day '+W.day+' | mood '+(h.mood>.25?'good':h.mood<-.25?'low':'okay')+'</small>'+f('Hunger',h.n.hunger,'#ef6b4a')+f('Energy',h.n.energy,'#4a8cff')+f('Curious',h.n.curiosity,'#a78bfa')+f('Social',1-h.n.social,'#4caf6a')
  +'<div>Wood '+I.wood+' | Stone '+I.stone+' | Food '+I.food+'</div><div>Coal '+I.coal+' | Iron '+I.iron+' | Ingot '+I.ingot+' | Gold '+I.gold+' | Gems '+I.gem+'</div><div>Axe: '+tn[h.tl.axe]+' | Pick: '+tn[h.tl.pick]+'</div><div>Now: '+esc(h.status||'')+'</div>'}
function mindHTML(h){if(!h)return'<p>No humans yet.</p>';const li=a=>a.length?a.map(x=>'<p>'+esc(x)+'</p>').join(''):'<p>-</p>',E=h.em;
 return '<b>'+esc(h.name)+'</b><p>'+esc(h.self.id)+'</p><h4>Right now</h4><p>Goal: '+h.goal+' | next: '+esc(h.workLabel||'-')+'</p><p>Joy '+Math.round(E.joy*100)+'% | Fear '+Math.round(E.fear*100)+'% | Sad '+Math.round(E.sad*100)+'% | Pride '+Math.round(E.pride*100)+'%</p>'
  +'<h4>Inner voice</h4>'+(AI.on?'':'<p>AI minds are off. Tap AI to connect an endpoint and they will think and talk.</p>')+li(h.thoughts.slice(-8).reverse().map(t=>t.k==='say'?'said: "'+t.txt+'"':t.txt))+'<h4>Memories</h4>'+li(h.epi.slice(-5).reverse().map(e=>(e.val>0?'+ ':'- ')+e.txt))
  +'<h4>Discoveries</h4>'+li(h.disc.slice(-5).reverse())+'<h4>Friends</h4>'+li(Object.keys(h.rel).map(id=>{const o=W.byId[id];return o?o.name+' ('+Math.round(h.rel[id]*100)+'%)':null}).filter(Boolean))}

function sendChat(){const h=focusObj(),t=$('chatIn').value.trim();if(!h||!t)return;$('chatIn').value='';if(!AI.on){toast('Connect an AI first (AI button) so they can answer');return}aiChat(h,t)}
$('chatSend').onclick=sendChat;$('chatIn').onkeydown=e=>{if(e.key==='Enter')sendChat()};
/* ---------- render ---------- */
const v3=new THREE.Vector3();
function project(x,y,z){v3.set(x,y,z).project(camera);return[(v3.x*.5+.5)*innerWidth,(-v3.y*.5+.5)*innerHeight,v3.z<1]}
let hudT=0;
function render(dt){
 const n=W.night,r=W.rain*(1-n*.5),el=Math.sin((W.tod-.25)*TAU),dusk=clamp(1-Math.abs(el)*4,0,1)*(1-W.rain*.6);
 tc.copy(cols.dT).lerp(cols.rT,r).lerp(cols.nT,n);bc.copy(cols.dB).lerp(cols.rB,r).lerp(cols.nB,n).lerp(cols.dusk,dusk*.55);
 sky.material.uniforms.t.value.copy(tc);sky.material.uniforms.b.value.copy(bc);scene.fog.color.copy(bc);scene.fog.near=lerp(45,18,W.rain);
 sun.intensity=lerp(1.15,.14,n)*(1-.55*W.rain);sun.color.setHex(n>.5?0x8aa6ff:dusk>.4?0xffb070:0xfff0d8);hemi.intensity=lerp(.95,.3,n)*(1-.25*W.rain);
 starsM.opacity=clamp((n-.4)*1.8,0,1)*(1-W.rain);moon.visible=n>.5;
 for(const c of clouds){c.position.x+=dt*.7;if(c.position.x>110)c.position.x=-110}
 updateCam(dt);const sa=(W.tod-.25)*TAU;sun.position.set(cam.tx+Math.cos(sa)*34,Math.max(6,Math.sin(sa)*34+8),cam.tz+12);sun.target.position.set(cam.tx,0,cam.tz);
 if(T.water){T.water.position.y=SEA-.03+Math.sin(W.time*.8)*.025;}
 let ci=0;for(const o of W.objs)if(o.type==='campfire'&&o.done&&ci<2){const l=campLights[ci++];l.position.set(o.x,gy(o.x,o.z)+1,o.z);l.intensity=(.5+n*2.2)*(.85+.15*Math.sin(W.time*13+ci))}
 for(;ci<2;ci++)campLights[ci].intensity=0;
 rainM.opacity=W.rain*.55;if(W.rain>.02){for(let i=0;i<RN;i++){const d=rd[i];d.y-=dt*22;if(d.y<0){d.y=22+R()*4;d.x=(R()-.5)*50;d.z=(R()-.5)*50}const x=cam.tx+d.x,z=cam.tz+d.z;rp[i*6]=x;rp[i*6+1]=d.y;rp[i*6+2]=z;rp[i*6+3]=x-.05;rp[i*6+4]=d.y+.7;rp[i*6+5]=z}rattr.needsUpdate=true}
 for(const h of W.humans){const[x,y,vis]=project(h.x,gy(h.x,h.z)+2.1,h.z),l=h.label;l.style.display=vis?'block':'none';l.style.left=x+'px';l.style.top=y+'px';
  const sp=h.sayT>0,html=sp?'<b>'+esc(h.name)+':</b> '+esc(h.say):'<b>'+esc(h.name)+'</b> '+esc(h.status||'')+'<small>Wood '+h.inv.wood+' | Stone '+h.inv.stone+' | Food '+h.inv.food+'</small>';if(l._h!==html){l.className='tb'+(sp?' sp':'');l.innerHTML=html;l._h=html}}
 for(const f of W.floats){f.t+=dt;const[x,y,vis]=project(f.x,gy(f.x,f.z)+f.y+f.t*.6,f.z);f.e.style.left=x+'px';f.e.style.top=y+'px';f.e.style.opacity=vis?String(Math.max(0,1-f.t/1.4)):'0'}
 W.floats=W.floats.filter(f=>{if(f.t>1.4){f.e.remove&&f.e.remove();return false}return true});
 if(T.decorDirty&&W.time-(DEC.t||0)>1){DEC.t=W.time;layoutDecor()}
 hudT+=dt;if(hudT>.3){hudT=0;const h=focusObj();$('hud').innerHTML=h?bars(h):'<b>No humans</b> - tap Add Human';if(mindOpen)$('mindBody').innerHTML=mindHTML(h)}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity='0'}
 renderer.render(scene,camera)}
let last=performance.now(),saveT=0;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000);last=t;let rem=dt*W.speed;while(rem>0){const s=Math.min(rem,.05);simStep(s);rem-=s}render(dt);
 saveT+=dt;if(saveT>15){saveT=0;saveWorld(true)}}
addEventListener('visibilitychange',()=>{if(document.hidden)saveWorld(true)});addEventListener('pagehide',()=>saveWorld(true));addEventListener('beforeunload',()=>saveWorld(true));

/* ---------- start: load the saved world, or begin a new one ---------- */
(function init(){let ok=false;try{const raw=localStorage.getItem(KEY);if(raw){loadState(raw);ok=true}}catch(e){ok=false;try{clearWorld()}catch(x){}}
 if(!ok)genNew();else toast('Welcome back - day '+W.day);
 requestAnimationFrame(frame)})();
