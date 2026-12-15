'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'dayshift-test-'));
process.env.DAYSHIFT_DATA=path.join(temporary,'records.json');
const {createServer,courseDay,validDay,validateRun}=require('../server.cjs');
test('course dates and submitted runs are validated',()=>{
 const day=courseDay();assert.ok(validDay(day));assert.equal(validDay('2026-02-30'),false);assert.equal(validDay('../x'),false);
 const frames=Array.from({length:11},(_,i)=>[i,0,0,i*54,0,0,0,'W']);
 assert.ok(validateRun({map:day,name:'Test',time:10,frames}));
 assert.equal(validateRun({map:day,name:'Test',time:1,frames}),false);
});
test('server serves game and rejects malformed results',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const base='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(base+'/api/health')).status,200);
  assert.match(await (await fetch(base+'/')).text(),/Dayshift Rally/);
  assert.equal((await fetch(base+'/api/records?map=invalid')).status,400);
  assert.equal((await fetch(base+'/api/records',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,400);
  assert.equal((await fetch(base+'/server.cjs')).status,404);
  let map=courseDay(),frames=Array.from({length:11},(_,i)=>[i,0,0,i*54,0,0,0,'W']);
  let post=await fetch(base+'/api/records',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({map,name:'Test',time:10,frames})});
  assert.equal(post.status,200);
  let results=await (await fetch(base+'/api/records?map='+map)).json();
  assert.equal(results.records[0].name,'Test');assert.equal(results.records[0].time,10);
  assert.ok(fs.existsSync(process.env.DAYSHIFT_DATA));
 }finally{await new Promise(r=>server.close(r))}
});
test.after(()=>fs.rmSync(temporary,{recursive:true,force:true}));
