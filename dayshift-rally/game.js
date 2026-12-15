'use strict';
(() => {
const $ = id => document.getElementById(id);
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,s) => [a[0]*s,a[1]*s,a[2]*s];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm = a => mul(a,1/(Math.hypot(...a)||1));
const colorCache = new Map();
function color(hex){
 if(Array.isArray(hex)) return hex;
 if(!colorCache.has(hex)){let n=parseInt(hex.replace('#',''),16);colorCache.set(hex,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255])}
 return colorCache.get(hex);
}
const tint = (c,s) => color(c).map(v=>clamp(v*s,0,1));
function hash(x,z,s=0){let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function noise(x,z,s){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
function rng(seed){let n=seed>>>0;return () => {n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
class Mesh {
 constructor(lowDetail=false){this.data=[];this.lowDetail=lowDetail}
 tri(a,b,c,col,up=false){
  let n=norm(cross(sub(b,a),sub(c,a)));
  if(up&&n[1]<0){const t=b;b=c;c=t;n=mul(n,-1)}
  const k=color(col);
  for(const p of [a,b,c]) this.data.push(...p,...n,...k);
 }
 quad(a,b,c,d,col,up=false){this.tri(a,b,c,col,up);this.tri(a,c,d,col,up)}
 box(x,y,z,w,h,d,col){
  let X=w/2,Y=h/2,Z=d/2;
  let p=[[x-X,y-Y,z-Z],[x+X,y-Y,z-Z],[x+X,y+Y,z-Z],[x-X,y+Y,z-Z],
   [x-X,y-Y,z+Z],[x+X,y-Y,z+Z],[x+X,y+Y,z+Z],[x-X,y+Y,z+Z]];
  for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.quad(...f.map(i=>p[i]),col);
 }
 beam(a,b,r,col,n=6){
  let axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
  for(let i=0;i<n;i++){
   let t=i*2*Math.PI/n,q=(i+1)*2*Math.PI/n;
   let p=add(mul(u,Math.cos(t)*r),mul(v,Math.sin(t)*r));
   let s=add(mul(u,Math.cos(q)*r),mul(v,Math.sin(q)*r));
   this.quad(add(a,p),add(b,p),add(b,s),add(a,s),col);
  }
 }
 // Rings around the vertical axis, with optional tapered top.
 cone(x,y,z,r1,r2,h,col,n=7,phase=0){
  if(this.lowDetail)n=Math.min(n,5);
  for(let i=0;i<n;i++){
   let a=phase+i*Math.PI*2/n,b=phase+(i+1)*Math.PI*2/n;
   const p=[x+Math.cos(a)*r1,y,z+Math.sin(a)*r1],q=[x+Math.cos(b)*r1,y,z+Math.sin(b)*r1];
   const r=[x+Math.cos(b)*r2,y+h,z+Math.sin(b)*r2],s=[x+Math.cos(a)*r2,y+h,z+Math.sin(a)*r2];
   this.quad(p,s,r,q,col);
   if(r2>0)this.tri([x,y+h,z],s,r,col,true);
  }
 }
 blob(x,y,z,rx,ry,rz,col,seed=0){
  if(this.lowDetail){
   for(let i=0;i<5;i++){
    let a=i*2*Math.PI/5,b=(i+1)*2*Math.PI/5;
    let p=[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz],q=[x+Math.cos(b)*rx,y,z+Math.sin(b)*rz];
    this.tri(p,[x,y+ry,z],q,col,true);
    this.tri(q,[x,y-ry*.6,z],p,col);
   }return;
  }
  let n=7, rings=[];
  for(let j=0;j<3;j++){
   let row=[];let yy=[-.55,.08,.66][j],scale=[.72,1,.63][j];
   for(let i=0;i<n;i++){let a=i*2*Math.PI/n, r=scale*(.85+hash(i,j,seed)*.27);row.push([x+Math.cos(a)*rx*r,y+yy*ry,z+Math.sin(a)*rz*r])}rings.push(row)
  }
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){let k=(i+1)%n;this.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],col)}
  for(let i=0;i<n;i++){let k=(i+1)%n;this.tri(rings[2][i],[x,y+ry,z],rings[2][k],col,true)}
 }
 wheel(x,y,z,r,width,col,n=12){
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
   const p=[x-width/2,y+Math.cos(a)*r,z+Math.sin(a)*r],q=[x+width/2,y+Math.cos(a)*r,z+Math.sin(a)*r];
   const s=[x-width/2,y+Math.cos(b)*r,z+Math.sin(b)*r],t=[x+width/2,y+Math.cos(b)*r,z+Math.sin(b)*r];
   this.quad(p,s,t,q,col);this.tri([x-width/2,y,z],s,p,col);this.tri([x+width/2,y,z],q,t,col);
  }
 }
}
const canvas=$('world');
let gl2=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
let gl=gl2||canvas.getContext('webgl',{antialias:true,alpha:true});
let ctx=gl?null:canvas.getContext('2d');
const identity = new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
let program, loc, buffers={};
function initGL(){
 if(!gl)return;
 const vs=`
 attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor;
 uniform mat4 uModel; uniform vec3 uEye,uRight,uUp,uForward; uniform float uAspect,uFocal;
 varying vec3 vColor; varying float vDist;
 void main(){
  vec3 p=(uModel*vec4(aPos,1.0)).xyz;
  vec3 n=normalize(mat3(uModel)*aNormal);
  vec3 d=p-uEye; float z=dot(d,uForward);
  gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,1.0005*z-0.300075,z);
  float light=0.68+0.32*max(dot(n,normalize(vec3(-0.48,0.83,-0.36))),0.0);
  vColor=aColor*light; vDist=length(d);
 }`;
 const fs=`precision mediump float;
 varying vec3 vColor; varying float vDist; uniform float uAlpha,uGhost;
 void main(){float fog=smoothstep(105.0,430.0,vDist);
 vec3 col=mix(vColor,vec3(0.87,0.87,0.75),fog*0.92);
 col=mix(col,vec3(0.23,0.83,0.95),uGhost*0.65);
 gl_FragColor=vec4(col,uAlpha);}`;
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const vertexSource=gl2?'#version 300 es\n'+vs.replace(/attribute /g,'in ').replace(/varying /g,'out '):vs;
 const fragmentSource=gl2?'#version 300 es\n'+fs.replace('precision mediump float;','precision mediump float;\nout vec4 fragColor;').replace(/varying /g,'in ').replace('gl_FragColor','fragColor'):fs;
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 loc={};for(const n of ['aPos','aNormal','aColor'])loc[n]=gl.getAttribLocation(program,n);
 for(const n of ['uModel','uEye','uRight','uUp','uForward','uAspect','uFocal','uAlpha','uGhost'])loc[n]=gl.getUniformLocation(program,n);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
}
function upload(name,mesh){
 if(name==='world')lastSoftView='';
 if(buffers[name]&&gl)gl.deleteBuffer(buffers[name].buffer);
 const data=new Float32Array(mesh.data);let b={data,count:data.length/9};
 if(gl){b.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}
 if(!gl&&name==='world'){
  let groups=new Map();
  for(let i=0;i<data.length;i+=27){
   let x=(data[i]+data[i+9]+data[i+18])/3,z=(data[i+2]+data[i+11]+data[i+20])/3;
   let gx=Math.floor(x/45),gz=Math.floor(z/45),key=gx+','+gz;
   if(!groups.has(key))groups.set(key,{x:(gx+.5)*45,z:(gz+.5)*45,values:[]});
   let g=groups.get(key);for(let k=0;k<27;k++)g.values.push(data[i+k]);
  }
  b.chunks=Array.from(groups.values(),g=>({x:g.x,z:g.z,data:new Float32Array(g.values)}));
 }
 buffers[name]=b;
}
function drawGL(name,model=identity,alpha=1,ghost=0){
 const b=buffers[name];if(!b)return;
 gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
 for(const [n,off] of [['aPos',0],['aNormal',12],['aColor',24]]){gl.enableVertexAttribArray(loc[n]);gl.vertexAttribPointer(loc[n],3,gl.FLOAT,false,36,off)}
 gl.uniformMatrix4fv(loc.uModel,false,model);gl.uniform1f(loc.uAlpha,alpha);gl.uniform1f(loc.uGhost,ghost);
 gl.drawArrays(gl.TRIANGLES,0,b.count);
}
try{initGL()}catch(e){console.error(e);$('toast').textContent='Graphics initialization failed';$('toast').classList.add('show')}

