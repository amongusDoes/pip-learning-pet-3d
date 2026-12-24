/* ===== Pixel Earth: terrain, climate, ecology and a settlement that grows through the ages ===== */
const N=80,NN=N*N,SEA=4,TAU=Math.PI*2;
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let R=(typeof __SEED==='number')?mulberry(__SEED):Math.random;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),pick=a=>a[(R()*a.length)|0];
function hash2(ix,iz,s){let h=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=smooth(fx),v=smooth(fz);return lerp(lerp(hash2(ix,iz,s),hash2(ix+1,iz,s),u),lerp(hash2(ix,iz+1,s),hash2(ix+1,iz+1,s),u),v)}
function fbm(x,z,s,o){o=o||4;let a=.5,f=1,t=0,n=0;for(let i=0;i<o;i++){t+=a*vnoise(x*f,z*f,s+i*17);n+=a;a*=.5;f*=2}return t/n}
const H=new Uint8Array(NN),BM=new Uint8Array(NN),OB=new Uint8Array(NN),OA=new Uint8Array(NN),DC=new Uint8Array(NN),BLK=new Uint8Array(NN),BID=new Int16Array(NN),ORE=new Uint8Array(NN),TMP=new Float32Array(NN),MOI=new Float32Array(NN),CLAIM=new Int32Array(NN);
const S={seed:1,tod:.3,day:1,time:0,rain:0,rainT:0,rainWait:150,night:0,speed:1,season:0};
const C={stock:{},blds:[],ents:[],era:0,birthT:40,log:[],found:[],tech:{},cx:N/2,cy:N/2,nid:1,planT:0,planFail:{}};
const B={WATER:0,SAND:1,GRASS:2,FOREST:3,TAIGA:4,TUNDRA:5,DESERT:6,SAVANNA:7,ROCK:8,SNOW:9};
const OBJ={1:{n:'oak',res:'wood',a:3,blk:1},2:{n:'pine',res:'wood',a:3,blk:1},3:{n:'palm',res:'wood',a:2,blk:1},4:{n:'cactus',res:'',a:1,blk:1},5:{n:'berry bush',res:'food',a:3,blk:0},6:{n:'rock',res:'stone',a:3,blk:1},7:{n:'acacia',res:'wood',a:2,blk:1}};
const TREES=[1,2,3,7];
const rhOf=i=>H[i]<SEA?SEA-1:H[i],inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
const SEASONS=['Spring','Summer','Autumn','Winter'],ERAS=['Foraging','Settlement','Village','Craft Age','Metal Age','Town','Trade Age'];
function logEv(t){C.log.unshift({t,d:S.day});if(C.log.length>12)C.log.pop()}
function biomeAt(i){const h=H[i];if(h<SEA)return 0;if(h===SEA)return 1;const t=TMP[i],m=MOI[i];
 if(h>=SEA+9)return t<.7?9:8;if(h>=SEA+5)return t<.3?9:8;
 if(t<.2)return 5;if(t<.38)return 4;if(t>.72&&m<.4)return 6;if(t>.6&&m<.5)return 7;if(m>.55)return 3;return 2}
function recomputeBiomes(){for(let i=0;i<NN;i++)BM[i]=biomeAt(i)}
function rebuildBlock(){BLK.fill(0);BID.fill(0);for(let i=0;i<NN;i++)if(OB[i]&&OBJ[OB[i]].blk)BLK[i]=1;
 C.blds.forEach((b,k)=>{for(let y=0;y<b.w;y++)for(let x=0;x<b.w;x++){const i=(b.y+y)*N+b.x+x;BID[i]=b.id;if(b.type!=='farm'&&b.type!=='dock')BLK[i]=1}})}
function carveRiver(rr){const cand=[];for(let i=0;i<NN;i++){const y=(i/N)|0,x=i%N;if(H[i]>=SEA+3&&H[i]<=SEA+6&&y<N*.5&&Math.hypot(x-N/2,y-N/2)<24)cand.push(i)}
 if(!cand.length)return;let cur=cand[(rr()*cand.length)|0];const seen=new Set([cur]),path=[cur];
 for(let k=0;k<170&&H[cur]>=SEA;k++){let best=-1,bh=99;const cx=cur%N,cy=(cur/N)|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(!inb(nx,ny))continue;const j=ny*N+nx;if(seen.has(j))continue;const h=H[j]+rr()*.6;if(h<bh){bh=h;best=j}}
  if(best<0)break;if(bh>H[cur]+1.2){const ox=cx-N/2,oy=cy-N/2,dd=Math.hypot(ox,oy)||1;best=clamp(Math.round(cy+oy/dd),0,N-1)*N+clamp(Math.round(cx+ox/dd),0,N-1);if(seen.has(best))break}
  seen.add(best);path.push(best);cur=best}
 const L=path.length,h0=H[path[0]];path.forEach((p,k)=>{const bed=Math.round(lerp(Math.min(h0,SEA+3),SEA-1,smooth(clamp(k/(L*.65),0,1))));H[p]=Math.min(H[p],bed)})}
