/* ===== world objects, structures and minds ===== */
const CAP=10;let _id=1;
const W={objs:[],byId:{},humans:[],animals:[],time:0,day:1,tod:.32,rain:0,rainT:0,night:0,speed:1,pops:[],floats:[],rainWait:160,treeT:0,DAY:420};
const NAMES={tree:'Tree',rock:'Rock',log:'Log',stone:'Stone',bush:'Berry bush',food:'Apple',dog:'Dog',cow:'Cow',chicken:'Chicken',human:'Human',coal:'Coal',iron:'Iron ore',gold:'Gold',gem:'Gem',fossil:'Fossil',chest:'Treasure chest',campfire:'Campfire',bench:'Bench',workbench:'Workbench',furnace:'Furnace',house:'House',farm:'Farm'};
const ITEMS=['coal','iron','gold','gem','fossil','chest'];
function reg(o,m,id){o.id=id||_id++;if(o.id>=_id)_id=o.id+1;o.mesh=m;o.y=o.y||0;o.vy=0;m.userData.o=o;scene.add(m);W.objs.push(o);W.byId[o.id]=o;m.position.set(o.x,gy(o.x,o.z)+o.y,o.z);T.dirty=true;return o}
function unreg(o){o.gone=true;scene.remove(o.mesh);W.objs=W.objs.filter(q=>q!==o);delete W.byId[o.id];W.humans=W.humans.filter(q=>q!==o);W.animals=W.animals.filter(q=>q!==o);if(o.label&&o.label.remove)o.label.remove();
 if(o.type==='human')for(const h of W.humans)if(h.proj&&h.proj.obj===o)h.proj=null;if(typeof sel!=='undefined'&&sel===o)select(null);T.dirty=true}
const place=(m,s,yaw)=>{m.root.scale.setScalar(s);m.root.rotation.y=yaw;return m.root};
function mkTree(x,z,d){d=d||{};const sp=d.sp||(gy(x,z)>4.6?'pine':'oak'),s=d.s||(.85+R()*.4),m=buildModel(GEO[sp]);return reg({type:'tree',sp,x,z,r:.4*s,blockR:.5,hp:d.hp||8,solid:true,s},place(m,s,R()*TAU),d.id)}
function mkRock(x,z,d){d=d||{};const s=d.s||(.8+R()*.9),m=buildModel(GEO.rock);return reg({type:'rock',x,z,r:.55*s,blockR:.55*s+.15,hp:d.hp||6,solid:true,s},place(m,s,R()*TAU),d.id)}
function mkLog(x,z,d){const m=buildModel(GEO.log);return reg({type:'log',x,z,r:.4},place(m,1,R()*TAU),d&&d.id)}
function mkStone(x,z,d){const m=buildModel(GEO.stone);return reg({type:'stone',x,z,r:.25},place(m,1,R()*TAU),d&&d.id)}
function mkBush(x,z,d){const m=buildModel(GEO.bush);return reg({type:'bush',x,z,r:.5,food:d&&d.food!=null?d.food:3,regrow:d&&d.regrow||0},place(m,1,R()*TAU),d&&d.id)}
function mkFood(x,z,d){const m=buildModel(GEO.food);return reg({type:'food',x,z,r:.25},place(m,1,0),d&&d.id)}
function spawnItem(type,x,z,fromDig,d){const m=buildModel(GEO[type]),o=reg({type,kind:'item',x,z,r:.3,y:fromDig?.5:0},place(m,1,R()*TAU),d&&d.id);if(fromDig){o.vy=2.5;for(const h of W.humans)if(Math.hypot(h.x-x,h.z-z)<20)h.mem.objs[o.id]={type,t:W.time}}return o}
const PETS={dog:{speed:1.5,r:.4},cow:{speed:.6,r:.7},chicken:{speed:.7,r:.25}};
function mkAnimal(kind,x,z,d){d=d||{};const m=buildModel(GEO[kind]),o={type:kind,kind:'animal',x,z,r:PETS[kind].r,speed:PETS[kind].speed,B:m.B,ph:R()*6,wt:0,tx:null,tz:0,yaw:d.yaw!=null?d.yaw:R()*TAU,prod:d.prod!=null?d.prod:R()*20,ready:!!d.ready,moving:false,grumpy:d.grumpy!=null?d.grumpy:(kind==='dog'?R()<.2:kind==='cow'?R()<.12:false)};
 m.root.rotation.y=o.yaw;reg(o,m.root,d.id);W.animals.push(o);return o}

/* ---------- structures, built block by block ---------- */
const FOOT={campfire:1.6,bench:1.4,workbench:1.6,furnace:1.5,house:2.9,farm:2.8};
const MAXW={campfire:2,bench:2,workbench:1,furnace:1,house:2,farm:2};
const mW=mat('#9a6b3f',.9),mS=mat('#8d9096',.95),mR=mat('#7a4a2a',.9),mD=mat('#5a3a22',1),mC=mat('#5fbf4f',.8);
const BP={
 campfire(){const b=[];for(let k=0;k<6;k++){const a=k/6*TAU;b.push({c:{stone:1},x:Math.cos(a)*.75,z:Math.sin(a)*.75,mk:g=>box(.4,.28,.4,mS,0,.14,0,g)})}
  for(let k=0;k<3;k++)b.push({c:{wood:1},x:0,z:0,mk:g=>{const m=box(.8,.14,.14,mW,0,.18+k*.14,0,g);m.rotation.y=k*Math.PI/3}});return b},
 bench(){const b=[];for(const s of[-1,1])b.push({c:{stone:1},x:s*.55,z:0,mk:g=>box(.28,.4,.4,mS,0,.2,0,g)});for(const s of[-1,1])b.push({c:{wood:1},x:0,z:s*.13,mk:g=>box(1.5,.07,.22,mW,0,.44,0,g)});return b},
 workbench(){const b=[];for(const x of[-1,1])for(const z of[-1,1])b.push({c:{wood:1},x:x*.65,z:z*.3,mk:g=>box(.14,.85,.14,mW,0,.42,0,g)});for(const s of[-1,1])b.push({c:{wood:1},x:0,z:s*.2,mk:g=>box(1.6,.1,.38,mR,0,.9,0,g)});b.push({c:{stone:1},x:.5,z:0,mk:g=>box(.3,.22,.3,mS,0,1.06,0,g)});return b},
 furnace(){const b=[];for(const y of[0,1])for(const x of[-1,1])for(const z of[-1,1])b.push({c:{stone:1},x:x*.4,z:z*.4,mk:g=>box(.72,.5,.72,mS,0,.25+y*.5,0,g)});return b},
 house(){const b=[];for(const x of[-1,1])for(const z of[-1,1])b.push({c:{stone:1},x:x,z:z,mk:g=>box(1.98,.1,1.98,mS,0,.05,0,g)});
  const side=(fx,fz,rot,skip)=>{for(let i=-1;i<=1;i++){if(skip&&i===0)continue;const x=fx?fx*2:i*1.33,z=fz?fz*2:i*1.33;b.push({c:{wood:1},x,z,mk:g=>box(rot?.2:1.3,1.7,rot?1.3:.2,mW,0,.95,0,g)})}};
  side(0,-1,false);side(1,0,true);side(-1,0,true);side(0,1,false,true);
  for(const x of[-1,1])for(const z of[-1,1])b.push({c:{wood:1},x:x*1.1,z:z*1.1,mk:g=>box(2.5,.14,2.5,mR,0,1.9,0,g)});return b},
 farm(){const b=[];for(const x of[-1,1])for(const z of[-1,1])b.push({c:{wood:1},x:x*1.6,z:z*1.6,mk:g=>box(.12,.8,.12,mW,0,.4,0,g)});
  for(const x of[-1,1])for(const z of[-1,1])b.push({c:{food:1},x:x*.8,z:z*.8,farmBed:true,mk:g=>box(1.4,.12,1.4,mD,0,.06,0,g)});return b}};
