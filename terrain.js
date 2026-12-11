/* ===== terrain: an island with hills, mountains, river, pond and ocean; digging, buried finds, pathfinding ===== */
const N=96,V=N+1,SEA=0;
const T={seed:1,R0:16,H:new Float32Array(V*V),H0:new Float32Array(V*V),stash:new Uint8Array(V*V),rev:new Set(),blk:new Uint8Array(V*V),mesh:null,geo:null,dirty:true,decorDirty:true,water:null};
const STASH=[null,{n:'coal',d:.5},{n:'iron',d:.9},{n:'gold',d:1.4},{n:'gem',d:1.6},{n:'fossil',d:.7},{n:'chest',d:1.1}];
function hash2(ix,iz,s){let h=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=smooth(fx),v=smooth(fz);return lerp(lerp(hash2(ix,iz,s),hash2(ix+1,iz,s),u),lerp(hash2(ix,iz+1,s),hash2(ix+1,iz+1,s),u),v)}
function fbm(x,z,s,o){o=o||4;let a=.5,f=1,t=0,n=0;for(let i=0;i<o;i++){t+=a*vnoise(x*f,z*f,s+i*17);n+=a;a*=.5;f*=2}return t/n}
const vx=i=>i%V-N/2,vz=i=>((i/V)|0)-N/2;
function gy(x,z){const fx=x+N/2,fz=z+N/2,ix=clamp(Math.floor(fx),0,N-1),iz=clamp(Math.floor(fz),0,N-1),u=clamp(fx-ix,0,1),v=clamp(fz-iz,0,1),i=iz*V+ix,H=T.H;
 return lerp(lerp(H[i],H[i+1],u),lerp(H[i+V],H[i+V+1],u),v)}
const slopeAt=(x,z)=>Math.hypot(gy(x+.6,z)-gy(x-.6,z),gy(x,z+.6)-gy(x,z-.6))/1.2;
const landAt=(x,z)=>gy(x,z)>SEA+.35;
function genTerrain(seed){T.seed=seed;const H=T.H;
 for(let iz=0;iz<V;iz++)for(let ix=0;ix<V;ix++){const x=ix-N/2,z=iz-N/2,i=iz*V+ix;
  const d=Math.hypot(x,z)+(fbm(x*.05,z*.05,seed+9,3)-.5)*12,isl=smooth(clamp((T.R0-d)/9+.5,0,1));
  const base=fbm(x*.07,z*.07,seed,4),mt=clamp((-z-1)/11,0,1)*clamp((T.R0+8-d)/12,0,1),rg=1-Math.abs(fbm(x*.06+5,z*.06,seed+5,3)*2-1);
  let h=-3.4+isl*(4.6+(base-.5)*3.4)+mt*isl*(2+rg*10);const dc=Math.hypot(x,z);if(dc<7)h=Math.max(h,lerp(.9,h,clamp((dc-3)/4,0,1)));H[i]=h}
 carvePond(-7,6,3);carveRiver();blur();T.H0.set(H);T.rev.clear();computeStash(0,V*V);rebuildBlocked()}