function genWorld(seed){S.seed=seed;const rr=mulberry(seed*31+5),R0=22;
 OB.fill(0);OA.fill(0);DC.fill(0);ORE.fill(0);CLAIM.fill(0);C.blds=[];C.ents=[];C.nid=1;C.stock={wood:0,stone:0,food:10,coal:0,ore:0,iron:0,gold:0,gem:0};C.era=0;C.log=[];C.found=[];C.tech={};C.birthT=40;C.planFail={};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,fx=x-N/2,fy=y-N/2,d=Math.hypot(fx,fy)+(fbm(x*.05,y*.05,seed+9,3)-.5)*14,isl=smooth(clamp((R0-d)/10+.5,0,1));
  const base=fbm(x*.07,y*.07,seed,4),mt=clamp((-fy+2)/14,0,1)*clamp((R0+6-d)/12,0,1)*isl,rg=1-Math.abs(fbm(x*.06+5,y*.06,seed+5,3)*2-1);
  let hf=-3.4+isl*(4.6+(base-.5)*2.4)+mt*(2+rg*9);const dc=Math.hypot(fx,fy-4);if(dc<7)hf=Math.max(hf,lerp(1,hf,clamp((dc-3)/4,0,1)));H[i]=clamp(Math.round(hf)+SEA,0,15)}
 carveRiver(rr);
 {const sx=Math.round(N/2-9+rr()*4),sy=Math.round(N/2+8+rr()*4);for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const d=Math.hypot(dx,dy),i=(sy+dy)*N+sx+dx;if(d<=1.5)H[i]=SEA-2;else if(d<=2.6&&H[i]>=SEA)H[i]=Math.min(H[i],SEA-1)}}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,lat=y/N;TMP[i]=clamp(.08+lat*.9+(fbm(x*.04,y*.04,seed+21,3)-.5)*.3-Math.max(0,H[i]-SEA-3)*.045,0,1);
  let wet=0;for(let dy=-3;dy<=3&&!wet;dy++)for(let dx=-3;dx<=3;dx++){const nx=x+dx,ny=y+dy;if(inb(nx,ny)&&H[ny*N+nx]<SEA){wet=1;break}}MOI[i]=clamp(fbm(x*.06,y*.06,seed+33,3)*.9+.05+wet*.18-TMP[i]*.05,0,1)}
 recomputeBiomes();
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,b=BM[i],r=rr(),near=Math.hypot(x-N/2,y-N/2-4)<4.5;if(b===0)continue;
  if(!near){let o=0;
   if(b===3)o=r<.34?1:r<.37?5:0;else if(b===2)o=r<.045?1:r<.075?5:r<.085?6:0;else if(b===4)o=r<.3?2:r<.33?6:0;else if(b===5)o=r<.05?2:r<.1?6:0;
   else if(b===6)o=r<.04?4:r<.06?6:0;else if(b===7)o=r<.06?7:r<.085?5:0;else if(b===1)o=(TMP[i]>.5&&r<.04)?3:0;else if(b===8)o=r<.07?6:0;
   if(o){OB[i]=o;OA[i]=OBJ[o].a}}
  if(!OB[i]&&(b===2||b===3||b===7)&&rr()<.09)DC[i]=1+((rr()*3)|0);
  if(H[i]>=SEA+4){const q=rr();ORE[i]=q<.06?1:q<.095?2:q<.107?3:q<.115?4:0}}
 rebuildBlock();
 const spawn=(kind,test,n)=>{for(let k=0,c=0;k<500&&c<n;k++){const x=2+((rr()*(N-4))|0),y=2+((rr()*(N-4))|0),i=y*N+x;if(!BLK[i]&&H[i]>=SEA&&test(BM[i])&&Math.hypot(x-N/2,y-N/2-4)>8){addAnimal(kind,x+.5,y+.5);c++}}};
 spawn('deer',b=>b===2||b===3||b===4,9);spawn('rabbit',b=>b===2||b===3||b===7,12);spawn('goat',b=>b===8,5);
 let sx=N/2,sy=N/2+4;for(let r=0;r<10;r++){let ok=false;for(let k=0;k<16&&!ok;k++){const a=k/16*TAU,x=Math.round(N/2+Math.cos(a)*r),y=Math.round(N/2+4+Math.sin(a)*r),i=y*N+x;if(H[i]>=SEA+1&&H[i]<=SEA+3&&!BLK[i]&&BM[i]!==8){sx=x;sy=y;ok=true}}if(ok)break}
 C.cx=sx+.5;C.cy=sy+.5;for(let k=0;k<4;k++)addHuman(C.cx+(k%2)*1.2-.6,C.cy+((k/2)|0)*1.2,null);
 S.tod=.3;S.day=1;S.time=0;S.rain=0;S.rainT=0;S.rainWait=150;logEv('A small band arrives on the shore')}
/* ---------- terrain edits (player tools and mining) ---------- */
function setH(x,y,h){if(!inb(x,y))return;const i=y*N+x;h=clamp(h,0,15);if(h===H[i])return;H[i]=h;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(inb(x+dx,y+dy)){const j=(y+dy)*N+x+dx;BM[j]=biomeAt(j)}}
 if(OB[i]&&(H[i]<SEA||BM[i]===0)){OB[i]=0;OA[i]=0}if(DC[i]&&H[i]<SEA)DC[i]=0;rebuildBlock()}