const NATURAL=new Set(['tree','rock','bush','log','stone','food']);
function siteOk(x,z,rf,rx){if(Math.abs(x)>N/2-6||Math.abs(z)>N/2-6)return false;const c=gy(x,z);if(c<SEA+(rx?.5:.9)||c>(rx?9:7))return false;
 for(let k=0;k<8;k++){const a=k/8*TAU,h=gy(x+Math.cos(a)*rf,z+Math.sin(a)*rf);if(rx?h<SEA-.1:(h<SEA+.6||Math.abs(h-c)>1.3))return false}
 for(const o of W.objs){if(o.type==='human'||o.kind==='animal'||NATURAL.has(o.type))continue;if(Math.hypot(o.x-x,o.z-z)<(o.fr||o.r||.4)+rf+.5)return false}return true}
function findSite(h,type){const rf=FOOT[type],hm=h.home;for(let t=0;t<200;t++){const a=R()*TAU,rad=3+R()*(t<80?8:24),x=hm.x+Math.cos(a)*rad,z=hm.z+Math.sin(a)*rad;if(siteOk(x,z,rf)&&findPath(h.x,h.z,x,z))return{x,z,yaw:type==='bench'?R()*TAU:0}}
 for(let t=0;t<200;t++){const a=R()*TAU,rad=2+R()*20,x=hm.x+Math.cos(a)*rad,z=hm.z+Math.sin(a)*rad;if(siteOk(x,z,rf*.7,true)&&findPath(h.x,h.z,x,z))return{x,z,yaw:type==='bench'?R()*TAU:0}}
 for(let t=0;t<200;t++){const a=R()*TAU,rad=2+R()*10,x=h.x+Math.cos(a)*rad,z=h.z+Math.sin(a)*rad;if(siteOk(x,z,rf*.6,true))return{x,z,yaw:type==='bench'?R()*TAU:0}}return null}
const Sx=t=>W.objs.some(o=>o.kind==='struct'&&o.type===t),Sd=t=>W.objs.some(o=>o.kind==='struct'&&o.type===t&&o.done);
function mkStruct(type,x,z,yaw,d){const g=new THREE.Group();g.rotation.y=yaw;const o=reg({type,kind:'struct',done:false,x,z,r:.5,fr:FOOT[type],yaw,crops:[],owner:d&&d.owner,i:0},g,d&&d.id);return o}
function startProject(h,type){const site=findSite(h,type);if(!site)return null;
 for(const o of W.objs.slice())if(NATURAL.has(o.type)&&Math.hypot(o.x-site.x,o.z-site.z)<FOOT[type]+.4){if(o.type==='tree')h.inv.wood=Math.min(CAP,h.inv.wood+2);else if(o.type==='rock')h.inv.stone=Math.min(CAP,h.inv.stone+2);unreg(o)}
editTerrain(site.x,site.z,FOOT[type]+1.2,gy(site.x,site.z),'flat');
 if(!h.known[type])h.known[type]={like:.4,seen:W.time,inspected:true};const obj=mkStruct(type,site.x,site.z,site.yaw,{owner:h.id});if(!h.home.set)h.home={x:site.x,z:site.z,set:true};
 thought(h,'Planning a '+type+'...');return{type,obj,blocks:BP[type](),i:0}}
const blockPos=(pr,b)=>{const c=Math.cos(pr.obj.yaw),s=Math.sin(pr.obj.yaw);return{x:pr.obj.x+b.x*c+b.z*s,z:pr.obj.z-b.x*s+b.z*c}};
function putBlock(o,b,anim){const g=new THREE.Group();g.position.set(b.x,0,b.z);b.mk(g);o.mesh.add(g);if(anim){g.scale.setScalar(.3);W.pops.push({g,t:0})}
 if(b.farmBed){const cs=[];for(let i=0;i<4;i++)cs.push(box(.3,.3,.3,mC,b.x+(i%2-.5)*.6,.25,b.z+((i>>1)-.5)*.6,o.mesh));cs.forEach(c=>c.scale.setScalar(.1));o.crops.push({ms:cs,grow:0})}}
function placeBlock(h,pr){const b=pr.blocks[pr.i];if(!b||pr.obj.gone)return;for(const k in b.c)if(h.inv[k]<b.c[k])return;for(const k in b.c)h.inv[k]-=b.c[k];
 putBlock(pr.obj,b,true);pr.i++;pr.obj.i=pr.i;h.self.cnt.build++;h.stats.blocks++;h.n.energy=Math.max(0,h.n.energy-.003);h.n.boredom=Math.max(0,h.n.boredom-.02);if(pr.i>=pr.blocks.length)finishProject(h,pr)}
const mFire=[0xffb347,0xff8a2a,0xffd36b].map(c=>new THREE.MeshBasicMaterial({color:c}));
function finishStruct(o){o.done=true;const t=o.type;
 if(t==='campfire'){o.solid=true;o.r=.5;o.blockR=.9;o.flames=[0,1,2].map(i=>box(.22,.35,.22,mFire[i],(i-1)*.12,.5+i*.05,0,o.mesh))}
 if(t==='workbench'||t==='furnace'){o.solid=true;o.blockR=1}
 if(t==='house'){box(.9,.14,1.5,mat('#e9d9c4'),-1.1,.25,-.9,o.mesh);box(.5,.14,.4,mat('#ffffff'),-1.1,.36,-1.4,o.mesh)}T.dirty=true}
function finishProject(h,pr){if(pr.done)return;pr.done=true;finishStruct(pr.obj);h.count[pr.type]=(h.count[pr.type]||0)+1;h.curiosityBoost=0;h.n.curiosity=Math.max(0,h.n.curiosity-.15);
 h.em.pride=Math.min(1,h.em.pride+.6);remember(h,'I built a '+pr.type,.8,'building');h.proj=null;thought(h,'Built a '+pr.type);aiEvent(h,'You just finished building a '+pr.type+'.');floatText(pr.obj.x,2.4,pr.obj.z,pr.type+' done!')}

/* ---------- crafting ---------- */
const REC={axe1:{wood:2,stone:2},pick1:{wood:2,stone:3},axe2:{wood:2,ingot:3},pick2:{wood:2,ingot:3}};
const RNAME={axe1:'stone axe',pick1:'stone pickaxe',axe2:'iron axe',pick2:'iron pickaxe'};
const RTOOL=r=>r.startsWith('axe')?'axe':'pick';
function tint(h){for(const t of['axe','pick']){const lv=h.tl[t],b=h.B[t];if(b&&b.children[1])b.children[1].material=mat(lv>=2?'#e8eef5':'#8a8d93',.5)}}
const missing=(h,r)=>{const rc=REC[r];for(const k in rc)if(h.inv[k]<rc[k])return k;return null};

