/* ===== core helpers + Blockbench-style models =====
   Models are bones (pivots) holding cuboids (origin + size in px), the same structure Blockbench uses for entity models.
   Colors are per cube (palette key); 1 px = scale metres. */
const $=id=>document.getElementById(id),TAU=Math.PI*2;
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let R=(typeof __SEED==='number')?mulberry(__SEED):Math.random;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const wrapA=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a};
const mc={};const mat=(c,r)=>{r=r==null?.85:r;const k=c+'_'+r;return mc[k]||(mc[k]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0}))};
const mesh=(geo,m,x,y,z,p)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o};
const box=(w,h,d,m,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
const Jt=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const cu=(o,s,c)=>({origin:o,size:s,color:c}),bone=(name,parent,pivot,cubes)=>({name,parent,pivot,cubes});
const GEO={};
GEO.human={format_version:'1.12.0',scale:.05,bones:[
 bone('root',null,[0,0,0]),
 bone('body','root',[0,12,0],[cu([-4,12,-2],[8,12,4],'shirt'),cu([-4.2,12,-2.2],[8.4,2.5,4.4],'belt')]),
 bone('head','body',[0,24,0],[cu([-4,24,-4],[8,8,8],'skin'),cu([-4.4,29.5,-4.4],[8.8,3,8.8],'hair'),cu([-4.4,24,-4.4],[8.8,8,2.4],'hair'),cu([-4.4,28,-2.5],[1.2,3,6],'hair'),cu([3.2,28,-2.5],[1.2,3,6],'hair'),cu([-3,26.5,3.9],[2,2,.3],'eye'),cu([1,26.5,3.9],[2,2,.3],'eye'),cu([-1,24.6,3.9],[2,.7,.3],'mouth')]),
 bone('armL','body',[6,22,0],[cu([4,10,-2],[4,12,4],'skin'),cu([4,16,-2.1],[4.2,6,4.2],'shirt')]),
 bone('armR','body',[-6,22,0],[cu([-8,10,-2],[4,12,4],'skin'),cu([-8.2,16,-2.1],[4.2,6,4.2],'shirt')]),
 bone('legL','root',[2,12,0],[cu([0,0,-2],[4,12,4],'pants'),cu([-.1,0,-2.1],[4.2,2.5,4.6],'shoe')]),
 bone('legR','root',[-2,12,0],[cu([-4,0,-2],[4,12,4],'pants'),cu([-4.1,0,-2.1],[4.2,2.5,4.6],'shoe')]),
 bone('axe','armR',[-6,10,0],[cu([-6.5,0,1],[1,10,1],'wood'),cu([-7,-1,.5],[2,3,3],'metal')]),
 bone('pick','armR',[-6,10,0],[cu([-6.5,0,1],[1,10,1],'wood'),cu([-10,0,.7],[9,1.5,1.5],'metal')]),
 bone('hammer','armR',[-6,10,0],[cu([-6.5,0,1],[1,10,1],'wood'),cu([-8,-1.5,.2],[4,3,2.5],'metal')]),
 bone('rod','armR',[-6,10,0],[cu([-6.5,-4,1],[.7,14,.7],'wood'),cu([-6.3,-6,1.2],[.3,2,.3],'metal')])]};
const quad=(y,x,z0,z1)=>[['legFL',x,z1],['legFR',-x,z1],['legBL',x,z0],['legBR',-x,z0]];
GEO.dog={scale:.05,bones:[bone('root',null,[0,0,0]),
 bone('body','root',[0,9,0],[cu([-3,7,-6],[6,6,12],'fur'),cu([-3.2,10,-2],[6.4,3,4],'fur2')]),
 bone('head','body',[0,12,6],[cu([-3,10,5],[6,6,6],'fur'),cu([-1.5,10,10.5],[3,3,3],'snout'),cu([-1,11.5,13.4],[2,1,.3],'nose'),cu([-3.5,15,6],[1.5,3,2],'fur2'),cu([2,15,6],[1.5,3,2],'fur2'),cu([-2.5,13,10.9],[1,1,.3],'eye'),cu([1.5,13,10.9],[1,1,.3],'eye')]),
 bone('tail','body',[0,12,-6],[cu([-.5,11,-10.5],[1,1,4.5],'fur2')]),
 bone('legFL','root',[2.2,7,4.5],[cu([1,0,3.2],[2.5,7,2.5],'fur')]),bone('legFR','root',[-2.2,7,4.5],[cu([-3.5,0,3.2],[2.5,7,2.5],'fur')]),
 bone('legBL','root',[2.2,7,-4.5],[cu([1,0,-5.7],[2.5,7,2.5],'fur')]),bone('legBR','root',[-2.2,7,-4.5],[cu([-3.5,0,-5.7],[2.5,7,2.5],'fur')])]};
GEO.cow={scale:.06,bones:[bone('root',null,[0,0,0]),
 bone('body','root',[0,14,0],[cu([-5,10,-9],[10,9,18],'white'),cu([-2,15,-3],[5,4.2,5],'dark'),cu([2,12,-8],[3.2,4,5],'dark'),cu([-5.2,11,3],[.4,4,5],'dark'),cu([-3,9.2,-1],[5,1.2,4],'pink')]),
 bone('head','body',[0,17,9],[cu([-4,14,8],[8,8,7],'white'),cu([-2.5,14,14.8],[5,3.5,1.6],'pink'),cu([-3,17,14.9],[1,1,.3],'eye'),cu([2,17,14.9],[1,1,.3],'eye'),cu([-5.5,20,10],[1.5,1.5,1.5],'horn'),cu([4,20,10],[1.5,1.5,1.5],'horn')]),
 bone('tail','body',[0,18,-9],[cu([-.5,10,-9.6],[1,8,1],'white'),cu([-.7,9,-9.8],[1.4,1.5,1.4],'dark')]),
 bone('legFL','root',[3,10,6],[cu([1.5,0,4.5],[3,10,3],'white'),cu([1.4,0,4.4],[3.2,2.5,3.2],'dark')]),bone('legFR','root',[-3,10,6],[cu([-4.5,0,4.5],[3,10,3],'white'),cu([-4.6,0,4.4],[3.2,2.5,3.2],'dark')]),
 bone('legBL','root',[3,10,-6],[cu([1.5,0,-7.5],[3,10,3],'white'),cu([1.4,0,-7.6],[3.2,2.5,3.2],'dark')]),bone('legBR','root',[-3,10,-6],[cu([-4.5,0,-7.5],[3,10,3],'white'),cu([-4.6,0,-7.6],[3.2,2.5,3.2],'dark')])]};
GEO.chicken={scale:.045,bones:[bone('root',null,[0,0,0]),
 bone('body','root',[0,8,0],[cu([-3,5,-4],[6,6,8],'white'),cu([-3.2,8,-6],[6.4,4,3],'white2')]),
 bone('head','body',[0,11,3],[cu([-2,10,2],[4,6,4],'white'),cu([-1,11,6],[2,1.5,2],'beak'),cu([-.5,16,2.8],[1,2.2,3],'comb'),cu([-1,13,5.9],[.8,.8,.3],'eye'),cu([.3,13,5.9],[.8,.8,.3],'eye')]),
 bone('legFL','root',[1.5,5,0],[cu([1,0,-.5],[1,5,1],'beak')]),bone('legFR','root',[-1.5,5,0],[cu([-2,0,-.5],[1,5,1],'beak')])]};
const one=(s,c,sc)=>({scale:sc||.1,bones:[bone('root',null,[0,0,0],[cu([-s[0]/2,0,-s[2]/2],s,c)])]});
GEO.oak={scale:.12,bones:[bone('root',null,[0,0,0],[cu([-2,0,-2],[4,10,4],'bark'),cu([-6,9,-6],[12,6,12],'leaf'),cu([-4.5,14,-4.5],[9,5,9],'leaf2'),cu([-2.5,18,-2.5],[5,3,5],'leaf')])]};
GEO.pine={scale:.13,bones:[bone('root',null,[0,0,0],[cu([-1.5,0,-1.5],[3,6,3],'bark'),cu([-6,5,-6],[12,3,12],'pine'),cu([-5,8,-5],[10,3,10],'pine2'),cu([-4,11,-4],[8,3,8],'pine'),cu([-3,14,-3],[6,3,6],'pine2'),cu([-1.5,17,-1.5],[3,3,3],'pine')])]};
GEO.rock={scale:.1,bones:[bone('root',null,[0,0,0],[cu([-5,0,-4],[10,6,8],'rock'),cu([-3,5,-3],[6,4,6],'rock2')])]};
GEO.bush={scale:.1,bones:[bone('root',null,[0,0,0],[cu([-4,0,-4],[8,5,8],'leaf'),cu([-3,4.5,-3],[6,2,6],'leaf2'),cu([-4.1,2,1],[1.2,1.2,1.2],'berry'),cu([3,3,-2],[1.2,1.2,1.2],'berry'),cu([-1,4,3.9],[1.2,1.2,1.2],'berry'),cu([1,5.5,-1],[1.2,1.2,1.2],'berry'),cu([-2,3,-4.1],[1.2,1.2,1.2],'berry')])]};
GEO.coal=one([4,3,4],'coal');GEO.iron=one([4,3,4],'ironore');GEO.gold=one([3.5,3,3.5],'goldore');GEO.gem=one([3,4.5,3],'gemc');GEO.fossil=one([5,2,3],'fossilc');
GEO.food=one([3,3,3],'apple');GEO.stone=one([4,2.5,4],'rock2');GEO.log=one([3,3,12],'bark');
GEO.chest={scale:.1,bones:[bone('root',null,[0,0,0],[cu([-3,0,-2],[6,3.5,4],'chestc'),cu([-3.1,3.5,-2.1],[6.2,1.2,4.2],'chestc'),cu([-.5,1.5,1.9],[1,1.5,.4],'goldore')])]};
const PAL={bark:'#7a5638',leaf:'#3f8f4a',leaf2:'#4a9a52',pine:'#2f6f46',pine2:'#3a8050',rock:'#8d9096',rock2:'#7d8087',berry:'#d23a4a',coal:'#2a2a2e',ironore:'#b5835a',goldore:'#f0c030',gemc:'#4de0e8',fossilc:'#e8dcc0',chestc:'#8a5a2b',apple:'#dc3a35',
 fur:'#c8863f',fur2:'#8a5a2b',snout:'#e0b080',nose:'#1b1b1b',eye:'#1b1b1b',white:'#f4f4f4',white2:'#e6e0d0',dark:'#2a2a2a',pink:'#f0a0b0',horn:'#e8dcc0',beak:'#f0a23a',comb:'#d23a3a',wood:'#8a5a2b',metal:'#b8bec6',belt:'#4a3a2a',mouth:'#b5566a',shoe:'#4a3a30'};
function buildModel(geo,pal){const sc=geo.scale||.05,root=new THREE.Group(),B={},P={};
 for(const b of geo.bones){const g=new THREE.Group(),pp=b.parent?P[b.parent]:[0,0,0];g.position.set((b.pivot[0]-pp[0])*sc,(b.pivot[1]-pp[1])*sc,(b.pivot[2]-pp[2])*sc);(b.parent?B[b.parent]:root).add(g);B[b.name]=g;P[b.name]=b.pivot;
  for(const c of b.cubes||[])mesh(new THREE.BoxGeometry(c.size[0]*sc,c.size[1]*sc,c.size[2]*sc),mat((pal&&pal[c.color])||PAL[c.color]||c.color,.85),(c.origin[0]+c.size[0]/2-b.pivot[0])*sc,(c.origin[1]+c.size[1]/2-b.pivot[1])*sc,(c.origin[2]+c.size[2]/2-b.pivot[2])*sc,g)}
 return{root,B}}