function expandLand(){const c=new Uint8Array(H);let n=0;for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){const i=y*N+x;if(c[i]>=SEA)continue;let near=false;for(let dy=-2;dy<=2&&!near;dy++)for(let dx=-2;dx<=2;dx++)if(c[(y+dy)*N+x+dx]>=SEA+1&&Math.hypot(dx,dy)<=2){near=true;break}
  if(near){H[i]=SEA+(fbm(x*.1,y*.1,S.seed+41,2)>.55?1:0);n++}}
 recomputeBiomes();for(let i=0;i<NN;i++)if(c[i]<SEA&&H[i]>=SEA&&!OB[i]){const b=BM[i],r=R();let o=0;if(b===3)o=r<.3?1:0;else if(b===2)o=r<.06?1:r<.09?5:0;else if(b===4)o=r<.25?2:0;else if(b===7)o=r<.06?7:0;else if(b===6)o=r<.04?4:0;else if(b===1)o=(TMP[i]>.5&&r<.04)?3:0;if(o){OB[i]=o;OA[i]=OBJ[o].a}}
 rebuildBlock();return n}
/* ---------- pathfinding on the tile grid ---------- */
const walkable=i=>H[i]>=SEA-1&&!BLK[i];
function findPath(sx,sy,tx,ty){sx=clamp(sx|0,0,N-1);sy=clamp(sy|0,0,N-1);tx=clamp(tx|0,0,N-1);ty=clamp(ty|0,0,N-1);const S0=sy*N+sx,G=ty*N+tx;if(S0===G)return[];if(!walkable(G))return null;
 const g=new Float32Array(NN).fill(1e9),from=new Int32Array(NN).fill(-1),f=new Float32Array(NN),closed=new Uint8Array(NN),heap=[];
 const hh=(x,y)=>{const dx=Math.abs(x-tx),dy=Math.abs(y-ty);return Math.max(dx,dy)+.414*Math.min(dx,dy)};
 const push=n=>{heap.push(n);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(f[heap[p]]<=f[heap[k]])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let l=2*k+1,r=l+1,m=k;if(l<heap.length&&f[heap[l]]<f[heap[m]])m=l;if(r<heap.length&&f[heap[r]]<f[heap[m]])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
 g[S0]=0;f[S0]=hh(sx,sy);push(S0);let it=0;
 while(heap.length&&it++<9000){const c=pop();if(closed[c])continue;closed[c]=1;if(c===G)break;const cx=c%N,cy=(c/N)|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=N||ny>=N)continue;const j=ny*N+nx;if(closed[j]||!walkable(j))continue;
   const dh=Math.abs(rhOf(j)-rhOf(c));if(dh>1)continue;if(dx&&dy&&(!walkable(cy*N+nx)||!walkable(ny*N+cx)))continue;
   const ng=g[c]+(dx&&dy?1.414:1)+(H[j]<SEA?1.2:0)+dh*.5;if(ng<g[j]){g[j]=ng;from[j]=c;f[j]=ng+hh(nx,ny);push(j)}}}
 if(from[G]<0)return null;const pts=[];let c=G;while(c!==S0&&c>=0){pts.push({x:c%N+.5,y:((c/N)|0)+.5});c=from[c]}return pts.reverse()}
/* ---------- creatures ---------- */
const NAMES_H=['Mira','Taro','Lena','Oskar','Yuki','Bram','Ines','Kai','Nora','Felix','Sana','Leo','Ava','Ravi','Elsa','Jonas','Maya','Teo','Iris','Noel'],ROLES=['gatherer','builder','hunter','farmer','miner','gatherer'];
const RW={gatherer:{gather:1.4,build:.8,food:.9,farm:.6,mine:.5},builder:{gather:.9,build:1.6,food:.6,farm:.5,mine:.5},hunter:{gather:.6,build:.5,food:1.6,farm:.7,mine:.4},farmer:{gather:.7,build:.6,food:1.2,farm:1.8,mine:.4},miner:{gather:.9,build:.6,food:.6,farm:.4,mine:1.8}};
function addEnt(t,kind,x,y){const e={id:C.nid++,t,kind,x,y,dx:1,ph:Math.random()*6,path:null,pi:0,job:null};C.ents.push(e);return e}
function addHuman(x,y,role){const e=addEnt('h','human',x,y),n=C.ents.filter(q=>q.t==='h').length-1;Object.assign(e,{name:NAMES_H[(n+Math.floor(R()*3))%NAMES_H.length],role:role||ROLES[n%ROLES.length],hunger:.2+R()*.3,carry:null,sleep:false,home:0,anim:0,wait:0,bad:{}});return e}
function addAnimal(kind,x,y){const e=addEnt('a',kind,x,y);Object.assign(e,{wt:0,tx:null,ty:0,anim:0});return e}
const popN=()=>C.ents.filter(e=>e.t==='h').length;
/* ---------- buildings: what the settlement can make, era by era ---------- */
const BT={campfire:{w:1,cost:{wood:3},work:6,cap:0},tent:{w:1,cost:{wood:4},work:8,cap:2},storehouse:{w:2,cost:{wood:8,stone:2},work:14,cap:0},farm:{w:2,cost:{wood:4},work:8,cap:0},hut:{w:2,cost:{wood:10,stone:4},work:16,cap:4},
 workshop:{w:2,cost:{wood:12,stone:8},work:20,cap:0},mine:{w:2,cost:{wood:10,stone:6},work:20,cap:0},furnace:{w:1,cost:{stone:12},work:16,cap:0},house:{w:2,cost:{wood:16,stone:12,iron:2},work:26,cap:6},market:{w:2,cost:{wood:20,stone:10,iron:3},work:30,cap:0},dock:{w:2,cost:{wood:15,iron:2},work:22,cap:0}};