/* ---------- humans: body, needs, emotions, memory, self-model ---------- */
const NAMES_H=['Mira','Taro','Lena','Oskar','Yuki','Bram','Ines','Kai','Nora','Felix','Sana','Leo','Ava','Ravi','Elsa','Jonas','Maya','Teo','Iris','Noel'];
const ROLES={builder:{label:'Builder',shirt:'#3f7fd6',work:1.25,build:1.3,cur:.9,spd:1,farm:.8},farmer:{label:'Farmer',shirt:'#4caf6a',work:1,build:1,cur:.9,spd:1,farm:1.8},explorer:{label:'Explorer',shirt:'#e05a5a',work:.9,build:1,cur:1.6,spd:1.2,farm:.7}};
const SKIN=['#f1c9a5','#e0a97d','#c68a5c','#8d5a3b'],HAIRC=['#3a2a1e','#6b4423','#d9a35a','#b5502e','#1c1c1c','#e8d38a'],PANTSC=['#2f3b52','#4a3f35','#3a4a3a','#52405a'];
const pickOf=a=>a[(R()*a.length)|0];
function addHuman(role,x,z,d){d=d||{};if(W.humans.length>=6)return null;role=ROLES[role]?role:'builder';const ht=ROLES[role];
 const pal=d.pal||{skin:pickOf(SKIN),shirt:ht.shirt,pants:pickOf(PANTSC),hair:pickOf(HAIRC)},m=buildModel(GEO.human,pal);for(const t of['axe','pick','hammer','rod'])m.B[t].visible=false;
 const name=d.name||pickOf(NAMES_H.filter(n=>!W.humans.some(q=>q.name===n))||NAMES_H);
 const h={type:'human',kind:'human',role,ht,name,pal,x,z,lift:0,yaw:d.yaw!=null?d.yaw:R()*TAU,r:.32,B:m.B,
  n:Object.assign({hunger:.3,energy:.92,curiosity:.4,boredom:.1,social:.2},d.n),em:Object.assign({joy:.5,fear:0,sad:0,pride:0},d.em),mood:.3,
  tr:d.tr||{dil:.4+R()*.5+(role==='builder'?.15:0),cur:.3+R()*.5+(role==='explorer'?.3:0),soc:.3+R()*.5,brv:.3+R()*.6},
  inv:Object.assign({wood:0,stone:0,food:0,coal:0,iron:0,ingot:0,gold:0,gem:0,fossil:0},d.inv),tl:Object.assign({axe:0,pick:0},d.tl),
  mem:d.mem||{objs:{},visited:{}},known:d.known||{},unknownQ:[],epi:d.epi||[],pref:d.pref||{},rel:d.rel||{},thoughts:d.thoughts||[],disc:d.disc||[],
  self:d.self||{cnt:{chop:0,mine:0,build:0,dig:0,fish:0,craft:0,found:0,talk:0,eat:0},id:'new arrival'},
  goal:d.goal||'',gt:-9,task:null,status:d.status||'Just arrived',say:'',sayT:0,aiT:12+R()*25,aiCool:0,aiBias:null,proj:null,bad:{},home:d.home||{x:0,z:0},value:d.value||{campfire:1,bench:.8,house:.75,farm:.6,workbench:1},count:d.count||{},credit:{},
  anim:'idle',ph:0,spd:0,at:0,sameT:0,tk:R(),sT:0,ignore:null,inHouse:null,held:false,hurt:0,gatherTo:0,gatherRes:'',dug:{},chatCool:0,reflT:30,ponT:6,
  stats:Object.assign({wood:0,stone:0,food:0,blocks:0,built:[],learned:0},d.stats),label:mkLabel()};
 tint(h);reg(h,m.root,d.id);W.humans.push(h);return h}
function remember(h,txt,val,tag){h.epi.push({t:Math.round(W.time),d:W.day,txt,val,tag});if(h.epi.length>50){let k=0,m=9;for(let i=0;i<h.epi.length-5;i++){const a=Math.abs(h.epi[i].val);if(a<m){m=a;k=i}}h.epi.splice(k,1)}
 if(val>0)h.em.joy=Math.min(1,h.em.joy+val*.25);else{h.em.sad=Math.min(1,h.em.sad-val*.2);h.em.fear=Math.min(1,h.em.fear-val*.1)}}
function thought(h,txt){h.status=txt}   // plain activity label, never dialogue
const note=thought;
function voice(h,txt,k){const l=h.thoughts[h.thoughts.length-1];if(l&&l.txt===txt)return;h.thoughts.push({t:Math.round(W.time),d:W.day,txt,k:k||'thought'});if(h.thoughts.length>30)h.thoughts.shift()}
function speak(h,txt){txt=String(txt).trim().slice(0,170);if(!txt)return;h.say=txt;h.sayT=Math.min(9,2.8+txt.length*.065);voice(h,txt,'say')}
function floatText(x,y,z,t){const e=document.createElement('div');e.className='fl';e.textContent=t;$('ov').appendChild(e);W.floats.push({e,x,y,z,t:0})}
function see(h){const now=W.time;
 for(const o of W.objs){if(o===h||o.gone)continue;const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz);if(d>6+(o.r||0))continue;
  if(d>1.6&&Math.abs(wrapA(Math.atan2(dx,dz)-h.yaw))>1.0472)continue;
  h.mem.objs[o.id]={type:o.type,t:now};if(!h.known[o.type]){h.known[o.type]={like:0,seen:now,inspected:false};h.unknownQ.push(o)}}
 const cell=Math.floor((h.x+N/2)/6)+','+Math.floor((h.z+N/2)/6);if(!h.mem.visited[cell]){h.mem.visited[cell]=1;h.n.curiosity=Math.max(0,h.n.curiosity-.04)}}
function noticeNew(o){for(const h of W.humans){if(h===o||h.held)continue;if(Math.hypot(h.x-o.x,h.z-o.z)<18){h.mem.objs[o.id]={type:o.type,t:W.time};if(!h.known[o.type]){h.known[o.type]={like:0,seen:W.time,inspected:false};h.unknownQ.push(o)}}}}
function memNearest(h,pred){let b=null,bd=1e9;for(const id in h.mem.objs){const o=W.byId[id];if(!o||o.gone){delete h.mem.objs[id];continue}if(h.bad[id]>W.time||!pred(o))continue;const d=Math.hypot(o.x-h.x,o.z-h.z);if(d<bd){bd=d;b=o}}return b?[b,bd]:null}
const likes=(h,t)=>!h.known[t]||h.known[t].like>-.25;
function foodReady(h,o){if(o.type==='bush')return o.food>0;if(o.type==='food')return true;if(o.type==='cow'||o.type==='chicken')return o.ready&&likes(h,o.type);if(o.type==='farm')return o.done&&o.crops.some(c=>c.grow>=1);return false}
const findFood=h=>memNearest(h,o=>foodReady(h,o));
const homeHouse=h=>{const r=memNearest(h,o=>o.type==='house'&&o.done);return r&&r[0]};
const restSpot=h=>{const r=memNearest(h,o=>(o.type==='bench'||o.type==='campfire')&&o.done);return r&&r[0]};
const SAFE={tree:.3,rock:.1,log:.3,stone:.2,bush:.5,food:.6,dog:.2,cow:.3,chicken:.1,human:.3,campfire:.4,bench:.3,house:.5,farm:.5,workbench:.4,furnace:.3,coal:.3,iron:.3,gold:.5,gem:.6,fossil:.5,chest:.7};
function learn(h,o){const k=h.known[o.type]||(h.known[o.type]={like:0,seen:W.time});k.inspected=true;let v=SAFE[o.type]||0;
 if(o.grumpy&&o.kind==='animal'&&Math.hypot(o.x-h.x,o.z-h.z)<2.6){v=-.6;h.hurt=1.2;h.n.energy=Math.max(0,h.n.energy-.08);o.yaw+=Math.PI;thought(h,'Hurt by a '+NAMES[o.type]);remember(h,'a '+NAMES[o.type]+' hurt me',-.6,'animals');aiEvent(h,'A '+NAMES[o.type].toLowerCase()+' just hurt you when you went up close to look at it.',1)}
 else{thought(h,'Looked closely at a '+NAMES[o.type]);remember(h,'I met a '+NAMES[o.type],Math.max(.1,v*.6),'curiosity');if(o.kind==='animal'||o.type==='human')aiEvent(h,'You just met a '+NAMES[o.type].toLowerCase()+' for the first time, up close. It seems '+(v>.25?'friendly':'harmless')+'.')}
 k.like=v;h.n.curiosity=Math.max(0,h.n.curiosity-.22);h.n.boredom=Math.max(0,h.n.boredom-.15);h.stats.learned++}
function collectNear(h){let got=0;for(const o of W.objs.slice()){if(o.kind!=='item'||Math.hypot(o.x-h.x,o.z-h.z)>2.6)continue;
 if(o.type==='chest'){h.inv.gold+=2;h.inv.gem+=1;h.disc.push('a treasure chest');thought(h,'Opened a treasure chest')}else{h.inv[o.type]++;if(!['coal','iron'].includes(o.type)||!h.disc.includes('some '+o.type))h.disc.push(o.type==='fossil'?'a fossil':'some '+o.type);thought(h,'Dug up '+(o.type==='fossil'?'a fossil':o.type))}
 const rare=['gold','gem','fossil','chest'].includes(o.type);remember(h,'I dug up '+(o.type==='chest'?'a treasure chest':o.type),rare?.9:.4,'digging');h.self.cnt.found++;if(rare)aiEvent(h,'You just dug up '+(o.type==='chest'?'a buried treasure chest':'a '+o.type)+' from the ground.');h.em.pride=Math.min(1,h.em.pride+(rare?.5:.15));h.n.curiosity=Math.max(0,h.n.curiosity-.2);
 floatText(h.x,2,h.z,'found '+o.type+'!');unreg(o);got++}return got}