function carvePond(cx,cz,r){for(let i=0;i<V*V;i++){const d=Math.hypot(vx(i)-cx,vz(i)-cz);if(d>r+1.7)continue;const bowl=SEA-.55+Math.pow(d/(r+.4),2)*1.3,w=smooth(clamp((r+1.7-d)/1.7,0,1));T.H[i]=lerp(T.H[i],Math.min(T.H[i],bowl),w)}}
function carveRiver(){let src=-1,sd=1e9;for(let i=0;i<V*V;i++){const x=vx(i),z=vz(i),h=T.H[i];if(h>1.4&&h<2.4&&z<-3&&Math.hypot(x,z)<T.R0+4){const d=Math.hypot(x-3,z+8);if(d<sd){sd=d;src=i}}}
 if(src<0)return;const path=[src],seen=new Set([src]);let cur=src;
 for(let k=0;k<220&&T.H[cur]>SEA-.2;k++){let best=-1,bh=1e9;const cx=cur%V,cz=(cur/V)|0;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(nx<1||nz<1||nx>=N||nz>=N)continue;const j=nz*V+nx;if(seen.has(j))continue;const h=T.H[j]+(R()-.5)*.25;if(h<bh){bh=h;best=j}}
  if(best<0)break;if(bh>T.H[cur]+.8){const ox=vx(cur),oz=vz(cur),dd=Math.hypot(ox,oz)||1,nx=clamp(Math.round(cx+ox/dd),1,N-1),nz=clamp(Math.round(cz+oz/dd),1,N-1);best=nz*V+nx;if(seen.has(best))break}
  path.push(best);seen.add(best);cur=best}
 const L=path.length,h0=T.H[src];
 path.forEach((p,k)=>{const bed=lerp(Math.min(h0,1.0),SEA-.2,smooth(clamp(k/(L*.7),0,1))),px=vx(p),pz=vz(p);
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const nx=p%V+dx,nz=((p/V)|0)+dz;if(nx<0||nz<0||nx>N||nz>N)continue;const j=nz*V+nx,d=Math.hypot(dx,dz);if(d>1.7)continue;T.H[j]=Math.min(T.H[j],bed+d*.3)}})}
function blur(){const H=T.H,c=new Float32Array(H);for(let iz=1;iz<N;iz++)for(let ix=1;ix<N;ix++){const i=iz*V+ix;H[i]=(c[i]*4+c[i-1]+c[i+1]+c[i-V]+c[i+V])/8}}
function computeStash(a,b){for(let i=a;i<b;i++){const ix=i%V,iz=(i/V)|0,h=T.H0[i],s=T.seed;let t=0;
 if(h>.8&&hash2(ix,iz,s+106)<.003)t=6;else if(h>5&&hash2(ix,iz,s+104)<.008)t=4;else if(h>4.4&&hash2(ix,iz,s+103)<.012)t=3;else if(h>2.3&&hash2(ix,iz,s+102)<.03)t=2;else if(h>1.2&&hash2(ix,iz,s+101)<.045)t=1;else if(h>.8&&hash2(ix,iz,s+105)<.01)t=5;
 T.stash[i]=t}}
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const CC=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const cSand=CC(0xe5d3a0),cG1=CC(0x74b85a),cG2=CC(0x5fa04c),cRock=CC(0x8a8d93),cRock2=CC(0x6f7279),cSnow=CC(0xf2f5f8),cWet=CC(0xb59f6a),cDirt=CC(0x8a6a44);
function colorV(ix,iz){const i=iz*V+ix,h=T.H[i],hx=T.H[iz*V+Math.min(N,ix+1)]-T.H[iz*V+Math.max(0,ix-1)],hz=T.H[Math.min(N,iz+1)*V+ix]-T.H[Math.max(0,iz-1)*V+ix],sl=Math.hypot(hx,hz)/2,n=hash2(ix,iz,T.seed+3);let c;
 if(h<SEA-.15)c=mixc(cWet,cDirt,clamp(-h/2,0,1));else if(h<SEA+.55)c=cSand;else if(h<5.2)c=mixc(cG1,cG2,clamp(n*.8+smooth(clamp((h-1)/4,0,1))*.3,0,1));else if(h<8.5)c=mixc(cG2,cRock,clamp((h-5.2)/3.3,0,1));else c=mixc(cRock,cSnow,clamp((h-10)/2,0,1));
 if(sl>.9)c=mixc(c,cRock2,clamp((sl-.9)*1.2,0,.9));
 if(T.H0[i]-h>.12)c=mixc(c,cDirt,clamp((T.H0[i]-h)*1.2,0,.85));return c}
function buildTerrain(){const pos=new Float32Array(V*V*3),col=new Float32Array(V*V*3),idx=[];
 for(let iz=0;iz<V;iz++)for(let ix=0;ix<V;ix++){const i=iz*V+ix;pos[i*3]=ix-N/2;pos[i*3+1]=T.H[i];pos[i*3+2]=iz-N/2;const c=colorV(ix,iz);col[i*3]=c[0];col[i*3+1]=c[1];col[i*3+2]=c[2]}
 for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){const a=iz*V+ix,b=a+1,c=a+V,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 T.geo=g;T.posA=g.attributes.position;T.colA=g.attributes.color;
 T.mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,metalness:0}));T.mesh.receiveShadow=true;scene.add(T.mesh);
 if(!T.water){T.water=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshStandardMaterial({color:0x2d7fc4,roughness:.15,metalness:.1,transparent:true,opacity:.8,emissive:0x0a2a44}));T.water.rotation.x=-Math.PI/2;T.water.position.y=SEA-.03;scene.add(T.water)}}
function refreshTerrain(x0,x1,z0,z1){const p=T.posA.array,c=T.colA.array;for(let iz=Math.max(0,z0-1);iz<=Math.min(N,z1+1);iz++)for(let ix=Math.max(0,x0-1);ix<=Math.min(N,x1+1);ix++){const i=iz*V+ix;p[i*3+1]=T.H[i];const k=colorV(ix,iz);c[i*3]=k[0];c[i*3+1]=k[1];c[i*3+2]=k[2]}
 T.posA.needsUpdate=true;T.colA.needsUpdate=true;T.geo.computeVertexNormals();T.dirty=true;T.decorDirty=true}
function editTerrain(cx,cz,r,amt,mode){const x0=Math.max(0,Math.floor(cx+N/2-r-1)),x1=Math.min(N,Math.ceil(cx+N/2+r+1)),z0=Math.max(0,Math.floor(cz+N/2-r-1)),z1=Math.min(N,Math.ceil(cz+N/2+r+1));let ch=false;
 for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){const i=iz*V+ix,d=Math.hypot(ix-N/2-cx,iz-N/2-cz);if(d>r)continue;const w=Math.pow(1-d/r,1.1);let h=T.H[i];
  if(mode==='raise')h+=amt*w;else if(mode==='lower'||mode==='dig')h-=amt*w;else if(mode==='flat')h=lerp(h,amt,Math.min(1,w*1.6));else if(mode==='water')h=lerp(h,Math.min(h,SEA-.9),w*.8);
  h=clamp(h,-4,16);if(Math.abs(h-T.H[i])>1e-5){T.H[i]=h;ch=true}
  if((mode==='dig'||mode==='lower')&&ix>0&&iz>0&&ix<N&&iz<N){const s=T.stash[i];if(s&&!T.rev.has(i)&&T.H0[i]-h>=STASH[s].d){T.rev.add(i);spawnItem(STASH[s].n,ix-N/2,iz-N/2,true)}}}
 if(ch)refreshTerrain(x0,x1,z0,z1);return ch}