const bdone=t=>C.blds.filter(b=>b.type===t&&b.prog>=1).length,bany=t=>C.blds.filter(b=>b.type===t).length;
const capacity=()=>C.blds.reduce((s,b)=>s+(b.prog>=1?BT[b.type].cap:0),0);
function spotOk(type,x,y,w){let mn=99,mx=0;for(let dy=-1;dy<=w;dy++)for(let dx=-1;dx<=w;dx++){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))return false;const i=ny*N+nx,inside=dx>=0&&dy>=0&&dx<w&&dy<w;
  if(inside){if(H[i]<SEA||(BM[i]>=8&&type!=='mine')||BM[i]===9||BID[i]||(BLK[i]&&!(OB[i]&&OBJ[OB[i]].blk)))return false;mn=Math.min(mn,H[i]);mx=Math.max(mx,H[i])}else if(BID[i])return false}
 if(mx-mn>1)return false;
 if(type==='mine'){let rock=false;for(let dy=-2;dy<=w+1;dy++)for(let dx=-2;dx<=w+1;dx++){const nx=x+dx,ny=y+dy;if(inb(nx,ny)&&BM[ny*N+nx]>=8&&H[ny*N+nx]>=SEA+4)rock=true}return rock}
 if(type==='dock'){let wet=false;for(let dy=-1;dy<=w;dy++)for(let dx=-1;dx<=w;dx++){const nx=x+dx,ny=y+dy;if(inb(nx,ny)&&H[ny*N+nx]<SEA-1)wet=true}return wet}return true}
function findSpot(type){const w=BT[type].w,cx=Math.round(C.cx-w/2),cy=Math.round(C.cy-w/2);let best=null,bd=1e9;
 for(let y=2;y<N-3;y++)for(let x=2;x<N-3;x++){const d=Math.hypot(x-cx,y-cy),minD=type==='campfire'?0:2;if(d>(type==='mine'||type==='dock'?34:20)||d<minD||d>=bd)continue;if(spotOk(type,x,y,w)){bd=d;best={x,y}}}return best}
function startSite(type){const s=findSpot(type);if(!s)return null;const w=BT[type].w;let mn=99;for(let dy=0;dy<w;dy++)for(let dx=0;dx<w;dx++){mn=Math.min(mn,H[(s.y+dy)*N+s.x+dx])}
 for(let dy=0;dy<w;dy++)for(let dx=0;dx<w;dx++){const i=(s.y+dy)*N+s.x+dx;if(H[i]!==mn)H[i]=mn;if(OB[i]){if(TREES.includes(OB[i]))C.stock.wood+=1;OB[i]=0;OA[i]=0}DC[i]=0}
 const b={id:C.nid++,type,x:s.x,y:s.y,w,prog:0,paid:false,workers:0,crop:0};C.blds.push(b);recomputeBiomes();rebuildBlock();return b}
function nextBuilding(){const pop=popN(),cap=capacity(),n=bany,d=bdone;
 if(!n('campfire'))return'campfire';
 if(cap<pop+1&&n('tent')<6&&!d('hut'))return'tent';
 if(!n('storehouse')&&pop>=3)return'storehouse';
 if(n('storehouse')&&n('farm')<Math.min(4,Math.ceil(pop/4)))return'farm';
 if(d('storehouse')&&cap<pop+2&&n('hut')<8&&n('farm'))return'hut';
 if(n('hut')&&!n('workshop'))return'workshop';
 if(d('workshop')&&!n('mine'))return'mine';
 if(d('mine')&&!n('furnace'))return'furnace';
 if(d('furnace')&&C.stock.iron>=2&&cap<pop+2&&n('house')<10)return'house';
 if(n('house')>=2&&!n('market'))return'market';
 if(d('market')&&!n('dock'))return'dock';
 return null}
function completeBuilding(b){b.prog=1;const t=b.type;logEv('Finished a '+t);
 if(t==='workshop')C.tech.stone=1;if(t==='mine')C.tech.mine=1;if(t==='furnace')C.tech.smelt=1;if(t==='market')C.tech.trade=1;
 const e=C.era;C.era=bdone('market')||bdone('dock')?6:bdone('house')?5:C.tech.smelt&&C.stock.iron+(C.tech.iron?1:0)>0?4:bdone('workshop')?3:bdone('hut')&&bdone('farm')?2:bdone('storehouse')?1:0;if(C.era<e)C.era=e;if(C.era>e)logEv('A new age begins: '+ERAS[C.era])}
const skill=()=>1+(C.tech.stone?.35:0)+(C.tech.iron?.45:0);
/* ---------- jobs ---------- */
const dropoff=()=>{let best=null,bd=1e9;for(const b of C.blds)if(b.prog>=1&&(b.type==='storehouse'||b.type==='campfire'||b.type==='market')){const d=Math.hypot(b.x-C.cx,b.y-C.cy);if(b.type==='storehouse'&&bd>0){best=b;bd=0}else if(!best||(bd>0&&d<bd)){best=b;bd=d}}return best};
function standNear(e,tx,ty,w,test){let best=null,bd=1e9;for(let dy=-1;dy<=w;dy++)for(let dx=-1;dx<=w;dx++){const inside=dx>=0&&dy>=0&&dx<w&&dy<w;if(inside)continue;const nx=tx+dx,ny=ty+dy;if(!inb(nx,ny))continue;const i=ny*N+nx;if(!walkable(i)||(test&&!test(i)))continue;const d=Math.hypot(nx+.5-e.x,ny+.5-e.y);if(d<bd){bd=d;best={x:nx,y:ny}}}return best}
function nearestTarget(e,test,maxR){const cx=Math.floor(e.x),cy=Math.floor(e.y);let best=null,bd=1e9;
 for(let r=0;r<=maxR;r++){for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=cx+dx,y=cy+dy;if(!inb(x,y))continue;const i=y*N+x;if(CLAIM[i]||(e.bad[i]>S.time))continue;if(test(i)){const d=dx*dx+dy*dy;if(d<bd){bd=d;best=i}}}if(best!=null&&r*r>bd+2)break}return best}
