
(function(){const noop=()=>{};
function parseCol(s){if(typeof s!=='string')return[0,0,0,1];if(s[0]==='#'){let h=s.slice(1);if(h.length===3)h=h.split('').map(c=>c+c).join('');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),1]}
 const m=/rgba?\(([^)]+)\)/.exec(s);if(m){const p=m[1].split(',').map(Number);return[p[0],p[1],p[2],p[3]==null?1:p[3]]}return[0,0,0,1]}
class Canvas{constructor(){this._w=300;this._h=150;this.data=new Uint8ClampedArray(this._w*this._h*4);this.style={};this.addEventListener=noop;this._ctx=null}
 get width(){return this._w}set width(v){this._w=v|0;this.data=new Uint8ClampedArray(this._w*this._h*4)}get height(){return this._h}set height(v){this._h=v|0;this.data=new Uint8ClampedArray(this._w*this._h*4)}
 getContext(){return this._ctx||(this._ctx=new Ctx(this))}setPointerCapture(){}}
class Ctx{constructor(c){this.c=c;this.fillStyle='#000';this.globalAlpha=1;this.globalCompositeOperation='source-over';this.imageSmoothingEnabled=true}
 _px(x,y,r,g,b,a){const c=this.c;if(x<0||y<0||x>=c._w||y>=c._h)return;const k=(y*c._w+x)*4,d=c.data;a*=this.globalAlpha;if(a<=0)return;
  if(this.globalCompositeOperation==='multiply'){d[k]=d[k]*(1+(r/255-1)*a);d[k+1]=d[k+1]*(1+(g/255-1)*a);d[k+2]=d[k+2]*(1+(b/255-1)*a);return}
  if(this.globalCompositeOperation==='lighter'){d[k]=Math.min(255,d[k]+r*a);d[k+1]=Math.min(255,d[k+1]+g*a);d[k+2]=Math.min(255,d[k+2]+b*a);d[k+3]=Math.max(d[k+3],a*255);return}
  const da=d[k+3]/255,oa=a+da*(1-a);if(oa<=0)return;d[k]=(r*a+d[k]*da*(1-a))/oa;d[k+1]=(g*a+d[k+1]*da*(1-a))/oa;d[k+2]=(b*a+d[k+2]*da*(1-a))/oa;d[k+3]=oa*255}
 fillRect(x,y,w,h){const[r,g,b,a]=parseCol(this.fillStyle);x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this._px(i,j,r,g,b,a)}
 clearRect(x,y,w,h){const c=this.c;for(let j=Math.max(0,y);j<Math.min(c._h,y+h);j++)for(let i=Math.max(0,x);i<Math.min(c._w,x+w);i++){const k=(j*c._w+i)*4;c.data[k]=c.data[k+1]=c.data[k+2]=c.data[k+3]=0}}
 drawImage(img,a,b,c,d,e,f,g,h){let sx=0,sy=0,sw=img._w,sh=img._h,dx,dy,dw,dh;if(arguments.length===3){dx=a;dy=b;dw=sw;dh=sh}else if(arguments.length===5){dx=a;dy=b;dw=c;dh=d}else{sx=a;sy=b;sw=c;sh=d;dx=e;dy=f;dw=g;dh=h}
  for(let j=0;j<dh;j++)for(let i=0;i<dw;i++){const px=sx+Math.floor(i*sw/dw),py=sy+Math.floor(j*sh/dh);if(px<0||py<0||px>=img._w||py>=img._h)continue;const k=(py*img._w+px)*4;if(img.data[k+3]>0)this._px(Math.round(dx)+i,Math.round(dy)+j,img.data[k],img.data[k+1],img.data[k+2],img.data[k+3]/255)}}
 getImageData(x,y,w,h){const o=new Uint8ClampedArray(w*h*4),c=this.c;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=c._w||Y>=c._h)continue;const k=(Y*c._w+X)*4,q=(j*w+i)*4;o[q]=c.data[k];o[q+1]=c.data[k+1];o[q+2]=c.data[k+2];o[q+3]=c.data[k+3]}return{data:o,width:w,height:h}}
 putImageData(d,x,y){const c=this.c;for(let j=0;j<d.height;j++)for(let i=0;i<d.width;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=c._w||Y>=c._h)continue;const k=(Y*c._w+X)*4,q=(j*d.width+i)*4;c.data[k]=d.data[q];c.data[k+1]=d.data[q+1];c.data[k+2]=d.data[q+2];c.data[k+3]=d.data[q+3]}}
 createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4),width:w,height:h}}createRadialGradient(){return{addColorStop:noop}}
 save(){}restore(){}beginPath(){}arc(){}fill(){}stroke(){}moveTo(){}lineTo(){}translate(){}scale(){}}
const els={};const mkEl=()=>({style:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,appendChild:noop,remove:noop,innerHTML:'',textContent:'',onclick:null,value:'',setAttribute:noop,prepend:noop});
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.document={getElementById:id=>els[id]||(els[id]=id==='cv'?new Canvas():mkEl()),createElement:t=>t==='canvas'?new Canvas():mkEl(),body:{prepend:noop,appendChild:noop},hidden:false};
global.window=global;global.innerWidth=390;global.innerHeight=800;global.devicePixelRatio=2;global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
global.btoa=global.btoa||(s=>Buffer.from(s,'binary').toString('base64'));global.atob=global.atob||(s=>Buffer.from(s,'base64').toString('binary'));
})();
