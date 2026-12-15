'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
function boot(){
 const elements={};
 function el(id){
  if(!elements[id])elements[id]={style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},focus(){},querySelector(){return null},getContext(type){return type==='2d'?{clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){},bezierCurveTo(){},createLinearGradient(){return {addColorStop(){}}}}:null}};
  return elements[id];
 }
 const doc={getElementById:el,querySelectorAll:()=>[],addEventListener(){},body:{classList:{toggle(){}}}};
 const sandbox={document:doc,window:{addEventListener(){},devicePixelRatio:1},location:{protocol:'file:'},
  localStorage:{getItem:()=>null,setItem(){}},navigator:{getGamepads:()=>[]},crypto:require('node:crypto').webcrypto,
  requestAnimationFrame(){},setTimeout,clearTimeout,console,Date,Intl,Math,Float32Array,AbortSignal};
 let source=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8');
 source=source.replace('makeCar();loadCourse();','makeCar();loadCourse();globalThis.test={startReady,simulate,restart,loadCourse,roadX,roadH,branches,branchX,buildVehicle,vehicles,paints,themes,featuredSeeds,awardGems,selectGarageItem,getGarage:()=>saved.garage,getCar:()=>car,getMode:()=>mode,getTime:()=>elapsed,getKeys:()=>keys,getCourse:()=>courseKey,getFrames:()=>frames,getTheme:()=>theme};');
 vm.runInNewContext(source,sandbox);
 return sandbox.test;
}
test('starts, responds to throttle, and restarts',()=>{
 const g=boot();assert.equal(g.getMode(),'menu');g.startReady();
 g.getKeys().add('KeyW');for(let i=0;i<90;i++)g.simulate(1/90);
 assert.equal(g.getMode(),'race');assert.ok(g.getCar().z>5);assert.ok(g.getTime()>.9);
 g.restart();assert.equal(g.getMode(),'ready');assert.equal(g.getCar().z,0);assert.equal(g.getTime(),0);
});
test('a driver can follow the course and finish a recorded run',()=>{
 const g=boot();g.startReady();
 let airborne=false;
 for(let i=0;i<90*90&&g.getMode()!=='finish';i++){
  const car=g.getCar(),k=g.getKeys();
  let target=Math.atan2(g.roadX(car.z+8)-car.x,8);
  let error=Math.atan2(Math.sin(target-car.yaw),Math.cos(target-car.yaw));
  k.clear();k.add('KeyW');if(error>.025)k.add('KeyD');else if(error<-.025)k.add('KeyA');
  g.simulate(1/90);airborne ||= !g.getCar().grounded;
 }
 assert.equal(g.getMode(),'finish');assert.ok(g.getTime()>8);assert.ok(g.getFrames().length>100);assert.ok(airborne);
});
test('practice maps retain their seed and reset to the start',()=>{
 const g=boot();g.loadCourse('2026-12-15',12345);let x=g.roadX(200);
 assert.equal(g.getCourse(),'practice-12345');g.loadCourse('2026-12-15',12345);
 assert.equal(g.roadX(200),x);assert.equal(g.getCar().z,0);
});
test('garage models, rewards and purchases work',()=>{
 const g=boot(),wallet=g.getGarage();
 assert.equal(wallet.balance,150);
 assert.equal(g.awardGems(undefined),100);
 assert.equal(g.awardGems(undefined),0);
 g.selectGarageItem('cars',1);
 assert.equal(wallet.balance,0);assert.equal(wallet.selected,'coupe');assert.ok(wallet.cars.includes('coupe'));
 g.selectGarageItem('paints',1);
 assert.equal(wallet.paint,'ember');
 for(const v of g.vehicles){
  const mesh=g.buildVehicle(v.id,g.paints[0]);assert.ok(mesh.data.length>1000);
 }
 assert.equal(g.featuredSeeds.length,g.themes.length);
 for(let i=0;i<g.featuredSeeds.length;i++)assert.equal(g.featuredSeeds[i]%g.themes.length,i);
 for(let i=0;i<4;i++)assert.equal(g.awardGems(1),20);
 assert.equal(g.awardGems(1),0);
 g.selectGarageItem('paints',1);
 assert.equal(wallet.balance,0);assert.equal(wallet.paint,'lagoon');assert.ok(wallet.paints.includes('lagoon'));
});
test('featured courses have distinct themes and connected branches',()=>{
 const g=boot();
 for(let i=0;i<g.featuredSeeds.length;i++){
  g.loadCourse('2026-12-15',g.featuredSeeds[i]);
  assert.equal(g.getTheme().name,g.themes[i].name);
  for(const b of g.branches()){
   assert.ok(Math.abs(g.branchX(b,b.start)-g.roadX(b.start))<.001);
   assert.ok(Math.abs(g.branchX(b,b.end)-g.roadX(b.end))<.001);
  }
 }
});