function mkJob(e,k,tgt,tx,ty,extra){const p=findPath(e.x,e.y,tx+.5,ty+.5);if(!p){if(tgt!=null&&typeof tgt==='number')e.bad[tgt]=S.time+90;return null}return Object.assign({k,tgt,phase:'go',path:p,pi:0,t:0},extra)}
function gatherJob(e,res){const test=res==='wood'?i=>OA[i]>0&&TREES.includes(OB[i]):i=>OA[i]>0&&OB[i]===6;
 for(let t=0;t<3;t++){const i=nearestTarget(e,test,30);if(i==null)return null;const st=standNear(e,i%N,(i/N)|0,1);if(!st){e.bad[i]=S.time+90;continue}const j=mkJob(e,'gather',i,st.x,st.y,{res,dur:res==='wood'?2.4:3});if(j){CLAIM[i]=e.id;return j}}return null}
function mineJob(e,res){const test=i=>BM[i]>=8&&H[i]>=SEA+4&&!BLK[i]&&(res==='any'||ORE[i]>0);
 for(let t=0;t<3;t++){const i=nearestTarget(e,test,36);if(i==null)return null;const st=standNear(e,i%N,(i/N)|0,1,j=>Math.abs(H[j]-H[i])<=1);if(!st){e.bad[i]=S.time+90;continue}const j=mkJob(e,'mine',i,st.x,st.y,{dur:3.2});if(j){CLAIM[i]=e.id;return j}}return null}
function foodJob(e){const opts=[];
 const bush=nearestTarget(e,i=>OB[i]===5&&OA[i]>0,28);if(bush!=null){const st=standNear(e,bush%N,(bush/N)|0,1);if(st){const j=mkJob(e,'gather',bush,st.x,st.y,{res:'food',dur:1.6});if(j)opts.push([j.path.length*(e.role==='gatherer'?.8:1),j,bush])}}
 const f=C.blds.find(b=>b.type==='farm'&&b.prog>=1&&b.crop>=1&&!b.claim);if(f){const st=standNear(e,f.x,f.y,f.w);if(st){const j=mkJob(e,'farm',null,st.x,st.y,{b:f,dur:2.2});if(j)opts.push([j.path.length*(e.role==='farmer'?.4:1),j,null])}}
 let ad=1e9,an=null;for(const a of C.ents)if(a.t==='a'&&a.kind!=='goat'&&!a.hunted){const d=Math.hypot(a.x-e.x,a.y-e.y);if(d<ad&&d<26){ad=d;an=a}}
 if(an){const j=mkJob(e,'hunt',null,an.x|0,an.y|0,{a:an,dur:1.4});if(j)opts.push([j.path.length*(e.role==='hunter'?.5:1.3),j,null])}
 let wi=nearestTarget(e,i=>H[i]<SEA&&H[i]>=SEA-2&&((i%N>0&&H[i-1]>=SEA)||(i%N<N-1&&H[i+1]>=SEA)||(i>=N&&H[i-N]>=SEA)||(i<NN-N&&H[i+N]>=SEA)),24);
 if(wi!=null){const st=standNear(e,wi%N,(wi/N)|0,1);if(st){const j=mkJob(e,'fish',null,st.x,st.y,{dur:3,face:wi});if(j)opts.push([j.path.length*1.1,j,null])}}
 if(!opts.length)return null;opts.sort((a,b)=>a[0]-b[0]);const o=opts[0];if(o[2]!=null)CLAIM[o[2]]=e.id;if(o[1].b)o[1].b.claim=e.id;if(o[1].a)o[1].a.hunted=e.id;return o[1]}
function demand(){const d={wood:0,stone:0,ore:0,coal:0},st=C.stock,site=C.blds.find(b=>b.prog<1&&!b.paid);
 if(site){const c=BT[site.type].cost;for(const k of['wood','stone'])d[k]=Math.max(0,(c[k]||0)-st[k])}
 const f=site?1:.5;d.wood=Math.max(d.wood,st.wood<12?12-st.wood:0)*f;d.stone=Math.max(d.stone,st.stone<8?8-st.stone:0)*f;
 if(C.tech.mine&&(C.tech.smelt||site)){if(st.ore<4)d.ore=4-st.ore;if(st.coal<4)d.coal=4-st.coal}return d}