/* ---------- movement over terrain (A*), tasks ---------- */
function collideH(h){for(const o of W.objs){if(!o.solid||o===h||o===h.ignore)continue;const dx=h.x-o.x,dz=h.z-o.z,d=Math.hypot(dx,dz),m=o.r+h.r;if(d<m&&d>.0001){h.x=o.x+dx/d*m;h.z=o.z+dz/d*m}}
 h.x=clamp(h.x,-N/2+3,N/2-3);h.z=clamp(h.z,-N/2+3,N/2-3);if(gy(h.x,h.z)<SEA-.4&&h.px!=null){h.x=h.px;h.z=h.pz}else{h.px=h.x;h.pz=h.z}}
const setTask=(h,t)=>{t.t=0;t.c=0;t.i=0;h.task=t};
function moveSeq(h,pts,after){if(!pts.length){after&&after();return}const p=pts[0];setTask(h,{k:'move',x:p[0],z:p[1],stop:.45,done:()=>moveSeq(h,pts.slice(1),after)})}
function moveToObj(h,o,stop,done,track){const dx=h.x-o.x,dz=h.z-o.z,d=Math.hypot(dx,dz)||1;setTask(h,{k:'move',x:o.x+dx/d*stop,z:o.z+dz/d*stop,stop:.5,tgt:o,track:track?stop:0,done})}
function runMove(h,t,dt){
 if(!t.p||(t.track&&t.tgt&&W.time-(t.rp||0)>2&&Math.hypot(t.tgt.x-t.lx,t.tgt.z-t.lz)>2)){if(t.track&&t.tgt){const dx=h.x-t.tgt.x,dz=h.z-t.tgt.z,d=Math.hypot(dx,dz)||1;t.x=t.tgt.x+dx/d*t.track;t.z=t.tgt.z+dz/d*t.track;t.lx=t.tgt.x;t.lz=t.tgt.z}
  t.rp=W.time;t.p=findPath(h.x,h.z,t.x,t.z);t.pi=0;if(!t.p){if(t.tgt)h.bad[t.tgt.id]=W.time+60;h.task=null;h.spd=0;return}}
 h.anim='walk';let wx=t.x,wz=t.z;if(t.pi<t.p.length){wx=t.p[t.pi].x;wz=t.p[t.pi].z}
 const dx=wx-h.x,dz=wz-h.z,d=Math.hypot(dx,dz);
 if(t.pi<t.p.length&&d<.5){t.pi++;return}
 const fd=Math.hypot(t.x-h.x,t.z-h.z);if(t.pi>=t.p.length&&fd<(t.stop||.5)){h.task=null;h.spd=0;t.done&&t.done(h);return}
 const dy=wrapA(Math.atan2(dx,dz)-h.yaw);h.yaw+=clamp(dy,-6*dt,6*dt);
 const g0=gy(h.x,h.z),sp=1.4*h.ht.spd*(1-Math.min(.45,slopeAt(h.x,h.z)*.3))*(g0<SEA-.05?.6:1)*(1-Math.min(.7,Math.abs(dy)*.35))*(W.rain>.5?.92:1)*(h.n.energy<.15?.6:1);
 const ox=h.x,oz=h.z;h.x+=Math.sin(h.yaw)*sp*dt;h.z+=Math.cos(h.yaw)*sp*dt;h.spd=sp;
 t.sd=(t.sd||0)+dt;if(t.sd>2){t.sd=0;if(Math.hypot(h.x-(t.ox||1e9),h.z-(t.oz||1e9))<.5){t.stuck=(t.stuck||0)+1;t.p=null;if(t.stuck>2){if(t.tgt)h.bad[t.tgt.id]=W.time+60;h.task=null}}t.ox=h.x;t.oz=h.z}}
function runTask(h,dt){const t=h.task;t.t+=dt;if(t.tgt&&t.tgt.gone){h.task=null;return}
 if(t.k==='move')runMove(h,t,dt);
 else if(t.k==='act'){h.anim=t.anim;h.spd*=.8;if(t.anim==='look')h.yaw+=2.1*dt;if(t.face){const dy=wrapA(Math.atan2(t.face.x-h.x,t.face.z-h.z)-h.yaw);h.yaw+=clamp(dy,-5*dt,5*dt)}
  t.c+=dt;h.at=t.c/t.cyc;if(t.c>=t.cyc){t.c-=t.cyc;t.i++;t.tick&&t.tick(h,t.i)}
  if(h.task===t&&(t.i>=t.n||(t.until&&t.until(h)))){h.task=null;t.done&&t.done(h)}}}
const act=(h,anim,cyc,n,o)=>setTask(h,Object.assign({k:'act',anim,cyc,n},o));

/* ---------- plans ---------- */
function plan(h){switch(h.goal){case'eat':return planEat(h);case'fish':return planFish(h);case'sleep':return planSleep(h);case'inspect':return planInspect(h);case'explore':return explore(h);case'work':return planWork(h);case'rest':return planRest(h);case'shelter':return planShelter(h);case'social':return planSocial(h);default:return act(h,'idle',1.2,1)}}
function explore(h,keep){let best=null,bd=1e9;const cs=6,M=N/cs;
 for(let i=0;i<M;i++)for(let j=0;j<M;j++){if(h.mem.visited[i+','+j])continue;const cx=(i+.5)*cs-N/2,cz=(j+.5)*cs-N/2;if(!landAt(cx,cz)||slopeAt(cx,cz)>1.2)continue;const d=Math.hypot(cx-h.x,cz-h.z);if(d<bd){bd=d;best=[cx,cz,i,j]}}
 if(!best){h.mem.visited={};h.n.curiosity=.1;return act(h,'idle',1,1)}
 if(keep!==true)thought(h,'Exploring');
 setTask(h,{k:'move',x:best[0],z:best[1],stop:1,done:()=>{h.mem.visited[best[2]+','+best[3]]=1;act(h,'look',1.2,3,{done:()=>{h.n.curiosity=Math.max(0,h.n.curiosity-.1)}})}})}
function planInspect(h){h.unknownQ=h.unknownQ.filter(o=>!o.gone&&h.known[o.type]&&!h.known[o.type].inspected);const o=h.unknownQ.find(q=>!(h.bad[q.id]>W.time));if(!o)return act(h,'idle',1,1);
 thought(h,'Going to look at the '+NAMES[o.type].toLowerCase());moveToObj(h,o,o.kind==='animal'?1.7:(o.r||.4)+.9,()=>act(h,'inspect',1.1,o.kind==='animal'||o.type==='human'?2:1,{face:o,done:()=>learn(h,o)}),o.kind==='animal')}
function planEat(h){
 if(h.inv.food>0&&h.n.hunger>.2){thought(h,'Eating');return act(h,'eat',1.1,2,{done:()=>{h.inv.food--;h.n.hunger=Math.max(0,h.n.hunger-.5);h.self.cnt.eat++;remember(h,'a good meal',.3,'eating');floatText(h.x,2,h.z,'yum')}})}
 const f=findFood(h);if(f){thought(h,'Going for food');return harvestTask(h,f[0])}
 if(shoreSpot(h)){thought(h,'Going to fish for food');return planFish(h)}
 thought(h,'Looking for food');return explore(h,true)}
function shoreSpot(h){let best=null,bd=1e9;for(let k=0;k<70;k++){const a=R()*TAU,r=3+R()*26,x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r;if(Math.abs(x)>N/2-4||Math.abs(z)>N/2-4||!landAt(x,z)||slopeAt(x,z)>.6)continue;
  for(let q=0;q<8;q++){const b=q/8*TAU,wx=x+Math.cos(b)*2,wz=z+Math.sin(b)*2;if(gy(wx,wz)<SEA-.25){const d=Math.hypot(x-h.x,z-h.z);if(d<bd){bd=d;best={x,z,wx,wz}}break}}}return best}
