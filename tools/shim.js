
(function(){const noop=()=>{};
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;if(z!==undefined)this.z=z;return this}setScalar(s){this.x=this.y=this.z=s;return this}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}project(){return this}}
class Col{constructor(){this.r=0}copy(){return this}lerp(){return this}setHex(){return this}setScalar(){return this}}
class Obj0{constructor(){this.position=new V3()}}
class Obj{constructor(...a){this.position=new V3();this.rotation=new V3();this.scale=new V3(1,1,1);this.children=[];this.userData={};this.parent=null;this.visible=true;this.castShadow=false;this.receiveShadow=false;this.geometry=a[0];this.material=a[1];
 this.shadow={mapSize:new V3(),camera:{updateProjectionMatrix:noop}};this.target=new Obj0();this.color=new Col();this.intensity=0;this.aspect=1;this.matrix={}}
 add(...c){for(const x of c){this.children.push(x);x.parent=this}return this}remove(c){this.children=this.children.filter(x=>x!==c)}updateMatrix(){}lookAt(){}updateProjectionMatrix(){}setMatrixAt(){}setColorAt(){this.instanceColor={needsUpdate:false}}traverse(f){f(this);for(const c of this.children)c.traverse&&c.traverse(f)}}
const geo=class{constructor(){this.attributes={position:{count:30,getX:()=>1,getY:()=>1,getZ:()=>1,setXYZ:noop}}}computeVertexNormals(){}setAttribute(n,a){this.attributes[n]=a}setIndex(){}};
const matc=class{constructor(o){Object.assign(this,o||{});this.color=new Col();this.uniforms=(o&&o.uniforms)||{}}};
const T={Vector3:V3,Vector2:V3,Color:Col,Group:Obj,Mesh:Obj,Scene:Obj,Points:Obj,LineSegments:Obj,InstancedMesh:Obj,Object3D:Obj,PerspectiveCamera:Obj,HemisphereLight:Obj,DirectionalLight:Obj,PointLight:Obj,
 Fog:class{constructor(c,n,f){this.color=new Col();this.near=n}},BufferGeometry:geo,BufferAttribute:class{constructor(a){this.array=a}},CanvasTexture:class{constructor(){this.repeat=new V3()}},Plane:class{},
 Raycaster:class{constructor(){this.ray={}}setFromCamera(){}intersectObjects(){return[]}intersectObject(){return[]}},
 WebGLRenderer:class{constructor(){this.domElement={addEventListener:noop,setPointerCapture:noop};this.shadowMap={}}setPixelRatio(){}setSize(){}render(){}},
 BackSide:1,DoubleSide:2,ACESFilmicToneMapping:1,PCFSoftShadowMap:1,RepeatWrapping:1,AdditiveBlending:2};
global.THREE=new Proxy(T,{get:(t,k)=>t[k]||(/Geometry$/.test(k)?geo:/Material$/.test(k)?matc:class extends Obj{})});
const ctx=new Proxy({}, {get:(t,k)=>k==='createRadialGradient'?()=>({addColorStop:noop}):noop,set:()=>true});
const els={};const mkEl=()=>({style:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,appendChild:noop,remove:noop,innerHTML:'',textContent:'',getContext:()=>ctx,prepend:noop});
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.document={getElementById:id=>els[id]||(els[id]=mkEl()),createElement:t=>mkEl(),body:{prepend:noop,appendChild:noop},hidden:false};
global.window=global;global.innerWidth=390;global.innerHeight=800;global.devicePixelRatio=2;global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
})();