function homeFor(e){const hs=C.blds.filter(b=>b.prog>=1&&BT[b.type].cap>0);for(const b of hs){const used=C.ents.filter(q=>q.t==='h'&&q.home===b.id).length;if(used<BT[b.type].cap&&!e.home){e.home=b.id}}return C.blds.find(b=>b.id===e.home)||dropoff()}
function setJob(e,j){e.job=j;e.path=j.path;e.pi=0;return j}
function endJob(e){const j=e.job;if(j){if(j.tgt!=null&&typeof j.tgt==='number')CLAIM[j.tgt]=0;if(j.b)j.b.claim=0;if(j.a&&j.a.hunted===e.id)j.a.hunted=0;if(j.k==='build'&&j.b)j.b.workers=Math.max(0,j.b.workers-1)}e.job=null;e.path=null}
function chooseJob(e){const st=C.stock,pop=popN(),w=RW[e.role];
 if(e.hunger>.55&&st.food>0){const d=dropoff();if(d){const s=standNear(e,d.x,d.y,d.w);if(s){const j=mkJob(e,'eat',null,s.x,s.y,{});if(j)return setJob(e,j)}}}
 if(S.night>.6){const hm=homeFor(e);if(hm){const s=standNear(e,hm.x,hm.y,hm.w);if(s){const j=mkJob(e,'sleep',null,s.x,s.y,{});if(j)return setJob(e,j)}}e.sleep=true;return null}
 const cands=[],foodNeed=clamp((pop*3-st.food)/(pop*3),0,1);
 const site=C.blds.find(b=>b.prog<1&&b.paid&&b.workers<2);if(site)cands.push([6*w.build,()=>{const s=standNear(e,site.x,site.y,site.w);if(!s)return null;const j=mkJob(e,'build',null,s.x,s.y,{b:site});if(j)site.workers++;return j}]);
 if(foodNeed>.05||e.hunger>.8)cands.push([(3+5*foodNeed)*w.food,()=>foodJob(e)]);
 const dm=demand();for(const r of['wood','stone'])if(dm[r]>0)cands.push([(2+3*Math.min(1,dm[r]/8))*w.gather,()=>gatherJob(e,r)]);
 for(const r of['ore','coal'])if(dm[r]>0)cands.push([(2+2.5*Math.min(1,dm[r]/4))*w.mine,()=>mineJob(e,r)]);
 const fu=C.blds.find(b=>b.type==='furnace'&&b.prog>=1);if(fu&&st.ore>0&&st.coal>0&&st.iron<8)cands.push([5.5*w.mine,()=>{const s=standNear(e,fu.x,fu.y,fu.w);if(!s)return null;return mkJob(e,'smelt',null,s.x,s.y,{b:fu,dur:3})}]);
 if(C.tech.mine&&e.role==='miner')cands.push([1.6*w.mine,()=>mineJob(e,'any')]);
 cands.push([.4,()=>{for(let k=0;k<4;k++){const a=R()*TAU,r=2+R()*6,x=Math.floor(C.cx+Math.cos(a)*r),y=Math.floor(C.cy+Math.sin(a)*r);if(inb(x,y)&&walkable(y*N+x)){const j=mkJob(e,'idle',null,x,y,{});if(j)return j}}return null}]);
 cands.forEach(c=>c[0]*=.85+R()*.3);cands.sort((a,b)=>b[0]-a[0]);for(const c of cands){const j=c[1]();if(j)return setJob(e,j)}return null}
function follow(e,dt){if(!e.path||e.pi>=e.path.length)return true;const p=e.path[e.pi],dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
 const sp=1.7*(e.hunger>1?.7:1)*(H[(e.y|0)*N+(e.x|0)]<SEA?.6:1)*(e.t==='a'?e.speed:1)*dt;if(d<=sp){e.x=p.x;e.y=p.y;e.pi++;return e.pi>=e.path.length}e.x+=dx/d*sp;e.y+=dy/d*sp;if(Math.abs(dx-dy)>.05)e.dx=dx-dy>0?1:-1;e.ph+=dt*8;return false}
function deliver(e){const d=dropoff();if(!d||!e.carry){e.carry=null;endJob(e);return}const s=standNear(e,d.x,d.y,d.w);if(!s){C.stock[e.carry.type]+=e.carry.n;e.carry=null;endJob(e);return}const p=findPath(e.x,e.y,s.x+.5,s.y+.5);if(!p){C.stock[e.carry.type]+=e.carry.n;e.carry=null;endJob(e);return}e.job.phase='back';e.path=p;e.pi=0}
function finishWork(e,j){const sk=skill();
 if(j.k==='gather'){const i=j.tgt;if(OA[i]>0){OA[i]--;const type=j.res;e.carry=e.carry&&e.carry.type===type?e.carry:{type,n:0};e.carry.n++;if(OA[i]<=0){OB[i]=0;if(CLAIM[i]===e.id)CLAIM[i]=0;rebuildBlock()}}
  if(e.carry&&e.carry.n<3&&OA[i]>0){e.wt=0;return}deliver(e)}
 else if(j.k==='farm'){const b=j.b;if(b.crop>=1){b.crop=0;b.claim=0;e.carry={type:'food',n:4+(C.tech.stone?1:0)}}deliver(e)}
 else if(j.k==='hunt'){const a=j.a;if(a&&C.ents.includes(a)&&Math.hypot(a.x-e.x,a.y-e.y)<2.2){C.ents.splice(C.ents.indexOf(a),1);e.carry={type:'food',n:3}}deliver(e)}
 else if(j.k==='fish'){if(R()<.75){e.carry=e.carry&&e.carry.type==='food'?e.carry:{type:'food',n:0};e.carry.n++}if(e.carry&&e.carry.n>=3||!e.carry&&false){deliver(e)}else if(e.carry&&e.carry.n>0&&R()<.3)deliver(e);else e.wt=0}
 else if(j.k==='mine'){const i=j.tgt;if(H[i]>SEA+2)setH(i%N,(i/N)|0,H[i]-1);const o=ORE[i];let type='stone',n=2;if(o){ORE[i]=0;type=['','coal','ore','gold','gem'][o];n=1;if(o>=3){const nm=o===3?'gold':'a gem';C.found.push(nm);logEv('Found '+nm+' while digging');e.carry={type,n:1};}}
  if(!(e.carry&&e.carry.type===type&&o>=3)){e.carry=e.carry&&e.carry.type===type?e.carry:{type,n:0};e.carry.n+=n}if(CLAIM[i]===e.id)CLAIM[i]=0;deliver(e)}
 else if(j.k==='smelt'){if(C.stock.ore>0&&C.stock.coal>0){C.stock.ore--;C.stock.coal--;C.stock.iron++;if(!C.tech.iron){C.tech.iron=1;logEv('Iron tools made: work goes faster')}}endJob(e)}}