function expandLand(){const H=T.H,c=new Float32Array(H),landCount=()=>{let n=0;for(let i=0;i<V*V;i++)if(H[i]>SEA+.4)n++;return n},before=landCount();
 for(let iz=2;iz<N-2;iz++)for(let ix=2;ix<N-2;ix++){const i=iz*V+ix;if(c[i]>SEA+.3)continue;let near=false;for(let dz=-3;dz<=3&&!near;dz++)for(let dx=-3;dx<=3;dx++){if(Math.hypot(dx,dz)<=3&&c[(iz+dz)*V+ix+dx]>SEA+.6){near=true;break}}
  if(near){const x=ix-N/2,z=iz-N/2,t=.55+(fbm(x*.08,z*.08,T.seed+41,3)-.4)*2.2;H[i]=Math.max(H[i],lerp(H[i],t,.9));T.H0[i]=H[i]}}
 computeStash(0,V*V);refreshTerrain(0,N,0,N);return landCount()-before}
function rebuildBlocked(){const b=T.blk;b.fill(0);for(const o of W.objs){if(!o.blockR)continue;const cx=Math.round(o.x+N/2),cz=Math.round(o.z+N/2),r=Math.ceil(o.blockR);
 for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.hypot(dx,dz)>o.blockR+.2)continue;const ix=cx+dx,iz=cz+dz;if(ix>0&&iz>0&&ix<N&&iz<N)b[iz*V+ix]=1}}T.dirty=false}
/* ---------- A* over the vertex grid: water, cliffs and solid objects are avoided ---------- */
const okCell=i=>T.H[i]>=SEA-.3&&!T.blk[i];
function findPath(sx,sz,tx,tz){const ix0=clamp(Math.round(sx+N/2),2,N-2),iz0=clamp(Math.round(sz+N/2),2,N-2);let gx=clamp(Math.round(tx+N/2),2,N-2),gz=clamp(Math.round(tz+N/2),2,N-2);
 if(!okCell(gz*V+gx)){let best=-1,bd=1e9;for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const x=gx+dx,z=gz+dz;if(x<2||z<2||x>N-2||z>N-2)continue;const j=z*V+x;if(okCell(j)){const d=Math.hypot(dx,dz);if(d<bd){bd=d;best=j}}}if(best<0)return null;gx=best%V;gz=(best/V)|0}
 const S=iz0*V+ix0,G=gz*V+gx,g=new Float32Array(V*V).fill(1e9),from=new Int32Array(V*V).fill(-1),f=new Float32Array(V*V),closed=new Uint8Array(V*V),heap=[];
 const hh=(x,z)=>{const dx=Math.abs(x-gx),dz=Math.abs(z-gz);return Math.max(dx,dz)+.414*Math.min(dx,dz)};
 const push=n=>{heap.push(n);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(f[heap[p]]<=f[heap[k]])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let l=2*k+1,r=l+1,m=k;if(l<heap.length&&f[heap[l]]<f[heap[m]])m=l;if(r<heap.length&&f[heap[r]]<f[heap[m]])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
 g[S]=0;f[S]=hh(ix0,iz0);push(S);let it=0;
 while(heap.length&&it++<12000){const c=pop();if(closed[c])continue;closed[c]=1;if(c===G)break;const cx=c%V,cz=(c/V)|0;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(nx<2||nz<2||nx>N-2||nz>N-2)continue;const j=nz*V+nx;if(closed[j]||(!okCell(j)&&!(T.H[j]>=SEA-.3&&Math.hypot(nx-ix0,nz-iz0)<=2.3)))continue;
   const dist=dx&&dz?1.414:1,dh=Math.abs(T.H[j]-T.H[c]);if(dh>1.1*dist)continue;if(dx&&dz&&(!okCell(cz*V+nx)||!okCell(nz*V+cx)))continue;
   const cost=dist*(1+Math.max(0,dh/dist-.15)*3)*(T.H[j]<SEA-.05?3:1),ng=g[c]+cost;if(ng<g[j]){g[j]=ng;from[j]=c;f[j]=ng+hh(nx,nz);push(j)}}}
 if(from[G]<0&&G!==S)return null;const pts=[];let c=G;while(c!==S&&c>=0){pts.push({x:c%V-N/2,z:((c/V)|0)-N/2});c=from[c]}pts.reverse();
 const out=[];for(let k=0;k<pts.length;k++){if(k>0&&k<pts.length-1){const a=pts[k-1],b=pts[k],d=pts[k+1];if(Math.abs((b.x-a.x)*(d.z-b.z)-(b.z-a.z)*(d.x-b.x))<1e-6)continue}out.push(pts[k])}return out}