const LENGTH=540;
let seed=0,theme,phase=0,secondPhase=0,worldObjects=[];
const themes=[
 {name:'Copper Coast',grass:'#91ae66',dry:'#b8b879',high:'#b8a174',rock:'#be805d',rock2:'#d19b72',tree:'#56835a',tree2:'#76a468',water:'#60b2b4',road:'#777b70',edge:'#bb9870',desc:'Coastal hills, river crossings and sweeping bends.'},
 {name:'Sierra Valley',grass:'#8cae79',dry:'#b2bd83',high:'#a69d79',rock:'#9a7864',rock2:'#b59979',tree:'#477a60',tree2:'#6a996c',water:'#60aab5',road:'#737a75',edge:'#b19c7a',desc:'Pine ridges, open valleys and high-speed ramps.'},
 {name:'Sunset Mesa',grass:'#b5a765',dry:'#c6ac72',high:'#b58d65',rock:'#c67a53',rock2:'#dc9567',tree:'#768b50',tree2:'#99a362',water:'#6aaca8',road:'#7e7869',edge:'#c19a6d',desc:'Warm sandstone cliffs and winding desert roads.',kind:'mesa',sky:'linear-gradient(#e9a67d 0%,#f1c79f 45%,#f8dfb0 78%,#ddba8a 100%)'},
 {name:'Frost Alpine',grass:'#c4d3ca',dry:'#d8dfd5',high:'#e0e9e5',rock:'#718796',rock2:'#9daeb5',tree:'#376e65',tree2:'#548c7d',water:'#73b9cd',road:'#68767b',edge:'#b4c2bf',desc:'Snowy ridges, icy rivers and high mountain ramps.',kind:'snow',sky:'linear-gradient(#79a9ce 0%,#c4e0ea 48%,#e6f0ec 80%,#ccdce0 100%)'},
 {name:'Neon Badlands',grass:'#a4809c',dry:'#bc91a3',high:'#a37e91',rock:'#915e7c',rock2:'#c18499',tree:'#665d86',tree2:'#8b77a4',water:'#62b8c1',road:'#686477',edge:'#a17e91',desc:'Purple canyons, luminous pylons and sweeping roads.',kind:'neon',sky:'radial-gradient(ellipse at 73% 19%,#ffe2b4 0%,#efadd0 10%,transparent 30%),linear-gradient(#877ebc 0%,#d6a6c3 48%,#f4c4ae 80%,#b98ba5 100%)'}
];
themes[0].kind='coast';themes[1].kind='forest';
function routeX(z,a,b,kind){
 let bend=kind==='snow'?8:kind==='neon'?11:kind==='mesa'?6:0;
 return 30*(Math.sin(z/68+a)-Math.sin(a))+15*(Math.sin(z/31+b)-Math.sin(b))
  +bend*(Math.sin(z/19+a)-Math.sin(a));
}
function roadX(z){return routeX(z,phase,secondPhase,theme.kind)}
function riverZ(x,which=0){return (which?365:181)+(which?12:17)*Math.sin(x/(which?49:43)+(which?1:0))}
function baseH(x,z){
 const dist=Math.abs(x-roadX(z));
 const side=smooth(14,85,dist);
 const broad=1.7*Math.sin(z/43)+1.1*Math.sin(z/22)+.65*Math.sin(x/37+z/51);
 const relief=theme.kind==='snow'?1.55:theme.kind==='mesa'?1.3:theme.kind==='neon'?1.18:1;
 const hills=(noise(x/48,z/48,seed+2)*11+noise(x/21,z/21,seed+5)*3-5)*side*relief;
 const outer=smooth(105,210,Math.abs(x))* (8+noise(x/34,z/40,seed+8)*32);
 return broad+hills+outer;
}
function wetness(x,z){
 return Math.max(1-smooth(10,27,Math.abs(z-riverZ(x))),1-smooth(8,22,Math.abs(z-riverZ(x,1))));
}
function groundH(x,z){return baseH(x,z)-15*wetness(x,z)}
function rampH(z){
 let h=0;
 let ramps=theme.kind==='snow'?[79,211,329,464]:theme.kind==='mesa'?[104,267,432]:theme.kind==='neon'?[86,195,318,466]:[93,284,455];
 for(const r of ramps){
  const d=z-r;
  if(d>=-16&&d<6) h+=d<0? 3.0*smooth(-16,0,d):3.0*(1-smooth(0,6,d));
 }
 return h;
}
function roadH(z){return baseH(roadX(z),z)+.27+rampH(z)}
function roadWidth(z){return 7.3+1.0*Math.sin(z/39+phase)}
function branches(s=seed){
 let sign=(s&1)?1:-1;
 return [{start:120,end:242,offset:sign*32},{start:309,end:415,offset:-sign*30}];
}
function branchX(b,z){
 let t=clamp((z-b.start)/(b.end-b.start),0,1);
 return roadX(z)+Math.sin(t*Math.PI)*b.offset;
}
function branchH(b,z){return baseH(branchX(b,z),z)+.31+rampH(z)}
function branchAt(x,z,margin=4.2){
 for(let b of branches())if(z>b.start&&z<b.end&&Math.abs(x-branchX(b,z))<margin)return b;
 return null;
}
function surfaceH(x,z){
 let d=Math.abs(x-roadX(z)),w=roadWidth(z);
 if(d<w+1.5)return roadH(z);
 let branch=branchAt(x,z);if(branch)return branchH(branch,z);
 return groundH(x,z)+.06;
}
function addLandmarks(m){
 // Landmark positions are independent of the driving corridor and car physics.
 for(let z of [58,230,408]){
  let side=z===230?-1:1,x=roadX(z)+side*27,y=groundH(x,z);
  if(theme.kind==='coast'||theme.kind==='forest'){
   // Wind turbines with three tapered blades.
   m.cone(x,y-.5,z,1.2,.65,1.1,'#8e8069');
   m.cone(x,y+.5,z,.62,.23,11,'#e6ddbd');
   m.blob(x,y+11.4,z-.25,.65,.65,.85,'#eee2c2',z);
   for(let k=0;k<3;k++){
    let a=k*2*Math.PI/3+.35,dx=Math.cos(a),dy=Math.sin(a);
    let p=[x+dx*.4,y+11.4+dy*.4,z-.9],q=[x+dx*5.2,y+11.4+dy*5.2,z-.9];
    m.quad(p,[x+dx*2-dy*.42,y+11.4+dy*2+dx*.42,z-.9],q,[x+dx*2+dy*.16,y+11.4+dy*2-dx*.16,z-.9],'#eee4c9');
   }
  }else if(theme.kind==='snow'){
   // Ski lift towers and suspended cable.
   m.beam([x,y-.5,z],[x,y+10,z],.32,'#596d76');
   m.box(x,y+9.7,z,5,.45,.65,'#62737a');
   m.beam([x-2,y+10,z-24],[x-2,y+10,z+24],.035,'#59646c',4);
   m.beam([x-2,y+10,z+8],[x-2,y+7.8,z+8],.07,'#59646c',4);
   m.box(x-2,y+7.8,z+8,1.5,.22,.9,'#e1774e');
  }else if(theme.kind==='neon'){
   m.cone(x,y-.3,z,2,1.3,1,'#5f526c');
   m.cone(x,y+.7,z,1.1,.55,8,'#73617e',6);
   for(let j=0;j<3;j++)m.cone(x,y+2+j*2,z,1.03-j*.14,1.03-j*.14,.24,'#f49abe',6);
   m.cone(x,y+8.7,z,.9,0,2,'#7ce2df',6);
  }else{
   // Layered desert spires.
   m.cone(x,y-1,z,4,2.5,3,theme.rock,7);
   m.cone(x,y+2,z,2.5,1.8,5,theme.rock2,7);
   m.cone(x,y+7,z,1.8,.7,3,theme.rock,7);
  }
 }
 // A sandstone or ice arch spans the route with generous clearance.
 {
  let z=238,x=roadX(z),y=roadH(z),rock=theme.kind==='snow'?theme.rock2:theme.rock;
  for(let s of [-1,1]){
   m.beam([x+s*13,y-1,z],[x+s*11,y+7,z],2.6,rock,7);
   m.beam([x+s*11,y+7,z],[x+s*6,y+10,z],2.2,rock,7);
  }
  m.beam([x-6,y+10,z],[x+6,y+10,z],2.1,rock,7);
 }
 // Small hot-air balloons add depth to the skyline.
 if(theme.kind==='coast'||theme.kind==='mesa'||theme.kind==='neon'){
  for(let i=0;i<3;i++){
   let x=(i%2?-1:1)*(37+i*24),z=105+i*153,y=29+i*5;
   let col=['#ef7953','#edbc62','#73bbba'][i];
   m.blob(x,y,z,2.7,3.5,2.7,col,i+seed);
   for(let s of [-1,1])m.beam([x+s*1.1,y-1.7,z],[x+s*.45,y-3.7,z],.06,'#6d6252',4);
   m.box(x,y-3.9,z,1.1,.7,1,'#94724f');
  }
 }
}
function makeWorld(){
 const random=rng(seed), m=new Mesh(!gl);worldObjects=[];
 // Triangular terrain with a slightly irregular grid.
 const step=gl?5:10, x0=-230,z0=-85,nx=460/step,nz=Math.floor(755/step), grid=[];
 for(let j=0;j<=nz;j++){
  const row=[];
  for(let i=0;i<=nx;i++){
   let x=x0+i*step+(i>0&&i<nx?(hash(i,j,seed)-.5)*2.6:0);
   let z=z0+j*step+(j>0&&j<nz?(hash(i,j,seed+1)-.5)*2.6:0);
   let lowRoad=!gl? .65*(1-smooth(10,18,Math.abs(x-roadX(z)))):0;
   row.push([x,groundH(x,z)-lowRoad,z]);
  }grid.push(row)
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  let a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
  let x=(a[0]+c[0])/2,z=(a[2]+c[2])/2,y=(a[1]+c[1])/2;
  let n=noise(x/23,z/23,seed+12), col=y<-3?theme.high:n>.67?theme.dry:theme.grass;
  if(y>14)col=theme.high;
  let shade=.94+hash(i,j,seed+14)*.11;
  if(hash(i,j,seed)>.5){m.tri(a,b,c,tint(col,shade),true);m.tri(a,c,d,tint(col,shade*.985),true)}
  else{m.tri(a,b,d,tint(col,shade),true);m.tri(b,c,d,tint(col,shade*.985),true)}
 }
 // River surfaces, small highlights and banks.
 for(let which=0;which<2;which++){
  for(let x=-230;x<230;x+=4){
   let a=riverZ(x,which),b=riverZ(x+4,which),w=which?18:22;
   m.quad([x,-4.1,a-w],[x+4,-4.1,b-w],[x+4,-4.1,b+w],[x,-4.1,a+w],tint(theme.water,.93+hash(x,which,seed)*.12),true);
   if(hash(x,which,seed+2)>.42){
    let zz=a+(hash(x,which,seed+3)-.5)*w;
    m.quad([x,-4.06,zz],[x+2.7,-4.06,zz+.1],[x+2.4,-4.06,zz+.24],[x,-4.06,zz+.16],'#a8d2c8',true);
   }
  }
 }
 // Road, shoulders and painted markings.
 const section=(z,off,dy=0)=>[roadX(z)+off,roadH(z)+dy,z];
 for(let z=-35;z<LENGTH+30;z+=2){
  let zz=z+2,w=roadWidth(z),ww=roadWidth(zz);
  for(let s of [-1,1]){
   m.quad(section(z,s*w),section(zz,s*ww),section(zz,s*(ww+1.6),-.08),section(z,s*(w+1.6),-.08),theme.edge,true);
   if(rampH(z)>.15||rampH(zz)>.15){
    let a=section(z,s*(w+1.6),-.08),b=section(zz,s*(ww+1.6),-.08);
    let c=[b[0]+s*2,groundH(b[0]+s*2,zz),zz],d=[a[0]+s*2,groundH(a[0]+s*2,z),z];
    m.quad(a,b,c,d,theme.edge);
   }
   m.quad(section(z,s*(w-.48),.024),section(zz,s*(ww-.48),.024),section(zz,s*(ww-.28),.024),section(z,s*(w-.28),.024),'#e9d9ad',true);
  }
  m.quad(section(z,-w),section(zz,-ww),section(zz,ww),section(z,w),tint(theme.road,.96+hash(z,1,seed)*.045),true);
  if(((z+35)%10)<4)m.quad(section(z,-.10,.03),section(zz,-.10,.03),section(zz,.10,.03),section(z,.10,.03),'#e5ce93',true);
  // Alternating rumble strips mark ramps and bends.
  if(rampH(z)>0||Math.abs(roadX(z+8)-2*roadX(z)+roadX(z-8))>1.1){
   for(let s of [-1,1])m.quad(section(z,s*(w-.8),.035),section(zz,s*(ww-.8),.035),
    section(zz,s*(ww-.35),.035),section(z,s*(w-.35),.035),Math.floor((z+35)/2)%2?'#e9d9ad':'#df6544',true);
  }
  // Raised bridge decks and guard rails at water crossings.
  if(wetness(roadX(z),z)>.3){
   for(let s of [-1,1]){
    let p=section(z,s*(w+1.3),-.1),q=section(zz,s*(ww+1.3),-.1);
    m.quad(p,q,add(q,[0,-.65,0]),add(p,[0,-.65,0]),'#8c765d');
    m.quad(add(p,[0,.62,0]),add(q,[0,.62,0]),add(q,[0,.83,0]),add(p,[0,.83,0]),'#dbc397');
    if(z%4===1||z%4===-3)m.box(p[0],p[1]+.34,p[2],.16,.8,.16,'#826b52');
   }
  }
 }
 // Subtle worn patches on the pavement.
 for(let i=0;i<190;i++){
  let z=-25+hash(i,1,seed)*590,off=(hash(i,2,seed)-.5)*roadWidth(z)*1.8;
  let len=.15+hash(i,3,seed)*.65,w=.04+hash(i,4,seed)*.19;
  m.quad(section(z,off-w,.04),section(z+len,off-w,.04),section(z+len,off+w,.04),section(z,off+w,.04),tint(theme.road,.86+hash(i,5,seed)*.12),true);
 }
 // Gravel shortcuts split from the main road and cross the rivers.
 for(const b of branches())for(let z=b.start;z<b.end;z+=2){
  let zz=Math.min(z+2,b.end);
  const p=(q,off,dy=0)=>[branchX(b,q)+off,branchH(b,q)+dy,q];
  m.quad(p(z,-4.1,-.04),p(zz,-4.1,-.04),p(zz,4.1,-.04),p(z,4.1,-.04),theme.edge,true);
  m.quad(p(z,-3.4),p(zz,-3.4),p(zz,3.4),p(z,3.4),tint(theme.road,1.08),true);
  if(wetness(branchX(b,z),z)>.3){
   for(let s of [-1,1]){
    m.quad(p(z,s*4,-.05),p(zz,s*4,-.05),p(zz,s*4,-.7),p(z,s*4,-.7),'#887359');
    m.beam(p(z,s*4,.65),p(zz,s*4,.65),.07,'#e4cca0',4);
   }
  }
 }
 // Start and finish markings.
 for(let lineZ of [0,LENGTH-2]){
  let w=roadWidth(lineZ);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){
   let x0=-w+i*2*w/12,x1=-w+(i+1)*2*w/12,zz=lineZ+j*.85;
   m.quad(section(zz,x0,.055),section(zz+.85,x0,.055),section(zz+.85,x1,.055),section(zz,x1,.055),(i+j)%2?'#f5e8c9':'#444c46',true);
  }
 }
 // Roadside posts, direction boards and start flags.
 for(let z=12;z<LENGTH;z+=13){
  for(let s of [-1,1]){
   let x=roadX(z)+s*(roadWidth(z)+2.25),y=baseH(x,z);
   m.box(x,y+.48,z,.16,.96,.16,'#eee2c1');m.box(x,y+.79,z,.18,.18,.18,'#e3633e');
  }
 }
 for(let z=35;z<LENGTH-15;z+=48){
  let s=(Math.cos(z/31+secondPhase)>0)?-1:1,x=roadX(z)+s*(roadWidth(z)+3),y=baseH(x,z);
  m.box(x,y+1.1,z,.17,2.2,.17,'#735a43');m.box(x,y+2,z,1.45,.85,.16,'#f0ad49');
  // Two angled dark bars form a chevron facing the approach.
  m.quad([x-.45,y+2.34,z-.09],[x-.13,y+2.34,z-.09],[x+.33,y+2,z-.09],[x+.02,y+2,z-.09],'#4a493e');
  m.quad([x+.02,y+2,z-.09],[x+.33,y+2,z-.09],[x-.13,y+1.66,z-.09],[x-.45,y+1.66,z-.09],'#4a493e');
 }
 for(let s of [-1,1]){
  let x=roadX(0)+s*(roadWidth(0)+1.7),y=baseH(x,0);
  m.cone(x,y,0,.12,.10,4.2,'#e5d6b0',7);
  m.quad([x,y+4.1,0],[x+s*1.7,y+3.8,0],[x+s*1.7,y+2.85,0],[x,y+3.05,0],'#ec5739');
 }
 // Finish gate and pylons.
 {
  let z=LENGTH,x=roadX(z),y=roadH(z);
  for(let s of [-1,1]){
   m.box(x+s*8.4,y+2.8,z,.8,5.6,1.2,'#f3a73f');
   m.box(x+s*8.4,y+.5,z,1.35,1,1.6,'#674e3e');
   m.box(x+s*8.4,y+3.4,z,.88,.45,1.25,'#fff0c4');
  }
  m.box(x,y+5.3,z,17.7,1.1,1.25,'#ed613b');
  m.box(x,y+5.9,z,17.9,.18,1.4,'#ffd47a');
  for(let i=-6;i<=6;i+=2)m.box(x+i,y+5.3,z-.65,1,.38,.08,'#ffdfa0');
 }
 // Forest and rock clusters, with a clear driving corridor.
 for(let i=0;i<1150;i++){
  let x=(random()-.5)*425,z=-65+random()*700;
  if(Math.abs(x-roadX(z))<roadWidth(z)+5||branchAt(x,z,7)||wetness(x,z)>.13)continue;
  let y=groundH(x,z),r=random();
  if(r<.48){
   let h=2.5+random()*4.3,rr=h*(.23+random()*.08);
   if(gl)for(let k=0;k<7;k++){
    let a=k*2*Math.PI/7,b=(k+1)*2*Math.PI/7;
    let ax=x+Math.cos(a)*rr*1.1+.45,az=z+Math.sin(a)*rr*.8+.3;
    let bx=x+Math.cos(b)*rr*1.1+.45,bz=z+Math.sin(b)*rr*.8+.3;
    m.tri([x+.45,groundH(x+.45,z+.3)+.21,z+.3],[ax,groundH(ax,az)+.21,az],[bx,groundH(bx,bz)+.21,bz],tint(theme.grass,.79),true);
   }
   let a=random(),b=random();
   if(theme.kind==='mesa'){
    m.cone(x,y-.2,z,.25,.22,h*.86,theme.tree,7,a);
    for(let s of [-1,1]){
     m.beam([x,y+h*.43,z],[x+s*rr*.8,y+h*.53,z],.17,theme.tree);
     m.beam([x+s*rr*.8,y+h*.53,z],[x+s*rr*.8,y+h*.79,z],.17,theme.tree);
    }
    m.cone(x,y+h*.85,z,.22,.08,h*.15,theme.tree2,7,b);
   }else if(theme.kind==='coast'&&hash(i,8,seed)>.42){
    m.beam([x,y-.2,z],[x+rr*.26,y+h*.72,z],.16,'#876447');
    for(let k=0;k<6;k++){
     let t=k*Math.PI/3+a,dx=Math.cos(t)*rr*1.5,dz=Math.sin(t)*rr*1.5;
     let top=[x+rr*.26,y+h*.76,z],tip=[top[0]+dx,y+h*.67,z+dz];
     m.quad(top,[top[0]+dx*.52-dz*.2,y+h*.84,z+dz*.52+dx*.2],tip,[top[0]+dx*.52+dz*.2,y+h*.84,z+dz*.52-dx*.2],theme.tree2,true);
    }
   }else{
    m.cone(x,y-.25,z,.19,.13,h*.45,'#765a42',6);
    m.cone(x,y+h*.18,z,rr,0,h*.68,theme.tree,7,a);
    m.cone(x,y+h*.46,z,rr*.76,0,h*.55,theme.tree2,7,b);
    if(theme.kind==='snow')m.cone(x,y+h*.72,z,rr*.39,0,h*.30,'#edf3e9',7,b);
   }
  }else if(r<.76){
   let h=.45+random()*1.1;
   m.blob(x,y+h*.27,z,h*.8,h*.75,h*.8,theme.tree2,i);
  }else{
   let h=1+random()*3,rr=h*(.55+random()*.35);
   m.blob(x,y+h*.28,z,rr,h,rr*.85,random()>.5?theme.rock:theme.rock2,i);
   if(h>2.4)worldObjects.push({x,z,r:rr*.65});
  }
 }
 // Eroded sandstone formations along the outer valley.
 for(let i=0;i<48;i++){
  let s=i%2?1:-1,x=s*(95+random()*125),z=-65+random()*720,y=groundH(x,z)-3;
  let r=7+random()*13,h=10+random()*28;
  let rings=[],n=8,turn=random(),levels=[0,.19,.27,.67,.72,1],sizes=[1.5,1.08,1,.77,.79,.42];
  for(let j=0;j<levels.length;j++){
   let ring=[];
   for(let k=0;k<n;k++){
    let a=turn+k*2*Math.PI/n,rad=r*sizes[j]*(.77+hash(k,i,seed)*.4);
    ring.push([x+Math.cos(a)*rad+j*.28,y+h*levels[j]+(hash(k,i,seed+4)-.5)*h*.11,z+Math.sin(a)*rad*.78]);
   }rings.push(ring);
  }
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
   let l=(k+1)%n;
   m.quad(rings[j][k],rings[j+1][k],rings[j+1][l],rings[j][l],j===1||j===3?theme.rock2:theme.rock);
  }
  for(let k=0;k<n;k++)m.tri(rings[5][k],[x+1.4,y+h*1.02,z],rings[5][(k+1)%n],theme.rock2,true);
 }
 // A lighthouse marks the finish from the surrounding hills.
 {
  let x=roadX(LENGTH)+23,z=LENGTH+5,y=groundH(x,z);
  m.cone(x,y-1,z,3.4,2.8,2.1,'#8d8069',10);
  m.cone(x,y+1,z,2.4,2.05,5,'#f0ddaf',10);
  m.cone(x,y+6,z,2.05,1.8,2.1,'#e96943',10);
  m.cone(x,y+8.1,z,1.8,1.65,2,'#f0ddaf',10);
  m.cone(x,y+10,z,2.25,2.25,.35,'#77654e',10);
  m.cone(x,y+10.35,z,1.4,1.4,1.8,'#ffd68a',10);
  m.cone(x,y+12.15,z,1.95,.18,1.5,'#e96943',10);
 }
 // Scattered low grass tufts and wildflowers near the track.
 for(let i=0;i<1250;i++){
  let z=-30+random()*620,s=random()<.5?-1:1,x=roadX(z)+s*(roadWidth(z)+2.6+random()*36);
  if(wetness(x,z)>.08)continue;
  let y=groundH(x,z)-.03,h=.18+random()*.45;
  if(!gl&&i%3!==0)continue;
  m.tri([x-.13,y,z],[x+.04,y+h,z+.03],[x+.13,y,z],theme.tree2);
  if(i%5===0){m.tri([x,y,z-.12],[x+.13,y+h*.85,z],[x,y,z+.12],'#d9a55e')}
 }
 // Clouds are simple faceted shapes in the distance.
 for(let i=0;i<15;i++){
  let x=(random()-.5)*700,z=60+random()*610,y=42+random()*32;
  m.blob(x,y,z,10+random()*10,3+random()*2,6+random()*5,'#f6edcf',i+seed);
  m.blob(x+9,y-1,z+1,8,2.6,6,'#f6edcf',i+seed+1);
  m.blob(x-8,y-1,z-1,8,2.2,6,'#f6edcf',i+seed+2);
 }
 addLandmarks(m);
 upload('world',m);
}
const paints=[
 {id:'ember',name:'Ember Red',color:'#e44730',price:0},
 {id:'lagoon',name:'Lagoon Teal',color:'#27a8a1',price:80},
 {id:'sunbeam',name:'Sunbeam Gold',color:'#e6a932',price:80},
 {id:'cobalt',name:'Cobalt Blue',color:'#397dd1',price:100},
 {id:'orchid',name:'Orchid Violet',color:'#a765c4',price:120},
 {id:'pearl',name:'Pearl White',color:'#e6dfca',price:120}
];
const vehicles=[
 {id:'pickup',name:'Trail Pickup',price:0,desc:'Open bed and a steel roll bar'},
 {id:'coupe',name:'Sable Coupe',price:250,desc:'Low wedge body and rear spoiler'},
 {id:'buggy',name:'Dune Buggy',price:350,desc:'Exposed cage and wide tires'},
 {id:'van',name:'Expedition Van',price:450,desc:'Tall cabin and roof rack'},
 {id:'hatch',name:'Metro Rally',price:550,desc:'Compact hatch with roof scoop'}
];
function buildVariant(m,id,body,bright){
 const dark='#303b3d',metal='#aab5ac',glass='#355968';
 // Beveled body shells, built from cross sections.
 function hull(rows,col){
  let rings=rows.map(([z,w,lo,hi])=>[
   [-w,lo,z],[w,lo,z],[w,hi-.12,z],[w-.15,hi,z],[-w+.15,hi,z],[-w,hi-.12,z]
  ]);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<6;i++){
   let k=(i+1)%6;m.quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],col);
  }
  for(let end of [rings[0],rings.at(-1)])for(let i=1;i<5;i++)m.tri(end[0],end[i],end[i+1],col);
 }
 m.box(0,.45,0,1.5,.23,3.05,dark);
 if(id==='coupe'){
  hull([[-1.63,.87,.54,.91],[-.85,.93,.54,1.02],[.7,.87,.54,.91],[1.62,.74,.53,.73]],body);
  m.quad([-.71,1.02,-.95],[.71,1.02,-.95],[.55,1.46,-.4],[-.55,1.46,-.4],glass);
  m.quad([-.55,1.46,-.4],[.55,1.46,-.4],[.52,1.43,.14],[-.52,1.43,.14],bright,true);
  m.quad([-.52,1.43,.14],[.52,1.43,.14],[.7,.94,.72],[-.7,.94,.72],glass);
  for(let s of [-1,1]){
   m.quad([s*.71,1.02,-.95],[s*.55,1.46,-.4],[s*.52,1.43,.14],[s*.7,.94,.72],glass);
   m.box(s*.57,1.1,-1.42,.12,.4,.12,metal);
  }
  m.box(0,1.31,-1.42,1.94,.12,.37,body);
 }else if(id==='buggy'){
  hull([[-1.55,.7,.52,.88],[-.6,.76,.55,.95],[.8,.76,.55,.91],[1.6,.59,.52,.75]],body);
  m.box(0,1.02,-.25,.82,.2,.8,dark);
  m.box(0,1.22,-.63,.84,.48,.15,dark);
  for(let s of [-1,1]){
   m.beam([s*.67,.9,-1.2],[s*.59,1.75,-.65],.085,metal);
   m.beam([s*.59,1.75,-.65],[s*.56,1.65,.22],.085,metal);
   m.beam([s*.56,1.65,.22],[s*.72,.9,.75],.085,metal);
  }
  m.beam([-.59,1.75,-.65],[.59,1.75,-.65],.085,metal);
  m.beam([-.56,1.65,.22],[.56,1.65,.22],.085,metal);
  m.box(0,.86,1.18,.7,.12,.48,bright);
 }else if(id==='van'){
  hull([[-1.63,.88,.54,1.78],[-1.25,.92,.54,1.9],[.8,.89,.54,1.86],[1.58,.76,.54,.91]],body);
  m.quad([-.73,1.13,1.42],[.73,1.13,1.42],[.71,1.76,.86],[-.71,1.76,.86],glass);
  m.box(0,1.46,-1.635,1.38,.5,.035,glass);
  for(let s of [-1,1]){
   m.box(s*.902,1.48,-.12,.035,.51,1.75,glass);
   m.box(s*.91,1.48,-.15,.04,.55,.08,body);
   m.box(s*.64,2.02,-.25,.09,.19,2.2,metal);
  }
  for(let z=-1.1;z<.9;z+=.48)m.box(0,2.03,z,1.38,.08,.09,metal);
 }else{
  hull([[-1.58,.86,.54,1.02],[-.8,.92,.54,1.04],[.73,.89,.54,.97],[1.61,.76,.54,.78]],body);
  m.quad([-.76,1.04,-1.29],[.76,1.04,-1.29],[.6,1.64,-.83],[-.6,1.64,-.83],glass);
  m.quad([-.6,1.64,-.83],[.6,1.64,-.83],[.56,1.61,.18],[-.56,1.61,.18],bright,true);
  m.quad([-.56,1.61,.18],[.56,1.61,.18],[.72,.98,.76],[-.72,.98,.76],glass);
  for(let s of [-1,1])m.quad([s*.76,1.04,-1.29],[s*.6,1.64,-.83],[s*.56,1.61,.18],[s*.72,.98,.76],glass);
  m.box(0,1.67,-.23,.45,.12,.46,body);
  m.box(0,1.09,-1.5,1.8,.1,.27,body);
 }
 m.box(0,.48,-1.63,1.8,.17,.2,metal);
 m.box(0,.48,1.63,1.65,.16,.2,metal);
 m.box(0,.72,-1.65,.48,.15,.06,'#e9d8ae');
 for(let s of [-1,1]){
  m.box(s*.65,.82,-1.63,.29,.21,.08,'#ffae57');
  m.box(s*.56,.77,1.6,.28,.16,.1,'#fce4a0');
  m.box(s*.89,.83,-.02,.035,.08,1.3,'#f1cf88');
  for(let z of [-1.04,1.02]){
   let x=s*(id==='buggy'?.96:.88);
   m.wheel(x,.48,z,.45,id==='buggy'?.42:.36,'#252e32');
   m.wheel(x+s*.19,.48,z,.23,.025,metal,10);
   m.wheel(x+s*.21,.48,z,.095,.03,'#556264',8);
  }
 }
}
function buildVehicle(id,paint){
 const m=new Mesh(),red=paint.color,bright=tint(red,1.16),dark='#303b3d',metal='#aab5ac',glass='#355968';
 if(id!=='pickup'){buildVariant(m,id,red,bright);return m}
 m.box(0,.48,0,1.55,.25,3.05,dark);
 m.box(0,.76,-.04,1.79,.4,2.92,red);
 // Sloping hood and front fascia.
 m.quad([-.85,.95,.55],[.85,.95,.55],[.79,.84,1.62],[-.79,.84,1.62],bright,true);
 m.box(0,.76,1.53,1.57,.23,.19,red);
 m.box(0,.49,1.62,1.8,.18,.2,metal);
 m.box(0,.69,1.64,.79,.18,.08,dark);
 for(let s of [-1,1])m.box(s*.61,.77,1.64,.32,.17,.08,'#fce4a0');
 // Cabin, with angled windscreen and rear window.
 const a=[[-.76,.96,-.72],[.76,.96,-.72],[.72,.96,.68],[-.72,.96,.68]];
 const b=[[-.63,1.62,-.48],[.63,1.62,-.48],[.57,1.62,.28],[-.57,1.62,.28]];
 m.quad(b[0],b[3],b[2],b[1],bright,true);
 m.quad(a[3],a[2],b[2],b[3],glass);
 m.quad(a[0],b[0],b[1],a[1],glass);
 m.quad(a[0],a[3],b[3],b[0],glass);
 m.quad(a[1],b[1],b[2],a[2],glass);
 m.box(0,1.63,-.11,1.34,.085,.85,red);
 m.box(0,1.684,-.11,.24,.025,.83,'#f4d596');
 for(let s of [-1,1]){
  m.box(s*.73,1.2,-.05,.075,.48,.10,red);
  m.box(s*.85,1.01,-.02,.07,.08,1.35,bright);
  m.box(s*.91,.88,.02,.04,.12,.27,metal);
  m.box(s*.902,.78,-.15,.035,.09,1.15,'#f1cf88');
  m.box(s*.92,1.13,.48,.24,.15,.19,red);
 }
 // Open pickup bed and roll bar.
 m.box(0,.99,-1.13,1.41,.09,.77,dark);
 m.cone(0,1.035,-1.15,.28,.28,.12,'#252e32',12);
 m.cone(0,1.157,-1.15,.12,.12,.02,metal,10);
 for(let s of [-1,1]){
  m.box(s*.81,1.07,-1.14,.17,.24,.94,red);
  m.box(s*.65,1.31,-.68,.105,.64,.12,metal);
 }
 m.box(0,1.59,-.68,1.39,.11,.12,metal);
 m.box(0,1.06,-1.56,1.72,.26,.16,red);
 m.box(0,1.10,-1.65,1.30,.065,.035,'#f4c779');
 m.box(0,.49,-1.6,1.83,.2,.23,metal);
 m.box(0,.75,-1.66,.52,.18,.07,'#e9d8ae');
 for(let s of [-1,1]){
  m.box(s*.69,.84,-1.66,.25,.22,.08,'#ffae57');
  for(let z of [-1.05,1.02]){
   m.wheel(s*.88,.48,z,.45,.36,'#252e32',12);
   m.wheel(s*1.067,.48,z,.23,.025,'#aab5ac',10);
   m.wheel(s*1.085,.48,z,.095,.03,'#556264',8);
  }
 }
 return m;
}
function makeCar(){
 let g=saved.garage;
 upload('car',buildVehicle(g.selected,paints.find(p=>p.id===g.paint)||paints[0]));
 const dust=new Mesh(true);dust.blob(0,0,0,1,.7,1,'#cfb58a');upload('dust',dust);
 const sh=new Mesh();
 for(let i=0;i<18;i++){
  let a=i*2*Math.PI/18,b=(i+1)*2*Math.PI/18;
  sh.tri([0,0,0],[Math.cos(a)*1.18,0,Math.sin(a)*1.92],[Math.cos(b)*1.18,0,Math.sin(b)*1.92],'#26372d',true);
 }upload('shadow',sh);
}
function poseMatrix(x,y,z,yaw,pitch=0,roll=0){
 let r=[Math.cos(yaw),0,-Math.sin(yaw)],f=[Math.sin(yaw),0,Math.cos(yaw)],u=[0,1,0];
 let ff=add(mul(f,Math.cos(pitch)),mul(u,Math.sin(pitch)));
 let uu=sub(mul(u,Math.cos(pitch)),mul(f,Math.sin(pitch)));
 let rr=add(mul(r,Math.cos(roll)),mul(uu,Math.sin(roll)));
 uu=sub(mul(uu,Math.cos(roll)),mul(r,Math.sin(roll)));
 return new Float32Array([...rr,0,...uu,0,...ff,0,x,y,z,1]);
}
function dustMatrix(p){
 let m=poseMatrix(p.x,p.y,p.z,0),scale=p.size*(.5+p.age*2);
 for(let i=0;i<12;i++)m[i]*=scale;
 return m;
}
let camera={eye:[0,5,-10],right:[1,0,0],up:[0,1,0],forward:[0,0,1]},camMode=0;
let camInitialized=false,aspect=1,focal=1;
function updateCamera(dt,instant=false){
 const sy=Math.sin(car.yaw),cy=Math.cos(car.yaw);
 let distance=[8.0,13,1.5][camMode],height=[3.8,6.8,1.5][camMode];
 let offset=camMode===0?1.65:0;
 let desired=[car.x-sy*distance+cy*offset,car.y+height,car.z-cy*distance-sy*offset];
 // Keep the chase camera above the terrain at its own position.
 desired[1]=Math.max(desired[1],groundH(desired[0],desired[2])+1.1);
 if(!camInitialized||instant){camera.eye=desired;camInitialized=true}
 else{
  let t=1-Math.exp(-dt*(camMode===2?18:7));
  camera.eye=camera.eye.map((v,i)=>mix(v,desired[i],t));
 }
 let look=[car.x+sy*(camMode===2?12:4.8),car.y+(camMode===2?1.4:1.0),car.z+cy*(camMode===2?12:4.8)];
 camera.forward=norm(sub(look,camera.eye));
 camera.right=norm(cross([0,1,0],camera.forward));
 camera.up=norm(cross(camera.forward,camera.right));
}
function resize(){
 let dpr=Math.min(window.devicePixelRatio||1,1.7);
 let w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;if(gl)gl.viewport(0,0,w,h)}
 aspect=w/h;focal=1/Math.tan(58*Math.PI/360);
}
function drawSceneGL(){
 if(!program)return;
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 for(const [u,v] of [['uEye',camera.eye],['uRight',camera.right],['uUp',camera.up],['uForward',camera.forward]])gl.uniform3fv(loc[u],v);
 gl.uniform1f(loc.uAspect,aspect);gl.uniform1f(loc.uFocal,focal);
 gl.disable(gl.BLEND);gl.depthMask(true);drawGL('world');
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 let ground=surfaceH(car.x,car.z);
 let alt=Math.max(0,car.y-ground);
 drawGL('shadow',poseMatrix(car.x,ground+.075,car.z,car.yaw),clamp(.36-alt*.025,.08,.36));
 gl.depthMask(true);gl.disable(gl.BLEND);
 if(camMode!==2||mode==='menu')drawGL('car',poseMatrix(car.x,car.y,car.z,car.yaw,car.pitch,car.roll));
 if(ghostPose){
  gl.enable(gl.BLEND);gl.depthMask(false);
  drawGL('car',poseMatrix(ghostPose.x,ghostPose.y,ghostPose.z,ghostPose.yaw,ghostPose.pitch,ghostPose.roll),.42,1);
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 if(dustParticles.length){
  gl.enable(gl.BLEND);gl.depthMask(false);
  for(const p of dustParticles)drawGL('dust',dustMatrix(p),.38*(1-p.age/p.life));
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
}
// Depth-buffered software renderer for browsers without WebGL.
let softCanvas=null,softCtx=null,softImage=null,depthBuffer=null,pixels=null,lastSoftView='';
function drawScene2D(){
 let view=[canvas.width,canvas.height,...camera.eye,...camera.forward,car.x,car.y,car.z,car.yaw,car.pitch,car.roll,camMode,mode,ghostPose?.x,ghostPose?.y,ghostPose?.z,dustParticles[0]?.age,dustParticles.length].join(',');
 if(view===lastSoftView)return;
 lastSoftView=view;
 if(!softCanvas){
  softCanvas=document.createElement('canvas');softCtx=softCanvas.getContext('2d');
 }
 let W=Math.min(760,Math.max(240,Math.round(canvas.width*.6)));
 let H=Math.max(1,Math.round(W*canvas.height/canvas.width));
 if(softCanvas.width!==W||softCanvas.height!==H||!softImage){
  softCanvas.width=W;softCanvas.height=H;softImage=softCtx.createImageData(W,H);
  pixels=new Uint32Array(softImage.data.buffer);depthBuffer=new Float32Array(W*H);
 }
 pixels.fill(0);depthBuffer.fill(0);
 const E=camera.eye,R=camera.right,U=camera.up,F=camera.forward;
 const sx=W*.5,sy=H*.5,fx=focal/aspect*sx,fy=focal*sy;
 const lx=-.47,ly=.82,lz=-.36;
 function collect(name,m=identity,alpha=1,ghost=0){
  const buffer=buffers[name];if(!buffer)return;
  const direct=m===identity;
  const arrays=buffer.chunks?buffer.chunks.filter(g=>{
   let x=g.x-E[0],z=g.z-E[2],depth=x*F[0]+z*F[2]+(8-E[1])*F[1],side=x*R[0]+z*R[2];
   return depth>-40&&depth<480&&Math.abs(side)<Math.max(0,depth)*aspect/focal+48;
  }).map(g=>g.data):[buffer.data];
  for(const data of arrays)for(let i=0;i<data.length;i+=27){
   let x0=data[i],y0=data[i+1],z0=data[i+2],x1=data[i+9],y1=data[i+10],z1=data[i+11],x2=data[i+18],y2=data[i+19],z2=data[i+20];
   if(!direct){
    let a=x0,b=y0,c=z0;x0=m[0]*a+m[4]*b+m[8]*c+m[12];y0=m[1]*a+m[5]*b+m[9]*c+m[13];z0=m[2]*a+m[6]*b+m[10]*c+m[14];
    a=x1;b=y1;c=z1;x1=m[0]*a+m[4]*b+m[8]*c+m[12];y1=m[1]*a+m[5]*b+m[9]*c+m[13];z1=m[2]*a+m[6]*b+m[10]*c+m[14];
    a=x2;b=y2;c=z2;x2=m[0]*a+m[4]*b+m[8]*c+m[12];y2=m[1]*a+m[5]*b+m[9]*c+m[13];z2=m[2]*a+m[6]*b+m[10]*c+m[14];
   }
   x0-=E[0];y0-=E[1];z0-=E[2];x1-=E[0];y1-=E[1];z1-=E[2];x2-=E[0];y2-=E[1];z2-=E[2];
   let d0=x0*F[0]+y0*F[1]+z0*F[2],d1=x1*F[0]+y1*F[1]+z1*F[2],d2=x2*F[0]+y2*F[1]+z2*F[2];
   if(d0<.16||d1<.16||d2<.16||d0>440)continue;
   let iz0=1/d0,iz1=1/d1,iz2=1/d2;
   let ax=sx+(x0*R[0]+y0*R[1]+z0*R[2])*fx*iz0,ay=sy-(x0*U[0]+y0*U[1]+z0*U[2])*fy*iz0;
   let bx=sx+(x1*R[0]+y1*R[1]+z1*R[2])*fx*iz1,by=sy-(x1*U[0]+y1*U[1]+z1*U[2])*fy*iz1;
   let cx=sx+(x2*R[0]+y2*R[1]+z2*R[2])*fx*iz2,cy=sy-(x2*U[0]+y2*U[1]+z2*U[2])*fy*iz2;
   let xmin=Math.max(0,Math.floor(Math.min(ax,bx,cx))),xmax=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
   let ymin=Math.max(0,Math.floor(Math.min(ay,by,cy))),ymax=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
   if(xmin>xmax||ymin>ymax)continue;
   let area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.01)continue;
   let ia=1/area;
   let dx0=-(cy-by)*ia,dy0=(cx-bx)*ia,dx1=-(ay-cy)*ia,dy1=(ax-cx)*ia;
   let w0=((cx-bx)*(ymin+.5-by)-(cy-by)*(xmin+.5-bx))*ia;
   let w1=((ax-cx)*(ymin+.5-cy)-(ay-cy)*(xmin+.5-cx))*ia;
   let nx=data[i+3],ny=data[i+4],nz=data[i+5];
   if(!direct){let a=nx,b=ny,c=nz;nx=m[0]*a+m[4]*b+m[8]*c;ny=m[1]*a+m[5]*b+m[9]*c;nz=m[2]*a+m[6]*b+m[10]*c}
   let light=.68+.32*Math.max(0,nx*lx+ny*ly+nz*lz),t=clamp(((d0+d1+d2)/3-105)/325,0,1),fog=t*t*(3-2*t)*.92;
   let r=Math.round(255*mix(mix(data[i+6]*light,.87,fog),.23,ghost*.65));
   let g=Math.round(255*mix(mix(data[i+7]*light,.87,fog),.83,ghost*.65));
   let blue=Math.round(255*mix(mix(data[i+8]*light,.75,fog),.95,ghost*.65));
   let packed=(255<<24)|(blue<<16)|(g<<8)|r;
   let dzx=dx0*(iz0-iz2)+dx1*(iz1-iz2);
   for(let y=ymin;y<=ymax;y++){
    let a=w0,b=w1,zz=a*iz0+b*iz1+(1-a-b)*iz2,idx=y*W+xmin;
    for(let x=xmin;x<=xmax;x++,idx++,a+=dx0,b+=dx1,zz+=dzx){
     if(a>=-.0001&&b>=-.0001&&a+b<=1.0001&&zz>depthBuffer[idx]){
      if(alpha===1){pixels[idx]=packed;depthBuffer[idx]=zz}
      else{
       let old=pixels[idx],rr=Math.round(mix(old&255,r,alpha)),gg=Math.round(mix(old>>>8&255,g,alpha)),bb=Math.round(mix(old>>>16&255,blue,alpha));
       pixels[idx]=(255<<24)|(bb<<16)|(gg<<8)|rr;
      }
     }
    }
    w0+=dy0;w1+=dy1;
   }
  }
 }
 collect('world');
 collect('shadow',poseMatrix(car.x,surfaceH(car.x,car.z)+.075,car.z,car.yaw),.32);
 if(camMode!==2||mode==='menu')collect('car',poseMatrix(car.x,car.y,car.z,car.yaw,car.pitch,car.roll));
 if(ghostPose)collect('car',poseMatrix(ghostPose.x,ghostPose.y,ghostPose.z,ghostPose.yaw,ghostPose.pitch,ghostPose.roll),.42,1);
 for(const p of dustParticles)collect('dust',dustMatrix(p),.38*(1-p.age/p.life));
 softCtx.putImageData(softImage,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.imageSmoothingEnabled=true;ctx.drawImage(softCanvas,0,0,canvas.width,canvas.height);
}
const STORAGE='dayshift-rally-v2';
let saved={settings:{sound:false,ghost:'mine',name:'Driver'},runs:{},
 garage:{balance:150,cars:['pickup'],paints:['ember'],selected:'pickup',paint:'ember',rewards:{}}};
try{
 let raw=JSON.parse(localStorage.getItem(STORAGE)||'null');
 if(raw?.runs)saved={settings:{...saved.settings,...raw.settings},runs:raw.runs,garage:{...saved.garage,...raw.garage}};
 else{
  // Older courses have different geometry. Carry settings forward without old ghosts.
  let old=JSON.parse(localStorage.getItem('dayshift-rally-v1')||'null');
  if(old?.settings)saved.settings={...saved.settings,...old.settings};
 }
}catch{}
if(!Array.isArray(saved.garage.cars))saved.garage.cars=['pickup'];
if(!Array.isArray(saved.garage.paints))saved.garage.paints=['ember'];
if(!saved.garage.cars.includes(saved.garage.selected))saved.garage.selected='pickup';
if(!saved.garage.paints.includes(saved.garage.paint))saved.garage.paint='ember';
if(!saved.garage.rewards||typeof saved.garage.rewards!=='object')saved.garage.rewards={};
saved.garage.balance=Math.max(0,Math.floor(Number(saved.garage.balance)||0));
function updateGarageLabel(){
 let g=saved.garage;
 $('walletBalance').textContent=g.balance.toLocaleString();
 $('equippedLabel').textContent=(vehicles.find(v=>v.id===g.selected)?.name||vehicles[0].name)+' · '+(paints.find(p=>p.id===g.paint)?.name||paints[0].name);
}
function awardGems(previous){
 const g=saved.garage,day=dayInBerlin(),r=g.rewards[day]||{daily:false,practice:[],practiceTotal:0,pb:0};
 let amount=0;
 if(practiceSeed===null&&selectedDay===day&&!r.daily){r.daily=true;amount=100}
 else if((practiceSeed!==null||selectedDay!==day)&&!r.practice.includes(courseKey)&&r.practiceTotal<60){
  amount=Math.min(10,60-r.practiceTotal);r.practice.push(courseKey);r.practiceTotal+=amount;
 }
 if(previous!==undefined&&elapsed<previous&&r.pb<80){let bonus=Math.min(20,80-r.pb);amount+=bonus;r.pb+=bonus}
 g.balance+=amount;g.rewards[day]=r;
 let days=Object.keys(g.rewards).sort();for(let d of days.slice(0,-30))delete g.rewards[d];
 updateGarageLabel();return amount;
}
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(saved))}catch{toast('Storage full. This run is available until you close the game.')}}
function dayInBerlin(date=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));
 let d=Date.UTC(+parts.year,+parts.month-1,+parts.day);
 // The next course opens at 23:00 Berlin time.
 if(+parts.hour>=23)d+=86400000;
 return new Date(d).toISOString().slice(0,10);
}
let today=dayInBerlin(),lastDayCheck=Date.now();
function daySeed(day){return Math.floor(hash(Math.floor(Date.parse(day)/86400000),77,902)*4294967295)>>>0}
let selectedDay=today,practiceSeed=null,courseKey='',mode='menu',dialogType=null,car,ghostPose=null,ghostRun=null;
let elapsed=0,frames=[],nextSample=0,accumulator=0,recordingKeys='',cameraModeNames=['Chase camera','High camera','Hood camera'];
let dustParticles=[],dustTick=0;
let remoteAvailable=false,remoteRows=[],remoteRequest=0,boardScope='local';
let replay=null;
const keys=new Set(),pressed=new Set();
function bestLocal(){return (saved.runs[courseKey]||[])[0]||null}
function chooseGhost(){
 let g=saved.settings.ghost==='mine'?bestLocal():saved.settings.ghost==='record'?remoteRows[0]:null;
 ghostRun=g?.frames?.length?g:null;
}
function loadCourse(day=today,practice=null){
 selectedDay=day;practiceSeed=practice;
 seed=practice===null?daySeed(day):practice>>>0;
 courseKey=practice===null?day:'practice-'+seed;
 const r=rng(seed);phase=r()*Math.PI*2;secondPhase=r()*Math.PI*2;theme=themes[seed%themes.length];
 $('sky').style.background=theme.sky||'';
 makeWorld();remoteRows=[];chooseGhost();resetCar();
 mode='menu';dialogType=null;replay=null;camMode=0;camInitialized=false;
 updateCamera(0,true);updateUI();drawMap();closeOverlay();
 fetchRemote();
}
function resetCar(){
 let yaw=Math.atan2(roadX(.1)-roadX(0),.1);
 car={x:roadX(0),y:roadH(0)+.02,z:0,yaw,pitch:0,roll:0,vx:0,vz:0,vy:0,grounded:true,airPitch:0,airRoll:0};
 elapsed=0;frames=[];nextSample=0;accumulator=0;ghostPose=null;pressed.clear();chooseGhost();
 dustParticles=[];dustTick=0;
}
function updateUI(){
 const menu=mode==='menu';
 document.body.classList.toggle('playing',!menu);
 $('menuCard').classList.toggle('hidden',!menu);
 $('raceHud').classList.toggle('hidden',menu||mode==='replay');
 $('dayLabel').textContent=practiceSeed!==null?'PRACTICE MAP':selectedDay===today?'DAILY COURSE · '+selectedDay: 'COURSE · '+selectedDay;
 $('challengeLabel').textContent=practiceSeed!==null?(featuredSeeds.includes(practiceSeed)?'FEATURED COURSE':'PRACTICE CHALLENGE'):selectedDay===today?'DAILY CHALLENGE':'ARCHIVE CHALLENGE';
 $('courseTitle').textContent=theme.name;
 $('courseDesc').textContent=theme.desc+' Reach the gate as fast as you can.';
 $('bestStat').textContent=bestLocal()?formatTime(bestLocal().time):'—';
 $('distanceStat').textContent=LENGTH+' m';
 $('driveBtn').innerHTML=(practiceSeed!==null?'Drive practice map':selectedDay===today?'Drive daily map':'Drive this map')+' <span>↗</span>';
 updateGarageLabel();
 drawCourseArt($('coursePreview'),seed,theme);
 $('timer').textContent=formatTime(elapsed);
}
function drawCourseArt(canvas,s,t){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=rng(s);
 const skies={
  coast:['#87bed4','#f3dcad'],forest:['#83b3cc','#dbe3be'],mesa:['#e59c75','#f9d6a1'],
  snow:['#78a5c7','#e6eff0'],neon:['#8377b8','#f0a6b5']
 };
 let sky=skies[t.kind]||skies.coast,g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#ffe8b7';c.beginPath();c.arc(w*.76,h*.25,h*.14,0,Math.PI*2);c.fill();
 for(let layer=0;layer<3;layer++){
  c.beginPath();c.moveTo(0,h);
  for(let x=0;x<=w+20;x+=20){
   let y=h*(.36+layer*.15)+Math.sin(x/(34+layer*9)+s*.01+layer)*h*.10+(r()-.5)*h*.13;
   c.lineTo(x,y);
  }
  c.lineTo(w,h);c.closePath();c.fillStyle=[t.rock2,t.high,t.grass][layer];c.fill();
 }
 // Illustrated trees along the valley.
 for(let i=0;i<35;i++){
  let x=r()*w,y=h*(.72+r()*.3),sz=4+r()*13;
  c.fillStyle=t.tree;c.beginPath();c.moveTo(x,y-sz);c.lineTo(x-sz*.36,y);c.lineTo(x+sz*.36,y);c.closePath();c.fill();
 }
 c.beginPath();c.moveTo(w*.23,h);c.bezierCurveTo(w*.35,h*.83,w*.72,h*.81,w*.58,h*.63);
 c.bezierCurveTo(w*.79,h*.83,w*.44,h*.88,w*.40,h);c.closePath();
 c.fillStyle=t.edge;c.fill();c.strokeStyle='#f3d4a4';c.lineWidth=2;c.stroke();
 c.beginPath();c.moveTo(w*.28,h);c.bezierCurveTo(w*.39,h*.84,w*.73,h*.82,w*.58,h*.63);
 c.bezierCurveTo(w*.76,h*.83,w*.43,h*.88,w*.36,h);c.closePath();c.fillStyle=t.road;c.fill();
}
function formatTime(t){
 if(!Number.isFinite(t))return '—';
 let ms=Math.max(0,Math.floor(t*1000)),min=Math.floor(ms/60000),sec=Math.floor(ms/1000)%60;
 return min+':'+String(sec).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
}
function toast(msg){
 let el=$('toast');el.textContent=msg;el.classList.add('show');
 clearTimeout(toast.handle);toast.handle=setTimeout(()=>el.classList.remove('show'),2300);
}
function startReady(){
 closeOverlay();resetCar();mode='ready';camInitialized=false;updateCamera(0,true);updateUI();toast('Hold W or ↑ to drive');
}
function restart(){
 if(mode==='menu'){startReady();return}
 closeOverlay();resetCar();mode='ready';camInitialized=false;updateCamera(0,true);updateUI();
}
function snapshot(){
 return [Math.round(elapsed*1000)/1000,...[car.x,car.y,car.z,car.yaw,car.pitch,car.roll].map(n=>Math.round(n*1000)/1000),recordingKeys];
}
function samplePose(run,t){
 if(!run?.frames?.length)return null;
 let a=run.frames;
 if(t<=a[0][0])return unpack(a[0]);
 if(t>=a[a.length-1][0])return unpack(a[a.length-1]);
 let lo=0,hi=a.length-1;
 while(hi-lo>1){let m=(lo+hi)>>1;if(a[m][0]>t)hi=m;else lo=m}
 let p=a[lo],q=a[hi],f=clamp((t-p[0])/(q[0]-p[0]||1),0,1);
 let angle=(x,y)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*f;
 return {x:mix(p[1],q[1],f),y:mix(p[2],q[2],f),z:mix(p[3],q[3],f),yaw:angle(p[4],q[4]),pitch:mix(p[5],q[5],f),roll:mix(p[6],q[6],f),keys:p[7]||''};
}
function ghostTimeAtZ(run,z){
 const a=run?.frames;if(!a?.length||z<=a[0][3])return 0;
 for(let i=1;i<a.length;i++){
  if(a[i][3]>=z){
   let p=a[i-1],q=a[i],f=clamp((z-p[3])/(q[3]-p[3]||1),0,1);
   return mix(p[0],q[0],f);
  }
 }
 return run.time;
}
function unpack(p){return {x:p[1],y:p[2],z:p[3],yaw:p[4],pitch:p[5],roll:p[6],keys:p[7]||''}}
function inputState(){
 const has=(...k)=>k.some(x=>keys.has(x));
 let throttle=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0);
 let steer=(has('KeyD','ArrowRight')?1:0)-(has('KeyA','ArrowLeft')?1:0);
 let drift=has('ShiftLeft','ShiftRight'),roll=(has('KeyE')?1:0)-(has('KeyQ')?1:0);
 if(padInput){if(Math.abs(padInput.steer)>.12)steer=padInput.steer;if(Math.abs(padInput.throttle)>.12)throttle=padInput.throttle;drift=drift||padInput.drift;roll+=padInput.roll}
 return {throttle,steer,drift,roll,jump:pressed.has('Space')||padJump};
}
function simulate(dt){
 let inp=inputState();pressed.clear();padJump=false;
 recordingKeys=[inp.throttle>0?'W':inp.throttle<0?'S':'',inp.steer<-.1?'A':inp.steer>.1?'D':'',inp.drift?'SHIFT':'',inp.jump?'SPACE':'',inp.roll<0?'Q':inp.roll>0?'E':''].filter(Boolean).join('+');
 if(mode==='ready'){
  if(Math.abs(inp.throttle)<.1&&Math.abs(inp.steer)<.1&&!inp.jump)return;
  mode='race';frames=[snapshot()];nextSample=1/30;updateUI();
 }
 if(mode!=='race')return;
 elapsed+=dt;
 const sy=Math.sin(car.yaw),cy=Math.cos(car.yaw);
 let forward=car.vx*sy+car.vz*cy,side=car.vx*cy-car.vz*sy;
 const onBranch=!!branchAt(car.x,car.z);
 const off=Math.abs(car.x-roadX(car.z))>roadWidth(car.z)+1.5&&!onBranch;
 const grip=off?2.5:inp.drift?1.5:8;
 if(car.grounded){
  let accel=inp.throttle*(off?10:15);
  if(inp.throttle*forward<-.8)accel*=1.8;
  forward+=accel*dt;
  forward*=Math.exp(-(off?.48:.16)*dt);
  forward=clamp(forward,-10,off?24:36);
  side*=Math.exp(-grip*dt);
  let turn=inp.steer*clamp(Math.abs(forward)/4,0,1)*(.85+Math.min(Math.abs(forward),28)*.022)*(inp.drift?1.23:1)*Math.sign(forward);
  car.yaw+=turn*dt;
  if(inp.jump){car.vy=8.2;car.grounded=false;car.airPitch=.4;car.airRoll=0}
 }else{
  car.yaw+=inp.steer*dt*.72;
  car.airPitch=mix(car.airPitch,inp.throttle*.95,.08);
  car.airRoll=inp.roll*2.8;
 }
 car.vx=sy*forward+cy*side;car.vz=cy*forward-sy*side;
 let oldY=car.y,oldGround=surfaceH(car.x,car.z);
 car.x+=car.vx*dt;car.z+=car.vz*dt;
 // Collide with large rocks.
 for(const o of worldObjects){
  let dx=car.x-o.x,dz=car.z-o.z,d=Math.hypot(dx,dz),r=o.r+.8;
  if(d<r&&d>.01){
   dx/=d;dz/=d;car.x=o.x+dx*r;car.z=o.z+dz*r;
   let v=car.vx*dx+car.vz*dz;if(v<0){car.vx-=1.45*v*dx;car.vz-=1.45*v*dz}
  }
 }
 let ground=surfaceH(car.x,car.z);
 if(car.grounded){
  let predicted=oldY+car.vy*dt-12*dt*dt;
  if(predicted>ground+.035&&car.vy>1){car.grounded=false;car.y=predicted;car.vy-=24*dt;car.airPitch=.1;car.airRoll=0}
  else{car.y=ground+.02;car.vy=clamp((ground-oldGround)/dt,-12,12)}
 }else{
  car.vy-=24*dt;car.y+=car.vy*dt;
  car.pitch+=car.airPitch*dt;car.roll+=car.airRoll*dt;
  if(car.y<=ground+.025&&car.vy<=0){
   car.y=ground+.02;car.vy=0;car.grounded=true;
   if(Math.abs(car.roll)>1.5){car.roll=0;car.pitch=0;toast('Car recovered')}
  }
 }
 if(car.grounded){
  let ahead=surfaceH(car.x+Math.sin(car.yaw)*.8,car.z+Math.cos(car.yaw)*.8);
  let behind=surfaceH(car.x-Math.sin(car.yaw)*.8,car.z-Math.cos(car.yaw)*.8);
  car.pitch=mix(car.pitch,clamp(Math.atan2(ahead-behind,1.6),-.65,.65),1-Math.exp(-dt*10));
  car.roll=mix(car.roll,-inp.steer*Math.min(Math.abs(forward)/36,1)*.12,1-Math.exp(-dt*8));
 }
 // Decorative particles use no simulation state or recorded inputs.
 for(const p of dustParticles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy+=dt*.55}
 dustParticles=dustParticles.filter(p=>p.age<p.life);
 dustTick+=dt;
 if(car.grounded&&Math.abs(forward)>6&&(off||inp.drift)&&dustTick>.035){
  dustTick=0;
  for(let s of [-1,1])dustParticles.push({
   x:car.x-sy*1.2+cy*s*.7,y:car.y+.15,z:car.z-cy*1.2-sy*s*.7,
   vx:-sy*1.4+(Math.random()-.5)*1.4,vy:.3+Math.random()*.7,vz:-cy*1.4+(Math.random()-.5)*1.4,
   age:0,life:.55+Math.random()*.2,size:.14+Math.random()*.1
  });
 }
 if((wetness(car.x,car.z)>.36&&Math.abs(car.x-roadX(car.z))>roadWidth(car.z)+1.6&&!branchAt(car.x,car.z)&&car.y< -3.7)||Math.abs(car.x)>225||car.z< -55||car.z>LENGTH+42){
  restart();toast('Course reset');return;
 }
 if(car.z>=LENGTH-1&&Math.abs(car.x-roadX(LENGTH))<9&&Math.abs(car.y-roadH(LENGTH))<4){finishRun();return}
 if(elapsed>=nextSample){frames.push(snapshot());nextSample+=1/30}
 if(elapsed>1800){restart();toast('Run expired');return}
}
function finishRun(){
 mode='finish';frames.push(snapshot());
 let run={name:saved.settings.name,time:Math.round(elapsed*1000)/1000,frames};lastFinished=run;
 let list=saved.runs[courseKey]||[];let previous=list[0]?.time;
 let earned=awardGems(previous);
 list.push(run);list.sort((a,b)=>a.time-b.time);saved.runs[courseKey]=list.slice(0,3);
 // Limit the number of retained course recordings.
 let all=Object.keys(saved.runs);if(all.length>25){for(let k of all.slice(0,all.length-25))if(k!==courseKey)delete saved.runs[k]}
 persist();chooseGhost();updateUI();
 showFinish(previous===undefined||run.time<previous,run,earned);
 if(remoteAvailable&&practiceSeed===null)postRun(run,selectedDay);
}
function drawMap(){
 const cv=$('minimap'),c=cv.getContext('2d'),W=cv.width,H=cv.height;
 c.clearRect(0,0,W,H);
 let xs=[];for(let z=0;z<=LENGTH;z+=4)xs.push(roadX(z));
 let min=Math.min(...xs)-12,max=Math.max(...xs)+12,scale=Math.min((W-24)/(max-min),(H-18)/LENGTH);
 let mid=(min+max)/2;
 const pt=(x,z)=>[W/2+(x-mid)*scale,H-9-z*scale];
 c.fillStyle='#ffffff0d';c.fillRect(0,0,W,H);
 c.strokeStyle='#ffffff12';c.lineWidth=1;
 for(let x=0;x<W;x+=26){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}
 for(let y=0;y<H;y+=26){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
 for(let b of branches()){
  c.beginPath();
  for(let z=b.start;z<=b.end;z+=2){
   let [x,y]=pt(branchX(b,z),z);z===b.start?c.moveTo(x,y):c.lineTo(x,y);
  }
  c.strokeStyle='#c6a77a';c.lineWidth=2;c.stroke();
 }
 c.beginPath();for(let z=0;z<=LENGTH;z+=3){let [x,y]=pt(roadX(z),z);z===0?c.moveTo(x,y):c.lineTo(x,y)}
 c.strokeStyle='#9da995';c.lineWidth=5;c.lineCap='round';c.stroke();
 c.strokeStyle='#f5d197';c.lineWidth=2;c.stroke();
 let end=pt(roadX(LENGTH),LENGTH);c.fillStyle='#a8e0ab';c.fillRect(end[0]-4,end[1]-4,8,8);
 if(ghostPose){let [x,y]=pt(ghostPose.x,ghostPose.z);c.fillStyle='#69d6e9';c.beginPath();c.arc(x,y,4,0,7);c.fill()}
 let [x,y]=pt(car.x,car.z);x=clamp(x,5,W-5);y=clamp(y,5,H-5);
 c.fillStyle='#ff7650';c.strokeStyle='#fff0d0';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,7);c.fill();c.stroke();
}
function updateGoalMarker(){
 let target=[roadX(LENGTH),roadH(LENGTH)+7,LENGTH],v=sub(target,camera.eye);
 let depth=dot(v,camera.forward),side=dot(v,camera.right),up=dot(v,camera.up);
 let x=50+50*side*focal/(Math.max(depth,1)*aspect),y=50-50*up*focal/Math.max(depth,1);
 if(depth<0)x=side>=0?94:6;
 const marker=$('goalMarker');
 marker.style.left=clamp(x,6,94)+'%';marker.style.top=clamp(y,19,72)+'%';
 $('goalDistance').textContent=Math.round(Math.hypot(car.x-roadX(LENGTH),car.z-LENGTH))+' m';
}
async function fetchRemote(){
 let request=++remoteRequest;
 if(location.protocol==='file:'){remoteAvailable=false;return}
 try{
  let h=await fetch('/api/health',{signal:AbortSignal.timeout(1800)});if(!h.ok||(await h.json()).version!==2)throw Error();
  remoteAvailable=true;
  if(practiceSeed!==null)return;
  let res=await fetch('/api/records?map='+encodeURIComponent(selectedDay));if(!res.ok)throw Error();
  let data=await res.json();if(request!==remoteRequest)return;
  remoteRows=Array.isArray(data.records)?data.records:[];chooseGhost();
 }catch{if(request===remoteRequest)remoteAvailable=false}
}
async function postRun(run,day){
 try{
  const r=await fetch('/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...run,map:day})});
  if(!r.ok)throw Error();
  if(selectedDay===day&&practiceSeed===null)fetchRemote();
 }catch{toast('Saved locally. Shared records are unavailable.')}
}
const icons={
 sound:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9z"/><path d="M16 9l5 6m0-6-5 6"/></svg>',
 loud:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>',
 settings:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="#fff4e2"/><circle cx="15" cy="17" r="3" fill="#fff4e2"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3.5"/></svg>'
};
$('soundBtn').innerHTML=icons.sound;$('settingsBtn').innerHTML=icons.settings;$('pauseBtn').innerHTML=icons.pause;
let audio=null,osc=null,subOsc=null,gain=null,filter=null;
function setSound(on){
 saved.settings.sound=on;$('soundBtn').innerHTML=on?icons.loud:icons.sound;
 $('soundBtn').setAttribute('aria-label',on?'Mute sound':'Enable sound');
 if(on){
  try{
   if(!audio){
    audio=new (window.AudioContext||window.webkitAudioContext)();
    osc=audio.createOscillator();osc.type='sawtooth';subOsc=audio.createOscillator();subOsc.type='triangle';
    filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=320;
    gain=audio.createGain();gain.gain.value=0;osc.connect(filter);subOsc.connect(filter);filter.connect(gain);gain.connect(audio.destination);osc.start();subOsc.start();
   }
   audio.resume().catch(()=>{});
  }catch{}
 }
 persist();
}
function updateAudio(speed){
 if(!audio||!gain)return;
 const t=audio.currentTime,vol=saved.settings.sound&&!dialogType&&mode==='race'?.035:0;
 gain.gain.setTargetAtTime(vol,t,.06);
 osc.frequency.setTargetAtTime(35+speed*2.9,t,.07);
 subOsc.frequency.setTargetAtTime(17+speed*1.45,t,.07);
 filter.frequency.setTargetAtTime(150+speed*9,t,.09);
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let returnDialog=null;
function openDialog(type,html){
 dialogType=type;keys.clear();pressed.clear();
 $('dialogPanel').classList.toggle('wide',type==='garage'||type==='maps');
 $('dialogContent').innerHTML=html;$('overlay').classList.remove('hidden');
 let heading=$('dialogContent').querySelector('h2');if(heading)heading.id='dialogTitle';
 $('closeDialog').focus();
}
function closeOverlay(){
 dialogType=null;returnDialog=null;$('overlay').classList.add('hidden');keys.clear();pressed.clear();accumulator=0;
}
function dismissDialog(){
 if(mode==='finish'){goMenu();return}
 if(returnDialog==='pause'){returnDialog=null;showPause();return}
 closeOverlay();
}
function goMenu(){
 removeReplayControls();closeOverlay();resetCar();mode='menu';replay=null;camMode=0;camInitialized=false;updateCamera(0,true);updateUI();
}
function showPause(){
 returnDialog=null;
 openDialog('pause','<div class="eyebrow">RACE MENU</div><h2>Paused</h2><p>Take a look at the course or get back on the road.</p><div class="dialog-actions">'+
 '<button class="primary" data-action="resume">Resume <span>▶</span></button>'+
 '<button class="secondary" data-action="restart">Restart run</button><button class="secondary" data-action="garage">Garage</button><button class="secondary" data-action="settings">Settings</button>'+
 '<button class="secondary" data-action="records">Records &amp; course archive</button><button class="secondary" data-action="menu">Return to start screen</button></div>');
}
function showSettings(fromPause=false){
 returnDialog=fromPause?'pause':null;
 openDialog('settings','<div class="eyebrow">GARAGE</div><h2>Settings</h2>'+
 '<label class="setting-row">Racing name <input id="racerName" type="text" maxlength="20" value="'+escapeHtml(saved.settings.name)+'"></label>'+
 '<label class="setting-row">Engine sound <input id="soundSetting" type="checkbox" '+(saved.settings.sound?'checked':'')+'></label>'+
 '<label class="setting-row">Ghost <select id="ghostSetting"><option value="mine">My best</option><option value="record">Shared record</option><option value="off">Off</option></select></label>'+
 '<label class="setting-row">Camera <select id="camSetting"><option value="0">Chase</option><option value="1">High</option><option value="2">Hood</option></select></label>'+
 '<p class="muted">Shared records require the included server. All cameras use the same driving physics.</p>'+
 '<button class="primary" data-action="save-settings">Save settings <span>✓</span></button>');
 $('ghostSetting').value=saved.settings.ghost;$('camSetting').value=String(camMode);
}
function saveSettings(){
 let name=$('racerName').value.trim().replace(/[\x00-\x1f\x7f]/g,'').slice(0,20)||'Driver';
 saved.settings.name=name;saved.settings.ghost=$('ghostSetting').value;camMode=Number($('camSetting').value);
 setSound($('soundSetting').checked);chooseGhost();persist();
 if(returnDialog==='pause'){returnDialog=null;showPause()}else closeOverlay();
}
function showRecords(scope=remoteAvailable&&practiceSeed===null?'shared':'local'){
 boardScope=scope;
 let rows=scope==='shared'?remoteRows:(saved.runs[courseKey]||[]);
 let list=rows.slice(0,10).map((r,i)=>'<div class="record-row"><strong>'+String(i+1).padStart(2,'0')+'</strong><span style="flex:1">'+escapeHtml(r.name||'Driver')+'</span><strong>'+formatTime(r.time)+'</strong>'+
 (r.frames?.length?'<button data-action="watch" data-index="'+i+'">Watch</button><button data-action="ghost" data-index="'+i+'">Ghost</button>':'')+'</div>').join('');
 openDialog('records','<div class="eyebrow">COURSE RESULTS</div><h2>Records</h2><p class="muted">'+escapeHtml(courseKey)+' · '+escapeHtml(theme.name)+'</p>'+
 '<div class="secondary-row">'+(remoteAvailable&&practiceSeed===null?'<button class="secondary" data-action="shared">Shared</button>':'')+'<button class="secondary" data-action="local">Local</button></div>'+
 (list||'<p>No runs yet. Finish this course to set a record.</p>')+
 '<div class="setting-row"><label for="archiveDate">Course date</label><input id="archiveDate" type="date" min="2026-11-01" max="'+today+'" value="'+selectedDay+'"></div>'+
 '<div class="dialog-actions"><button class="secondary" data-action="load-day">Play selected day</button></div>');
}
// Render the same vehicle mesh used on the road into a garage card.
function drawVehiclePreview(canvas,id,paint){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 let bg=ctx.createLinearGradient(0,0,0,h);
 bg.addColorStop(0,'#d6e5df');bg.addColorStop(.62,'#a8c1b7');bg.addColorStop(.63,'#879b8e');bg.addColorStop(1,'#697f75');
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#e8ead65a';ctx.lineWidth=1;
 for(let i=-6;i<=6;i++){ctx.beginPath();ctx.moveTo(w/2+i*20,h*.63);ctx.lineTo(w/2+i*55,h);ctx.stroke()}
 for(let y of [.68,.75,.86,.98]){ctx.beginPath();ctx.moveTo(0,h*y);ctx.lineTo(w,h*y);ctx.stroke()}
 ctx.fillStyle='#35473e55';ctx.beginPath();ctx.ellipse(w*.5,h*.79,w*.30,h*.075,0,0,Math.PI*2);ctx.fill();
 const data=buildVehicle(id,paint).data,eye=[4,2.7,-6],f=norm(sub([0,.85,0],eye)),r=norm(cross([0,1,0],f)),u=norm(cross(f,r));
 function project(p){let d=sub(p,[0,.85,0]);return [w*.5+dot(d,r)*w*.17,h*.54-dot(d,u)*w*.17,dot(p,f)]}
 const img=ctx.getImageData(0,0,w,h),pixels=img.data,depth=new Float32Array(w*h);depth.fill(Infinity);
 for(let i=0;i<data.length;i+=27){
  let a=project(data.slice(i,i+3)),b=project(data.slice(i+9,i+12)),c=project(data.slice(i+18,i+21));
  let light=.68+.32*Math.max(0,dot(data.slice(i+3,i+6),[-.47,.82,-.36]));
  let col=data.slice(i+6,i+9).map(v=>Math.round(v*light*255));
  let area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.001)continue;
  let x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
  let y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   let u=((b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x))/area;
   let v=((c[0]-x)*(a[1]-y)-(c[1]-y)*(a[0]-x))/area,tt=1-u-v;
   if(u<0||v<0||tt<0)continue;
   let z=u*a[2]+v*b[2]+tt*c[2],k=y*w+x;if(z>=depth[k])continue;
   depth[k]=z;let j=k*4;pixels[j]=col[0];pixels[j+1]=col[1];pixels[j+2]=col[2];pixels[j+3]=255;
  }
 }
 ctx.putImageData(img,0,0);
}
let garageTab='cars';
function showGarage(tab='cars',fromPause=false){
 garageTab=tab;returnDialog=fromPause?'pause':null;
 let g=saved.garage,activePaint=paints.find(p=>p.id===g.paint)||paints[0];
 let cards=tab==='cars'?vehicles.map((v,i)=>{
  let owned=g.cars.includes(v.id),equipped=g.selected===v.id;
  return '<article class="collection-card '+(equipped?'equipped':'')+'"><canvas width="360" height="190" data-vehicle-preview="'+i+'"></canvas>'+
   '<div class="collection-info"><strong>'+v.name+'</strong><small>'+v.desc+'</small>'+
   '<button class="'+(equipped?'secondary':'card-action')+'" data-action="car-select" data-index="'+i+'" '+(equipped?'disabled':'')+'>'+
   (equipped?'Equipped':owned?'Equip':'Unlock ◆ '+v.price)+'</button></div></article>';
 }).join(''):paints.map((p,i)=>{
  let owned=g.paints.includes(p.id),equipped=g.paint===p.id;
  return '<article class="collection-card '+(equipped?'equipped':'')+'"><canvas width="360" height="190" data-paint-preview="'+i+'"></canvas>'+
   '<div class="collection-info"><strong><i class="paint-swatch" style="background:'+p.color+'"></i>'+p.name+'</strong><small>Vehicle paint</small>'+
   '<button class="'+(equipped?'secondary':'card-action')+'" data-action="paint-select" data-index="'+i+'" '+(equipped?'disabled':'')+'>'+
   (equipped?'Equipped':owned?'Equip':'Unlock ◆ '+p.price)+'</button></div></article>';
 }).join('');
 openDialog('garage','<div class="collection-heading"><div><div class="eyebrow">VEHICLE COLLECTION</div><h2>Garage</h2></div>'+
  '<div class="balance-badge"><span class="gem-icon">◆</span> '+g.balance.toLocaleString()+' Gems</div></div>'+
  '<p class="muted">Earn Gems by finishing courses. Every vehicle shares the same driving physics.</p>'+
  '<div class="collection-tabs"><button data-action="garage-cars" class="'+(tab==='cars'?'active':'')+'">Cars · '+g.cars.length+'/'+vehicles.length+'</button>'+
  '<button data-action="garage-paints" class="'+(tab==='paints'?'active':'')+'">Paints · '+g.paints.length+'/'+paints.length+'</button></div>'+
  '<div class="collection-grid">'+cards+'</div>');
 for(const cv of document.querySelectorAll('[data-vehicle-preview]'))drawVehiclePreview(cv,vehicles[+cv.dataset.vehiclePreview].id,activePaint);
 for(const cv of document.querySelectorAll('[data-paint-preview]'))drawVehiclePreview(cv,g.selected,paints[+cv.dataset.paintPreview]);
}
function selectGarageItem(kind,index){
 let g=saved.garage,items=kind==='cars'?vehicles:paints,item=items[index];if(!item)return;
 let owned=g[kind],wasOwned=owned.includes(item.id);
 if(!wasOwned&&g.balance<item.price){toast('Earn '+(item.price-g.balance)+' more Gems to unlock this.');return}
 if(!wasOwned){g.balance-=item.price;owned.push(item.id)}
 if(kind==='cars')g.selected=item.id;else g.paint=item.id;
 makeCar();lastSoftView='';persist();updateGarageLabel();
 showGarage(kind,returnDialog==='pause');toast(wasOwned?'Equipped':'Unlocked and equipped');
}
const featuredSeeds=themes.map((_,i)=>70000+i);
function drawMapPreview(canvas,s){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,t=themes[s%themes.length],r=rng(s);
 let a=r()*Math.PI*2,b=r()*Math.PI*2;
 const path=z=>routeX(z,a,b,t.kind);
 const pt=(x,z)=>[8+z/540*(w-16),h/2-x/240*(h-16)];
 ctx.fillStyle=t.grass;ctx.fillRect(0,0,w,h);
 // Topographic colors and contour lines.
 for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7){
  let n=noise(x/34,y/25,s);
  ctx.fillStyle=n>.66?t.dry:n<.3?t.high:t.grass;
  ctx.globalAlpha=.55;ctx.fillRect(x,y,7,7);
 }
 ctx.globalAlpha=1;ctx.strokeStyle='#ffffff36';ctx.lineWidth=1;
 for(let i=0;i<11;i++){
  ctx.beginPath();
  for(let x=0;x<=w;x+=4){let y=i*h/10+Math.sin(x/31+i*.8)*7+Math.sin(x/13+i)*2;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}
  ctx.stroke();
 }
 for(let which=0;which<2;which++){
  ctx.beginPath();
  for(let x=-120;x<=120;x+=4){
   let z=(which?365:181)+(which?12:17)*Math.sin(x/(which?49:43)+(which?1:0)),p=pt(x,z);
   x===-120?ctx.moveTo(...p):ctx.lineTo(...p);
  }
  ctx.strokeStyle=t.water;ctx.lineWidth=8;ctx.stroke();
 }
 for(let b of branches(s)){
  ctx.beginPath();
  for(let z=b.start;z<=b.end;z+=2){
   let x=path(z)+Math.sin((z-b.start)/(b.end-b.start)*Math.PI)*b.offset,p=pt(x,z);
   z===b.start?ctx.moveTo(...p):ctx.lineTo(...p);
  }
  ctx.strokeStyle=t.edge;ctx.lineWidth=3;ctx.stroke();
 }
 ctx.beginPath();for(let z=0;z<=540;z+=3){let p=pt(path(z),z);z?ctx.lineTo(...p):ctx.moveTo(...p)}
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#514f43';ctx.lineWidth=6;ctx.stroke();
 ctx.strokeStyle='#f5d294';ctx.lineWidth=3;ctx.stroke();
 for(let [z,col] of [[0,'#f5eee0'],[540,'#ee593a']]){
  let p=pt(path(z),z);ctx.beginPath();ctx.arc(...p,4,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
 }
}
function showMaps(){
 let entries=[{name:'Today’s daily course',seed:daySeed(today),desc:today,action:'map-daily'},
  ...featuredSeeds.map((s,i)=>({name:themes[i].name,seed:s,desc:'Featured practice',action:'map-play'}))];
 let cards=entries.map((v,i)=>'<article class="collection-card"><canvas width="360" height="170" data-map-preview="'+i+'"></canvas>'+
  '<div class="collection-info"><strong>'+v.name+'</strong><small>'+v.desc+'</small>'+
  '<button class="card-action" data-action="'+v.action+'" data-index="'+i+'">Select course</button></div></article>').join('');
 openDialog('maps','<div class="eyebrow">COURSE ATLAS</div><h2>Choose a map</h2>'+
  '<p class="muted">Drive today’s course or explore a featured landscape.</p>'+
  '<div class="collection-grid">'+cards+'</div>'+
  '<div class="dialog-actions"><button class="secondary" data-action="map-random">⚄ Generate random map</button>'+
  '<button class="secondary" data-action="records">Records &amp; date archive</button></div>');
 for(const cv of document.querySelectorAll('[data-map-preview]'))drawMapPreview(cv,entries[+cv.dataset.mapPreview].seed);
}
function showFinish(pb,run,earned=0){
 openDialog('finish','<div class="eyebrow">'+(pb?'PERSONAL BEST':'FINISH LINE')+'</div><h2>Course complete</h2>'+
 '<div style="font-size:43px;font-weight:900;letter-spacing:-2px;font-variant-numeric:tabular-nums">'+formatTime(run.time)+'</div>'+
 '<p>'+escapeHtml(theme.name)+' · '+escapeHtml(run.name)+'</p><div class="balance-badge reward-badge"><span class="gem-icon">◆</span> +'+earned+' Gems</div>'+
 '<div class="dialog-actions"><button class="primary" data-action="restart">Drive again <span>↗</span></button>'+
 '<button class="secondary" data-action="watch-finish">Watch replay</button><button class="secondary" data-action="records">View records</button><button class="secondary" data-action="menu">Start screen</button></div>');
}
let lastFinished=null;
function beginReplay(run){
 if(!run?.frames?.length)return;
 closeOverlay();mode='replay';ghostPose=null;replay={run,t:0,playing:true,speed:1};
 camInitialized=false;applyReplay();updateUI();
 let el=document.createElement('div');el.id='replayControls';el.className='replay-controls';
 el.innerHTML='<button data-replay="toggle">Ⅱ</button><input aria-label="Replay position" type="range" min="0" step="0.01" max="'+run.time+'" value="0"><select aria-label="Replay speed"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select><button data-replay="exit">Exit</button>';
 $('game').append(el);
 el.addEventListener('click',e=>{
  let a=e.target.dataset.replay;if(a==='toggle'){replay.playing=!replay.playing;if(replay.playing&&replay.t>=run.time)replay.t=0;e.target.textContent=replay.playing?'Ⅱ':'▶'}
  if(a==='exit')goMenu();
 });
 el.querySelector('input').oninput=e=>{replay.t=+e.target.value;applyReplay()};
 el.querySelector('select').onchange=e=>{replay.speed=+e.target.value};
}
function applyReplay(){
 if(!replay)return;
 const p=samplePose(replay.run,replay.t);if(p){Object.assign(car,p);elapsed=replay.t;updateCamera(0,true)}
}
function removeReplayControls(){$('replayControls')?.remove()}
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-action]')?.dataset.action;if(!a)return;
 if(a==='resume'){closeOverlay();if(mode==='finish')goMenu()}
 else if(a==='restart'){removeReplayControls();restart()}
 else if(a==='menu'){removeReplayControls();goMenu()}
 else if(a==='settings')showSettings(dialogType==='pause');
 else if(a==='garage')showGarage('cars',dialogType==='pause');
 else if(a==='garage-cars'||a==='garage-paints')showGarage(a==='garage-cars'?'cars':'paints',returnDialog==='pause');
 else if(a==='car-select'||a==='paint-select')selectGarageItem(a==='car-select'?'cars':'paints',+e.target.closest('[data-index]').dataset.index);
 else if(a==='map-daily')loadCourse(today);
 else if(a==='map-play'){let i=+e.target.closest('[data-index]').dataset.index;loadCourse(today,featuredSeeds[i-1])}
 else if(a==='map-random'){let arr=new Uint32Array(1);crypto.getRandomValues(arr);loadCourse(today,arr[0])}
 else if(a==='save-settings')saveSettings();
 else if(a==='records'){returnDialog=null;showRecords()}
 else if(a==='local'||a==='shared')showRecords(a);
 else if(a==='load-day'){
  let d=$('archiveDate').value;if(!d||d>today||!Number.isFinite(Date.parse(d)))return;
  removeReplayControls();loadCourse(d);
 }else if(a==='watch'||a==='ghost'){
  let rows=boardScope==='shared'?remoteRows:(saved.runs[courseKey]||[]),run=rows[+e.target.dataset.index];if(!run)return;
  if(a==='watch')beginReplay(run);
  else{closeOverlay();ghostRun=run;resetCar();ghostRun=run;mode='ready';camInitialized=false;updateCamera(0,true);updateUI();toast('Racing selected ghost')}
 }else if(a==='watch-finish')beginReplay(lastFinished||bestLocal());
});
$('closeDialog').onclick=dismissDialog;
$('driveBtn').onclick=startReady;
$('mapBtn').onclick=showMaps;
$('garageBtn').onclick=()=>showGarage();
$('walletBtn').onclick=()=>showGarage('cars',dialogType==='pause');
$('boardBtn').onclick=()=>showRecords();
$('settingsBtn').onclick=()=>showSettings(dialogType==='pause');
$('pauseBtn').onclick=()=>{if(dialogType)dismissDialog();else showPause()};
$('soundBtn').onclick=()=>setSound(!saved.settings.sound);
// Keep the finish replay available even when the run was not a personal best.
let padInput=null,padJump=false,oldPad=[];
const drivingCodes=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyQ','KeyE']);
function cameraCycle(){
 camMode=(camMode+1)%3;camInitialized=false;updateCamera(0,true);toast(cameraModeNames[camMode]);
}
window.addEventListener('keydown',e=>{
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement){
  if(e.code==='Escape'){e.preventDefault();dismissDialog()}return;
 }
 if(e.code==='Escape'){
  e.preventDefault();if(e.repeat)return;
  if(dialogType)dismissDialog();else showPause();return;
 }
 if(dialogType)return;
 if(e.code==='KeyG'){e.preventDefault();if(!e.repeat){removeReplayControls();restart()}return}
 if(e.code==='KeyC'){e.preventDefault();if(!e.repeat)cameraCycle();return}
 if(e.code==='Enter'&&mode==='menu'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();startReady();return}
 if(drivingCodes.has(e.code)){
  if(mode==='menu'&&e.target instanceof HTMLButtonElement&&e.code==='Space')return;
  e.preventDefault();
  if(!e.repeat){pressed.add(e.code);keys.add(e.code)}
  if(mode==='menu')startReady();
  keys.add(e.code);
 }
});
window.addEventListener('keyup',e=>{keys.delete(e.code)});
window.addEventListener('blur',()=>{keys.clear();pressed.clear();if(mode==='race'&&!dialogType)showPause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='race'&&!dialogType)showPause()});
for(const b of document.querySelectorAll('[data-key]')){
 const code=b.dataset.key;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(mode==='menu')startReady();keys.add(code);pressed.add(code)});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(code));
}
function pollPad(){
 let pad=navigator.getGamepads?.()[0];padInput=null;
 if(!pad){oldPad=[];return}
 let b=pad.buttons.map(v=>v.pressed||v.value>.5),edge=i=>b[i]&&!oldPad[i];
 if(edge(9)){if(dialogType)dismissDialog();else showPause()}
 if(!dialogType){
  if(edge(8)){removeReplayControls();restart()}
  if(edge(3))cameraCycle();
  if(edge(0))padJump=true;
  if(mode==='menu'&&(pad.buttons[7]?.value>.15||Math.abs(pad.axes[0]||0)>.2||edge(0)))startReady();
  padInput={steer:pad.axes[0]||0,throttle:(pad.buttons[7]?.value||0)-(pad.buttons[6]?.value||0),drift:!!(b[1]||b[2]),roll:(b[5]?1:0)-(b[4]?1:0)};
 }
 oldPad=b;
}
let lastTime=0,mapTick=0;
function loop(now){
 let dt=lastTime?Math.min((now-lastTime)/1000,.25):0;lastTime=now;
 if(Date.now()-lastDayCheck>60000){
  lastDayCheck=Date.now();let nextDay=dayInBerlin();
  if(nextDay!==today){
   let previous=today;today=nextDay;
   if(mode==='menu'&&!dialogType&&practiceSeed===null&&selectedDay===previous)loadCourse(today);
   else{updateUI();toast('A new daily course is available on the start screen.')}
  }
 }
 resize();pollPad();
 if(!dialogType&&mode==='replay'&&replay){
  if(replay.playing){
   replay.t=Math.min(replay.run.time,replay.t+dt*replay.speed);
   if(replay.t>=replay.run.time){replay.playing=false;let b=$('replayControls')?.querySelector('button');if(b)b.textContent='▶'}
  }
  applyReplay();let range=$('replayControls')?.querySelector('input');if(range)range.value=replay.t;
 }else if(!dialogType&&(mode==='ready'||mode==='race')){
  accumulator+=dt;let steps=0;
  while(accumulator>=1/90&&steps++<23){
   accumulator-=1/90;simulate(1/90);
   if(dialogType||mode==='menu'||mode==='finish'){accumulator=0;break}
  }
  if(mode==='race'&&ghostRun)ghostPose=samplePose(ghostRun,elapsed);
  else ghostPose=null;
  updateCamera(dt);
 }else if(mode==='menu'){ghostPose=null;updateCamera(dt)}
 if(gl)drawSceneGL();else if(ctx)drawScene2D();
 updateGoalMarker();
 let speed=Math.hypot(car.vx||0,car.vz||0)*3.6;
 $('speedFx').style.opacity=mode==='race'&&!dialogType?clamp((speed-85)/48,0,.45):0;
 $('speed').textContent=Math.round(speed);$('gear').textContent=speed<1?'N':(car.vx*Math.sin(car.yaw)+car.vz*Math.cos(car.yaw)<0?'R':String(clamp(Math.ceil(speed/25),1,5)));
 $('gaugeFill').style.strokeDasharray=clamp(speed/130*100,0,100)+' 100';
 $('timer').textContent=formatTime(elapsed);
 if(mode==='race'&&ghostRun){
  let delta=elapsed-ghostTimeAtZ(ghostRun,car.z);
  $('delta').textContent=(delta>=0?'+':'−')+Math.abs(delta).toFixed(2)+'s vs ghost';
 }else $('delta').textContent='';
 if(++mapTick%5===0)drawMap();
 updateAudio(speed);
 requestAnimationFrame(loop);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('Graphics paused. Reload the page to restore them.')});
// Audio starts after a user gesture.
let initialSound=!!saved.settings.sound;
$('soundBtn').innerHTML=initialSound?icons.loud:icons.sound;
if(initialSound){$('soundBtn').innerHTML=icons.loud;document.addEventListener('pointerdown',()=>setSound(true),{once:true})}
makeCar();loadCourse();
requestAnimationFrame(loop);
})();