function stepHuman(e,dt){e.hunger=Math.min(1.6,e.hunger+dt*.006);e.anim=0;
 if(e.sleep){e.anim=4;if(S.night<.3){e.sleep=false;endJob(e)}return}
 if(!e.job){if(e.wait>0){e.wait-=dt;return}chooseJob(e);if(!e.job){e.wait=1.5;return}}
 const j=e.job;
 if(j.phase==='go'){if(j.k==='hunt'&&j.a&&C.ents.includes(j.a)){j.t+=dt;if(j.t>1.2){j.t=0;const p=findPath(e.x,e.y,j.a.x,j.a.y);if(p){e.path=p;e.pi=0}}}if(follow(e,dt)){if(j.k==='eat'){j.phase='do';e.wt=0}else if(j.k==='sleep'){e.sleep=true;e.anim=4;endJob(e)}else if(j.k==='idle'){endJob(e);e.wait=1+R()*2}else if(j.k==='hunt'&&!(j.a&&C.ents.includes(j.a))){endJob(e)}else{j.phase='work';e.wt=0}}}
 else if(j.phase==='work'){e.anim=3;if(j.face!=null){const fx=(j.face%N+.5)-e.x,fy=((j.face/N)|0)+.5-e.y;e.dx=fx-fy>0?1:-1}
  if(j.k==='build'){const b=j.b;b.prog=Math.min(1,b.prog+dt*skill()*(RW[e.role].build>1.2?1.25:1)/BT[b.type].work);if(b.prog>=1){completeBuilding(b);endJob(e)}return}
  e.wt+=dt*skill();if(e.wt>=j.dur){e.wt=0;finishWork(e,j)}}
 else if(j.phase==='back'){if(follow(e,dt)){if(e.carry){C.stock[e.carry.type]=(C.stock[e.carry.type]||0)+e.carry.n;e.carry=null}endJob(e)}}
 else if(j.phase==='do'){e.anim=3;e.wt+=dt;if(e.wt>1.4){if(C.stock.food>0){C.stock.food--;e.hunger=Math.max(0,e.hunger-.7)}endJob(e)}}}
function stepAnimal(a,dt){a.wt-=dt;let fleeing=false;
 for(const h of C.ents)if(h.t==='h'&&Math.abs(h.x-a.x)<3&&Math.abs(h.y-a.y)<3){const dx=a.x-h.x,dy=a.y-h.y,d=Math.hypot(dx,dy)||1;if(d<2.6){a.tx=clamp(a.x+dx/d*5,2,N-2);a.ty=clamp(a.y+dy/d*5,2,N-2);a.wt=1;fleeing=true;break}}
 if(a.wt<=0){a.wt=2+R()*5;if(R()<.35)a.tx=null;else{a.tx=clamp(a.x+(R()-.5)*8,2,N-2);a.ty=clamp(a.y+(R()-.5)*8,2,N-2)}}
 if(a.tx!=null){const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy);if(d<.3)a.tx=null;else{const sp=(fleeing?3:.8)*dt,nx=a.x+dx/d*sp,ny=a.y+dy/d*sp,i=(ny|0)*N+(nx|0);if(inb(nx|0,ny|0)&&H[i]>=SEA&&!BLK[i]&&Math.abs(rhOf(i)-rhOf((a.y|0)*N+(a.x|0)))<=1&&(a.kind==='goat'||BM[i]<8)){a.x=nx;a.y=ny;if(Math.abs(dx-dy)>.05)a.dx=dx-dy>0?1:-1;a.ph+=dt*7}else a.tx=null}}}
/* ---------- the whole world, one step ---------- */
function step(dt){S.time+=dt;S.tod+=dt/300;if(S.tod>=1){S.tod-=1;S.day++}S.season=Math.floor((S.day-1)/3)%4;
 const el=Math.sin((S.tod-.25)*TAU);S.night=smooth(clamp((-el+.1)/.4,0,1));
 S.rainWait-=dt;if(S.rainWait<=0){if(S.rainT){S.rainT=0;S.rainWait=200+R()*300}else{S.rainT=1;S.rainWait=50+R()*80}}S.rain+=(S.rainT-S.rain)*Math.min(1,dt*.8);
 for(const e of C.ents.slice()){if(e.t==='h')stepHuman(e,dt);else stepAnimal(e,dt)}
 const gf=[1,1.2,.8,.12][S.season]*(S.rain>.4?1.3:1);for(const b of C.blds)if(b.type==='farm'&&b.prog>=1&&b.crop<1)b.crop=Math.min(1,b.crop+dt*gf/45);
 C.planT-=dt;if(C.planT<=0){C.planT=2;colonyTick()}
 S.regrow=(S.regrow||0)+dt;if(S.regrow>20){S.regrow=0;regrow()}}