function planFish(h){const s=shoreSpot(h);if(!s)return explore(h,true);thought(h,'Going fishing...');
 setTask(h,{k:'move',x:s.x,z:s.z,stop:.6,done:()=>act(h,'fish',1.4,8,{face:{x:s.wx,z:s.wz},tick:h=>{if(R()<.5){h.inv.food++;h.stats.food++;h.self.cnt.fish++;floatText(h.x,2,h.z,'+1 fish');remember(h,'I caught a fish',.35,'fishing')}},until:h=>h.n.hunger<.15&&h.inv.food>=2,done:h=>{h.em.joy=Math.min(1,h.em.joy+.1)}})})}
function planSleep(h){const hs=homeHouse(h);let pts;
 if(hs&&(W.night>.4||W.rain>.4||h.n.energy<.5)){pts=[[hs.x,hs.z+2.8],[hs.x,hs.z+1.0],[hs.x-1.1,hs.z-.9]];h.ignore=hs;h.inHouse=hs;thought(h,'Going to bed...')}
 else{const cf=memNearest(h,o=>o.type==='campfire'&&o.done);pts=[cf?[cf[0].x+1.3,cf[0].z+.6]:[h.x,h.z]];h.inHouse=null;thought(h,'Going to sleep')}
 moveSeq(h,pts,()=>{thought(h,'Sleeping');h.ignore=null;act(h,'sleep',1,999,{tick:h=>{const near=memNearest(h,o=>o.type==='campfire'&&o.done&&Math.hypot(o.x-h.x,o.z-h.z)<3);
   h.n.energy=Math.min(1,h.n.energy+(h.inHouse?.04:near?.03:.022));h.n.hunger=Math.min(1,h.n.hunger+.0006);
   if(h.inHouse){h.credit.house=(h.credit.house||0)+1;if(h.credit.house%20===0){h.value.house+=.15;remember(h,'I slept well in the house',.5,'house')}}},until:h=>h.n.energy>=.93||h.n.hunger>.92})})}
function planRest(h){const s=restSpot(h);if(!s)return act(h,'idle',1,1);thought(h,s.type==='bench'?'Sitting on the bench for a while.':'Warming up by the fire.');
 moveSeq(h,[[s.type==='bench'?s.x:s.x+1.3,s.type==='bench'?s.z:s.z+.4]],()=>act(h,'sit',1,9,{tick:h=>{h.n.boredom=Math.max(0,h.n.boredom-.05);h.n.energy=Math.min(1,h.n.energy+.01);h.credit[s.type]=(h.credit[s.type]||0)+1;if(h.credit[s.type]%8===0){h.value[s.type]+=.12;remember(h,'relaxing at the '+NAMES[s.type],.4,s.type)}}}))}
function planShelter(h){const hs=homeHouse(h);if(!hs)return act(h,'idle',1,1);thought(h,'Sheltering from the rain');h.ignore=hs;
 moveSeq(h,[[hs.x,hs.z+2.8],[hs.x,hs.z+1.0],[hs.x+.6,hs.z-.4]],()=>{h.value.house+=.1;act(h,'sit',1,40,{until:()=>W.rain<.25,tick:h=>{h.n.boredom=Math.min(1,h.n.boredom+.004)},done:()=>{h.ignore=null}})})}
function planSocial(h){let b=null,bd=1e9;for(const o of W.humans)if(o!==h&&!o.held){const d=Math.hypot(o.x-h.x,o.z-h.z);if(d<bd){bd=d;b=o}}if(!b)return act(h,'idle',1,1);
 thought(h,'Going to talk with '+b.name);moveToObj(h,b,1.6,()=>chat(h,b),true)}

function chat(a,b){a.chatCool=b.chatCool=W.time+45;a.n.social=Math.max(0,a.n.social-.6);b.n.social=Math.max(0,b.n.social-.6);
 a.rel[b.id]=Math.min(1,(a.rel[b.id]||0)+.15);b.rel[a.id]=Math.min(1,(b.rel[a.id]||0)+.15);a.self.cnt.talk++;b.self.cnt.talk++;
 a.yaw=Math.atan2(b.x-a.x,b.z-a.z);b.yaw=Math.atan2(a.x-b.x,a.z-b.z);
 for(const id in a.mem.objs)if(!b.mem.objs[id]&&R()<.6)b.mem.objs[id]=a.mem.objs[id];for(const id in b.mem.objs)if(!a.mem.objs[id]&&R()<.6)a.mem.objs[id]=b.mem.objs[id];
 for(const t in a.known)if(!b.known[t])b.known[t]=Object.assign({},a.known[t],{inspected:true});for(const t in b.known)if(!a.known[t])a.known[t]=Object.assign({},b.known[t],{inspected:true});
 const give=(x,y)=>{if(x.inv.food>1&&y.n.hunger>.6&&(x.rel[y.id]||0)>.1){x.inv.food--;y.inv.food++;thought(x,'Sharing food with '+y.name);remember(x,'I shared food with '+y.name,.5,'friends')}};give(a,b);give(b,a);
 thought(a,'Talking with '+b.name);thought(b,'Talking with '+a.name);aiConvo(a,b);remember(a,'I talked with '+b.name,.45,'friends');remember(b,'I talked with '+a.name,.45,'friends');
 const tn=AI.on?9:3;act(a,'talk',1.2,tn,{face:b});act(b,'talk',1.2,tn,{face:a})}
function planWork(h){
 if(h.proj&&h.proj.obj.gone)h.proj=null;
 const w=nextWork(h);h.workLabel=workLabel(w);
 switch(w.k){
  case'start':{h.proj=startProject(h,w.t);if(!h.proj){thought(h,'No good building spot found');return explore(h,true)}return planBuild(h)}
  case'build':return planBuild(h);
  case'craft':return planCraft(h,w.r);
  case'smelt':return planSmelt(h);
  case'gather':return gather(h,w.res);
  case'dig':return planDig(h,w.res);
  default:{const t=chooseExtra(h);if(t){h.proj=startProject(h,t);if(h.proj)return planBuild(h)}return h.tl.pick>=1?planDig(h,'any'):explore(h,true)}}}
function planBuild(h){const pr=h.proj;if(!pr)return act(h,'idle',1,1);
 if(h.bad[pr.obj.id]>W.time){thought(h,'Choosing another building site');unreg(pr.obj);h.proj=null;return explore(h,true)}if(pr.i>=pr.blocks.length){finishProject(h,pr);return act(h,'idle',1,1)}
 const b=pr.blocks[pr.i],res=Object.keys(b.c)[0],amt=b.c[res];
 if(h.gatherTo&&h.inv[h.gatherRes]<h.gatherTo&&h.inv[h.gatherRes]<CAP)return gather(h,h.gatherRes);h.gatherTo=0;
 if(h.inv[res]<amt){h.gatherRes=res;let need=0;for(let k=pr.i;k<pr.blocks.length&&k<pr.i+6;k++)if(pr.blocks[k].c[res])need+=pr.blocks[k].c[res];h.gatherTo=Math.min(CAP,h.inv[res]+Math.max(amt,Math.min(need,3)));return gather(h,res)}
 const bw=blockPos(pr,b),dx=h.x-bw.x,dz=h.z-bw.z,dd=Math.hypot(dx,dz)||1;thought(h,'Building the '+pr.type+'...');
 setTask(h,{k:'move',x:bw.x+dx/dd*1.25,z:bw.z+dz/dd*1.25,stop:.5,tgt:pr.obj,done:()=>act(h,'build',1.1/h.ht.build,1,{face:bw,done:()=>placeBlock(h,pr)})})}