function colonyTick(){
 for(const b of C.blds)if(b.prog<1&&!b.paid){const need=BT[b.type].cost;if(Object.keys(need).every(k=>(C.stock[k]||0)>=need[k])){for(const k in need)C.stock[k]-=need[k];b.paid=true}}
 if(C.blds.filter(b=>b.prog<1).length<2){const t=nextBuilding();if(t&&!(C.planFail[t]>S.time)){if(!startSite(t))C.planFail[t]=S.time+40}}
 const pop=popN();C.birthT-=2;if(C.birthT<=0&&pop<26&&capacity()>=pop+1&&C.stock.food>=pop*2){C.birthT=32;const h=dropoff();const e=addHuman((h?h.x+.5:C.cx),(h?h.y+1.5:C.cy),null);logEv(e.name+' joins the settlement')}
 let a=0;for(const e of C.ents)if(e.t==='a')a++;if(a<22&&R()<.35){for(let k=0;k<30;k++){const x=3+((R()*(N-6))|0),y=3+((R()*(N-6))|0),i=y*N+x;if(H[i]>=SEA&&!BLK[i]&&BM[i]<8&&BM[i]!==1&&Math.hypot(x-C.cx,y-C.cy)>12){addAnimal(R()<.5?'deer':'rabbit',x+.5,y+.5);break}}}}
function regrow(){let t=0;for(let i=0;i<NN;i++)if(OB[i]&&OA[i]<OBJ[OB[i]].a&&OB[i]===5&&R()<.3)OA[i]++;
 for(let k=0;k<12;k++){const x=2+((R()*(N-4))|0),y=2+((R()*(N-4))|0),i=y*N+x,b=BM[i];if(!OB[i]&&!BLK[i]&&!BID[i]&&H[i]>SEA&&(b===3||b===4||b===2)&&Math.hypot(x-C.cx,y-C.cy)>5&&R()<.5){let n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(inb(x+dx,y+dy)&&TREES.includes(OB[(y+dy)*N+x+dx]))n++;if(n>=1&&n<9){const o=b===4?2:1;OB[i]=o;OA[i]=OBJ[o].a;BLK[i]=1;if(++t>3)break}}}}
/* ---------- saving ---------- */
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)},unb64=(s,C2)=>{const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new C2(u.buffer)};
function serialize(){const q=a=>{const o=new Uint8Array(NN);for(let i=0;i<NN;i++)o[i]=Math.round(clamp(a[i],0,1)*255);return o};
 return JSON.stringify({v:3,S:{seed:S.seed,tod:S.tod,day:S.day,time:S.time,rainT:S.rainT,rain:S.rain,rainWait:S.rainWait},H:b64(H),OB:b64(OB),OA:b64(OA),DC:b64(DC),ORE:b64(ORE),TMP:b64(q(TMP)),MOI:b64(q(MOI)),
  C:{stock:C.stock,era:C.era,birthT:C.birthT,log:C.log,found:C.found,tech:C.tech,cx:C.cx,cy:C.cy,nid:C.nid,blds:C.blds.map(b=>({id:b.id,type:b.type,x:b.x,y:b.y,w:b.w,prog:b.prog,paid:b.paid,crop:b.crop})),
   ents:C.ents.map(e=>e.t==='h'?{id:e.id,t:'h',x:+e.x.toFixed(2),y:+e.y.toFixed(2),name:e.name,role:e.role,hunger:e.hunger,carry:e.carry,home:e.home,sleep:e.sleep}:{id:e.id,t:'a',kind:e.kind,x:+e.x.toFixed(2),y:+e.y.toFixed(2)})}})}
function loadState(s){const d=typeof s==='string'?JSON.parse(s):s;Object.assign(S,d.S);H.set(unb64(d.H,Uint8Array));OB.set(unb64(d.OB,Uint8Array));OA.set(unb64(d.OA,Uint8Array));DC.set(unb64(d.DC,Uint8Array));ORE.set(unb64(d.ORE,Uint8Array));
 const t=unb64(d.TMP,Uint8Array),m=unb64(d.MOI,Uint8Array);for(let i=0;i<NN;i++){TMP[i]=t[i]/255;MOI[i]=m[i]/255}CLAIM.fill(0);
 Object.assign(C,{stock:d.C.stock,era:d.C.era,birthT:d.C.birthT,log:d.C.log,found:d.C.found,tech:d.C.tech,cx:d.C.cx,cy:d.C.cy,nid:d.C.nid,planFail:{},planT:0});
 C.blds=d.C.blds.map(b=>Object.assign({workers:0,claim:0},b));C.ents=[];
 for(const e of d.C.ents){if(e.t==='h'){const h=addEnt('h','human',e.x,e.y);Object.assign(h,{id:e.id,name:e.name,role:e.role,hunger:e.hunger,carry:e.carry,home:e.home,sleep:e.sleep,anim:0,wait:0,bad:{}})}else{const a=addEnt('a',e.kind,e.x,e.y);Object.assign(a,{id:e.id,wt:0,tx:null,ty:0,anim:0})}}
 recomputeBiomes();rebuildBlock();S.season=Math.floor((S.day-1)/3)%4}