function nextWork(h){if(h.proj&&!h.proj.done)return{k:'build'};
 const aff=r=>!missing(h,r),lv={axe:h.tl.axe,pick:h.tl.pick};
 if(Sd('workbench')){for(const r of['pick1','axe1'])if(lv[RTOOL(r)]<1&&aff(r))return{k:'craft',r};if(Sd('furnace'))for(const r of['pick2','axe2'])if(lv[RTOOL(r)]===1&&aff(r))return{k:'craft',r}}
 if(Sd('furnace')&&h.inv.iron>0&&h.inv.coal>0)return{k:'smelt'};
 if(!Sx('campfire'))return{k:'start',t:'campfire'};
 if(!Sx('workbench'))return{k:'start',t:'workbench'};
 if(Sd('workbench')){for(const r of['pick1','axe1'])if(lv[RTOOL(r)]<1)return{k:'gather',res:missing(h,r)}}
 if(!Sx('house'))return{k:'start',t:'house'};
 if(!Sx('farm'))return{k:'start',t:'farm'};
 if(lv.pick>=1&&!Sx('furnace'))return{k:'start',t:'furnace'};
 if(Sd('furnace')&&(lv.pick<2||lv.axe<2)){if(h.inv.ingot<3){if(h.inv.iron+h.inv.ingot<3)return{k:'dig',res:'iron'};if(h.inv.coal<1)return{k:'dig',res:'coal'};return{k:'smelt'}}const r=lv.pick<2?'pick2':'axe2',m=missing(h,r);return m?{k:'gather',res:m}:{k:'craft',r}}
 return{k:'extra'}}
const workLabel=w=>w.k==='start'?'build a '+w.t:w.k==='craft'?'craft a '+RNAME[w.r]:w.k==='dig'?'dig for '+(w.res==='any'?'treasure':w.res):w.k==='smelt'?'smelt some iron':w.k==='gather'?'gather '+w.res:w.k==='build'?'keep building':'improve our home';
function chooseExtra(h){let best=null,bs=0;for(const t of['bench','campfire','house','farm']){if((h.count[t]||0)>=MAXW[t]||W.objs.filter(o=>o.type===t&&o.kind==='struct').length>=MAXW[t]*W.humans.length+1)continue;const s=(h.value[t]||.5)*(1+(h.pref[t]||0))*(.85+R()*.3);if(s>bs){bs=s;best=t}}return best}
function planCraft(h,r){const wb=memNearest(h,o=>o.type==='workbench'&&o.done);if(!wb)return explore(h,true);thought(h,'Crafting a '+RNAME[r]+'.');
 moveToObj(h,wb[0],1.3,()=>act(h,'build',.9,3,{face:wb[0],done:()=>{const rc=REC[r];if(missing(h,r))return;for(const k in rc)h.inv[k]-=rc[k];const tool=RTOOL(r);h.tl[tool]=r.endsWith('2')?2:1;tint(h);h.self.cnt.craft++;h.em.pride=Math.min(1,h.em.pride+.5);remember(h,'I crafted a '+RNAME[r],.8,'crafting');thought(h,'Crafted a '+RNAME[r]);aiEvent(h,'You just crafted a '+RNAME[r]+'.');floatText(h.x,2.2,h.z,RNAME[r]+'!')}}))}
function planSmelt(h){const f=memNearest(h,o=>o.type==='furnace'&&o.done);if(!f)return explore(h,true);thought(h,'Smelting iron.');
 moveToObj(h,f[0],1.3,()=>act(h,'build',1.2,3,{face:f[0],tick:h=>{if(h.inv.iron>0&&h.inv.coal>0){h.inv.iron--;h.inv.coal--;h.inv.ingot++;floatText(h.x,2,h.z,'+1 iron ingot')}},until:h=>!(h.inv.iron>0&&h.inv.coal>0),done:h=>{remember(h,'I smelted iron',.4,'crafting')}}))}
function planDig(h,res){if(h.tl.pick<1)return explore(h,true);
 const minH=res==='iron'?2.3:res==='coal'?1.2:res==='gold'||res==='gem'?4.4:1.0,r0=memNearest(h,o=>o.kind==='item'&&(res==='any'||o.type===res));
 if(r0)return harvestTask(h,r0[0]);
 let best=null,bd=1e9;for(let k=0;k<90;k++){const x=(R()*2-1)*(N/2-6),z=(R()*2-1)*(N/2-6),i=Math.round(z+N/2)*V+Math.round(x+N/2);if(T.H0[i]<minH||T.H[i]<SEA+.6||slopeAt(x,z)>1.4)continue;const key=Math.round(x/2)+','+Math.round(z/2);if(h.dug[key])continue;const d=Math.hypot(x-h.x,z-h.z);if(d<bd){bd=d;best={x,z,key}}}
 if(!best)return explore(h,true);h.dug[best.key]=1;thought(h,'Digging for '+(res==='any'?'treasure':res));
 setTask(h,{k:'move',x:best.x,z:best.z,stop:.8,done:()=>act(h,'dig',.95/(1+.5*h.tl.pick),7,{face:{x:best.x+Math.sin(h.yaw),z:best.z+Math.cos(h.yaw)},tick:h=>{editTerrain(best.x,best.z,1.2,.33,'dig');h.self.cnt.dig++;if(collectNear(h))h.task.n=0},until:h=>h.self.lastGot===W.time,done:h=>{collectNear(h)}})})}
function gather(h,res){const types={wood:['log','tree'],stone:['stone','rock'],food:['bush','food','cow','chicken','farm'],coal:['coal'],iron:['iron'],ingot:['ingot']}[res]||['tree'];
 if(res==='coal'||res==='iron'||res==='ingot'){const r0=memNearest(h,o=>o.type===res);return r0?harvestTask(h,r0[0],res):planDig(h,res==='ingot'?'iron':res)}
 const r=memNearest(h,o=>types.includes(o.type)&&!o.falling&&(res!=='food'||foodReady(h,o)));
 if(!r){if(res==='food'&&shoreSpot(h))return planFish(h);thought(h,'Looking for '+res);return explore(h,true)}
 thought(h,'Gathering '+res);return harvestTask(h,r[0],res)}
function harvestTask(h,o,res){const T0=o.type;
 if(o.kind==='item'||T0==='log'||T0==='stone'){return moveToObj(h,o,.6,()=>act(h,'pick',.9,1,{face:o,done:()=>{if(o.kind==='item'){collectNear(h);return}const k=T0==='log'?'wood':'stone';h.inv[k]=Math.min(CAP,h.inv[k]+(T0==='log'?2:1));h.stats[k]+=T0==='log'?2:1;floatText(h.x,2,h.z,'+'+(T0==='log'?2:1)+' '+k);unreg(o)}}))}
 if(T0==='tree'||T0==='rock'){const k=T0==='tree'?'wood':'stone',anim=T0==='tree'?'chop':'mine',lv=T0==='tree'?h.tl.axe:h.tl.pick;
  return moveToObj(h,o,o.r+.7,()=>act(h,anim,.85/(1+.5*lv),14,{face:o,tick:h=>{o.hp--;if(o.hp%2===0&&h.inv[k]<CAP){h.inv[k]++;h.stats[k]++;floatText(h.x,2,h.z,'+1 '+k)}h.self.cnt[T0==='tree'?'chop':'mine']++;h.n.energy=Math.max(0,h.n.energy-.002)},
   until:h=>o.gone||o.hp<=0||h.inv[k]>=CAP||(h.gatherTo&&h.gatherRes===k&&h.inv[k]>=h.gatherTo),done:h=>{if(o.hp<=0&&!o.gone){o.falling=1;o.solid=false;o.blockR=0;T.dirty=true}}}))}
 const stop=T0==='farm'?1.4:T0==='cow'?1.5:.8;
 return moveToObj(h,o,stop,()=>act(h,'pick',1.5,1,{face:o,done:()=>{
   if(T0==='bush'&&o.food>0){const g=Math.min(2,o.food);o.food-=g;h.inv.food+=g;h.stats.food+=g;if(o.food<=0)o.regrow=40;floatText(h.x,2,h.z,'+'+g+' food')}
   else if(T0==='food'){h.inv.food++;h.stats.food++;unreg(o);floatText(h.x,2,h.z,'+1 food')}
   else if((T0==='cow'||T0==='chicken')&&o.ready){o.ready=false;o.prod=0;h.inv.food++;h.stats.food++;h.known[T0].like=Math.min(1,h.known[T0].like+.05);floatText(h.x,2,h.z,'+1 '+(T0==='cow'?'milk':'egg'))}
   else if(T0==='farm'){let g=0;for(const c of o.crops)if(c.grow>=1){c.grow=.15;h.inv.food+=2;h.stats.food+=2;g++}if(g){h.credit.farm=(h.credit.farm||0)+1;if(h.n.hunger>.35){h.value.farm+=.2;remember(h,'the farm fed me',.5,'farming')}floatText(h.x,2,h.z,'harvest!')}}}}),T0==='cow'||T0==='chicken')}

/* ---------- consciousness: attention, appraisal, inner voice, reflection ---------- */
function ponder(h){const n=h.n,r=R(),E=h.epi;
 if(n.hunger>.65)return 'My stomach is rumbling.';if(n.energy<.25)return 'I can barely keep my eyes open.';if(h.mood<-.3)return 'I feel low. Maybe rest, or find a friend.';
 if(r<.25&&E.length){const m=E[(R()*E.length)|0];return 'I remember: '+m.txt+(m.val>0?'. That was good.':'. That was hard.')}
 if(r<.42)return h.self.id;if(r<.6)return 'Next I should '+(h.workLabel||'look around')+'.';
 if(r<.75)return W.night>.5?'The stars are out. So quiet.':W.rain>.5?'The rain sounds nice.':'The island is beautiful today.';
 if(r<.88){const ids=Object.keys(h.rel);if(ids.length){const o=W.byId[ids[(R()*ids.length)|0]];if(o)return 'I wonder how '+o.name+' is doing.'}}
 return 'Life here is simple, but I am making it better.'}
const NOUN={chop:'woodcutter',mine:'miner',build:'builder',dig:'digger',fish:'fisher',craft:'craftsperson',found:'treasure hunter',talk:'friendly soul',eat:'survivor'};
function reflect(h){const top=Object.entries(h.self.cnt).sort((a,b)=>b[1]-a[1])[0];
 if(top&&top[1]>2)h.self.id=(NOUN[top[0]]||'wanderer');
 const sums={};for(const e of h.epi)if(e.tag)sums[e.tag]=(sums[e.tag]||0)+e.val;for(const t in sums)h.pref[t]=clamp((h.pref[t]||0)+sums[t]*.04,-.5,.8);
 const best=Object.entries(sums).sort((a,b)=>b[1]-a[1])[0];return best&&best[1]>.3?'Reflecting... I realize I enjoy '+best[0]+'.':'Reflecting on who I am: '+h.self.id}

/* ---------- the brain: every second, attention picks the strongest drive ---------- */
function think(h){const n=h.n,em=h.em,now=W.time;see(h);
 if(h.proj&&h.proj.obj.gone)h.proj=null;h.unknownQ=h.unknownQ.filter(o=>!o.gone&&h.known[o.type]&&!h.known[o.type].inspected);
 em.joy+=(.45-em.joy)*.02;em.fear*=.96;em.sad*=.98;em.pride*=.985;
 const others=W.humans.filter(o=>o!==h),nearH=others.some(o=>Math.hypot(o.x-h.x,o.z-h.z)<7);n.social=clamp(n.social+(nearH?-.02:.004),0,1);
 h.mood=clamp(em.joy*.7+em.pride*.3-em.fear*.6-em.sad*.7-(n.hunger>.8?.2:0)-(n.energy<.15?.2:0)-(n.social>.8?.15:0),-1,1);
 const c={},pf=t=>h.pref[t]||0;
 c.eat=n.hunger<.5?n.hunger*.6:.3+(n.hunger-.5)*2.4;
 c.fish=(n.hunger>.35&&h.inv.food<1)?n.hunger*.55*(1+pf('fishing')):0;
 c.sleep=Math.pow(1-n.energy,1.6)*1.5+(W.night>.5&&n.energy<.8?.35:0);
 c.inspect=h.unknownQ.some(o=>!(h.bad[o.id]>now))?(1.4+n.curiosity*.3)*(h.ht.cur>1?1.1:1):0;
 c.explore=n.curiosity*.85*h.ht.cur*(.7+h.tr.cur*.6);
 c.work=(.5+n.boredom*.35)*h.ht.work*(.7+h.tr.dil*.6)*(W.night>.5?.55:1)+(h.proj?.12:0);
 c.shelter=(W.rain>.5&&homeHouse(h))?.9:0;
 c.rest=restSpot(h)?n.boredom*.85*(n.energy<.5?1.2:1):0;
 c.social=(others.length&&now>h.chatCool)?n.social*(.5+h.tr.soc*.9):0;
 if(h.aiBias&&now<h.aiBias.until&&c[h.aiBias.goal]!=null)c[h.aiBias.goal]+=.55;
 let best='work',bv=-1;for(const k in c){const v=c[k]+(k===h.goal?.15:0);if(v>bv){bv=v;best=k}}
 if(best!==h.goal&&(now-h.gt>4||c[best]>.9)){h.goal=best;h.gt=now;h.task=null;h.sameT=0;h.ignore=null;n.boredom=Math.max(0,n.boredom-.06)}
 h.focus=best;
 for(const o of W.objs)if(o.type==='campfire'&&o.done&&Math.hypot(o.x-h.x,o.z-h.z)<3.5&&(W.night>.4||W.rain>.4||n.boredom>.3)){n.boredom=Math.max(0,n.boredom-.012);h.credit.campfire=(h.credit.campfire||0)+1;if(h.credit.campfire%15===0){h.value.campfire+=.12;remember(h,'the campfire kept me company',.4,'campfire')}break}
 if(AI.on&&h.anim!=='sleep'&&!h.held){h.aiT-=1;if(h.aiT<=0){h.aiT=40+R()*40;aiIdle(h)}}
 h.reflT-=1;if(h.reflT<=0){h.reflT=55+R()*20;reflect(h)}}

/* ---------- puppet animation: only bone rotations ---------- */
const BN=['armL','armR','legL','legR','head','body'];
function poseH(h,dt){const B=h.B,tg={},S=(n,x,y,z)=>{tg[n]=[x||0,y||0,z||0]},k=Math.min(1,dt*9);
 const a=h.anim,u=h.at%1,am=Math.min(1,h.spd/1.4),w=Math.sin(h.ph);let by=0,brx=0,tool='';
 const swing=u<.55?u/.55:u<.72?1-(u-.55)/.17:0;
 S('legL',-w*.8*am);S('legR',w*.8*am);S('armL',w*.7*am,0,-.05);S('armR',-w*.7*am,0,.05);S('body',.03+Math.sin(W.time*2)*.01,w*.1*am,0);S('head',0,0,0);by=Math.abs(w)*.03*am;
 if(a==='chop'||a==='mine'||a==='dig'){const r=swing,big=a==='chop'?2.5:2.2;tool=a==='chop'?'axe':'pick';S('armL',-(.3+big*r),0,-.1);S('armR',-(.3+big*r),0,.1);S('body',.15+.4*(1-r),0,0);S('legL',-.2);S('legR',-.2);by=-.03}
 else if(a==='build'){const r=Math.abs(Math.sin(u*Math.PI*4));tool='hammer';S('armR',-(1.1+.9*r),0,.1);S('armL',-.9,0,-.1);S('body',.3);S('legL',-.5);S('legR',-.3);by=-.04}
 else if(a==='pick'){S('body',1.0);S('legL',-.2);S('legR',-.2);S('armL',-1.1);S('armR',-1.1);S('head',-.5);by=-.05}
 else if(a==='eat'){S('armR',-2.0+Math.sin(W.time*8)*.12,0,.2);S('head',.1+Math.sin(W.time*8)*.06)}
 else if(a==='inspect'){S('body',.25);S('head',.25,Math.sin(W.time*1.5)*.5,0);S('armL',-.6)}
 else if(a==='look'){S('head',0,Math.sin(W.time*2.4)*1.0,0)}
 else if(a==='talk'){S('head',0,Math.sin(W.time*2)*.3,0);S('armR',-.9+Math.sin(W.time*5)*.4,0,.2)}
 else if(a==='fish'){tool='rod';S('armR',-1.2);S('armL',-.5);S('body',.1)}
 else if(a==='sit'){S('legL',-1.5);S('legR',-1.5);S('armL',-.6,0,-.1);S('armR',-.6,0,.1);by=-.33}
 else if(a==='sleep'){S('armL',0,0,-.2);S('armR',0,0,.2);S('head',0,0,.15);brx=-1.5;by=.2}
 else if(a==='hurt'){S('body',-.3);S('armL',-.5,0,-.9);S('armR',-.5,0,.9);S('head',-.3)}
 else if(a==='held'){S('armL',-2.7,0,-.3);S('armR',-2.7,0,.3);S('legL',.3+Math.sin(W.time*7)*.2);S('legR',.3-Math.sin(W.time*7)*.2)}
 else if(a==='idle'){S('head',0,Math.sin(W.time*.7+h.id)*.3,0)}
 for(const n of BN){const t=tg[n]||[0,0,0],o=B[n];o.rotation.x+=(t[0]-o.rotation.x)*k;o.rotation.y+=(t[1]-o.rotation.y)*k;o.rotation.z+=(t[2]-o.rotation.z)*k}
 B.root.position.y+=(by-B.root.position.y)*k;B.root.rotation.x+=(brx-B.root.rotation.x)*k;
 for(const t of['axe','pick','hammer','rod'])B[t].visible=t===tool;
 h.mesh.position.set(h.x,gy(h.x,h.z)+h.lift,h.z);h.mesh.rotation.y=h.yaw}
function stepHuman(h,dt){
 if(h.held){h.anim='held';h.spd=0;poseH(h,dt);return}
 const n=h.n;if(h.anim!=='sleep')n.energy=Math.max(0,n.energy-dt*.0016*(W.night>.5?1.5:1));
 n.hunger=Math.min(1,n.hunger+dt*.0028*(W.rain>.5?1.15:1));n.curiosity=Math.min(1,n.curiosity+dt*.0035);
 h.sameT+=dt;n.boredom=Math.min(1,n.boredom+dt*(h.sameT>25?.006:.002));
 if(h.sayT>0)h.sayT-=dt;h.sT+=dt;if(h.sT>.4){h.sT=0;see(h)}h.tk-=dt;if(h.tk<=0){h.tk=1;think(h)}
 if(h.hurt>0){h.hurt-=dt;h.anim='hurt';h.spd=0}
 else{if(!h.task)plan(h);if(h.task)runTask(h,dt);else{h.anim='idle';h.spd*=.8}}
 collideH(h);h.ph+=dt*h.spd*4.2;poseH(h,dt)}

/* ---------- animals ---------- */
function stepAnimal(a,dt){if(a.held){a.moving=false;return}
 a.prod+=dt;if(!a.ready&&a.type!=='dog'&&a.prod>(a.type==='cow'?45:35))a.ready=true;
 a.wt-=dt;if(a.wt<=0){a.wt=2+R()*5;if(R()<.3)a.tx=null;else{let tx=a.x+(R()-.5)*14,tz=a.z+(R()-.5)*14;
  if(a.type==='dog'&&R()<.5&&W.humans.length){let b=W.humans[0],bd=1e9;for(const h of W.humans){const d=Math.hypot(h.x-a.x,h.z-a.z);if(d<bd){bd=d;b=h}}if(bd<18){tx=b.x+(R()-.5)*3;tz=b.z+(R()-.5)*3}}
  if(landAt(tx,tz)&&slopeAt(tx,tz)<.9&&Math.abs(tx)<N/2-4&&Math.abs(tz)<N/2-4){a.tx=tx;a.tz=tz}else a.tx=null}}
 a.moving=false;if(a.tx!=null){const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);if(d<.4)a.tx=null;else{a.yaw+=clamp(wrapA(Math.atan2(dx,dz)-a.yaw),-3*dt,3*dt);const nx=a.x+Math.sin(a.yaw)*a.speed*dt,nz=a.z+Math.cos(a.yaw)*a.speed*dt;if(gy(nx,nz)>SEA+.1&&slopeAt(nx,nz)<1.3){a.x=nx;a.z=nz;a.moving=true}else a.tx=null}}
 for(const o of W.objs){if(!o.solid)continue;const dx=a.x-o.x,dz=a.z-o.z,d=Math.hypot(dx,dz),m=o.r+a.r;if(d<m&&d>.001){a.x=o.x+dx/d*m;a.z=o.z+dz/d*m}}
 a.x=clamp(a.x,-N/2+3,N/2-3);a.z=clamp(a.z,-N/2+3,N/2-3);
 a.ph+=dt*(a.moving?a.speed*(a.type==='chicken'?10:6):0);const am=a.moving?.7:0,B=a.B;
 for(const[nm,off]of[['legFL',0],['legBR',0],['legFR',Math.PI],['legBL',Math.PI]])if(B[nm])B[nm].rotation.x+=((Math.sin(a.ph+off)*am)-B[nm].rotation.x)*.3;
 if(B.tail)B.tail.rotation.y=Math.sin(W.time*(a.type==='dog'?9:2))*.5;
 if(a.type==='chicken'&&!a.moving)B.head.rotation.x=Math.max(0,Math.sin(W.time*5+a.ph))*.7;else if(B.head&&a.type!=='chicken')B.head.rotation.x=a.moving?0:Math.sin(W.time*.8+a.ph)*.25;
 a.mesh.rotation.y=a.yaw}

/* ---------- simulation step ---------- */
const mRipe=mat('#f0b030',.7);
function simStep(dt){W.time+=dt;aiTick();W.tod+=dt/W.DAY;if(W.tod>=1){W.tod-=1;W.day++}
 const el=Math.sin((W.tod-.25)*TAU);W.night=smooth(clamp((-el+.1)/.4,0,1));
 W.rainWait-=dt;if(W.rainWait<=0){if(W.rainT){W.rainT=0;W.rainWait=220+R()*300}else{W.rainT=1;W.rainWait=60+R()*90}}
 W.rain+=(W.rainT-W.rain)*Math.min(1,dt*.8);
 if(T.dirty){rebuildBlocked()}
 for(const o of W.objs.slice()){
  if(o.held)o.y+=(.8-o.y)*Math.min(1,dt*10);else if(o.y>0||o.vy){o.vy-=16*dt;o.y+=o.vy*dt;if(o.y<=0){o.y=0;o.vy=0}}
  if(o.falling){o.falling+=dt;o.mesh.rotation.z=Math.min(1.5,o.falling*1.6);if(o.falling>1.3)unreg(o)}
  if(o.type==='bush'&&o.regrow>0){o.regrow-=dt;if(o.regrow<=0)o.food=3}
  if(o.type==='farm'&&o.done)for(const c of o.crops){c.grow=Math.min(1,c.grow+dt/38);const s=.1+c.grow*.9;for(const m of c.ms){m.scale.setScalar(s);m.material=c.grow>=1?mRipe:mC}}
  if(o.flames){const f=Math.sin(W.time*14+o.id);o.flames.forEach((m,i)=>m.scale.set(.9,1.3+.4*Math.sin(W.time*12+i*2+f),.9))}}
 for(const h of W.humans.slice())stepHuman(h,dt);
 for(const a of W.animals.slice())stepAnimal(a,dt);
 for(const p of W.pops){p.t+=dt;p.g.scale.setScalar(Math.min(1,.3+p.t*3.4))}W.pops=W.pops.filter(p=>p.t<.3);
 W.treeT+=dt;if(W.treeT>60){W.treeT=0;if(W.objs.filter(o=>o.type==='tree').length<90){const x=(R()*2-1)*(N/2-6),z=(R()*2-1)*(N/2-6);if(gy(x,z)>1&&slopeAt(x,z)<.6){const t=mkTree(x,z);t.mesh.scale.setScalar(.3);W.pops.push({g:t.mesh,t:0})}}}
 for(const o of W.objs){if(o.type==='human')continue;o.mesh.position.set(o.x,gy(o.x,o.z)+o.y,o.z);if(o.kind==='animal')o.mesh.rotation.y=o.yaw}}
