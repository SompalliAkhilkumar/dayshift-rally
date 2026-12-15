'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=__dirname;
const DATA=process.env.DAYSHIFT_DATA||path.join(ROOT,'data','records-v2.json');
const FILES=new Map([
 ['/', ['index.html','text/html; charset=utf-8']],
 ['/index.html',['index.html','text/html; charset=utf-8']],
 ['/style.css',['style.css','text/css; charset=utf-8']],
 ['/game.js',['game.js','text/javascript; charset=utf-8']]
]);
function courseDay(date=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(date).map(v=>[v.type,v.value]));
 return new Date(Date.UTC(+p.year,+p.month-1,+p.day)+(+p.hour>=23?86400000:0)).toISOString().slice(0,10);
}
function validDay(s){
 return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s&&s>='2026-11-01'&&s<=courseDay();
}
function validateRun(r){
 if(!r||!validDay(r.map)||typeof r.name!=='string'||!Number.isFinite(r.time)||r.time<8||r.time>1800||!Array.isArray(r.frames))return false;
 if(r.frames.length<10||r.frames.length>54005)return false;
 let prev=-1;
 for(const f of r.frames){
  if(!Array.isArray(f)||f.length!==8||!f.slice(0,7).every(Number.isFinite)||typeof f[7]!=='string'||f[7].length>40)return false;
  if(f[0]<prev||f[0]>r.time+.1||Math.abs(f[1])>240||Math.abs(f[2])>100||f[3]<-60||f[3]>590||f.slice(4,7).some(v=>Math.abs(v)>1000))return false;
  prev=f[0];
 }
 let first=r.frames[0],last=r.frames.at(-1);
 return first[0]<=.1&&Math.abs(first[3])<3&&last[3]>=538&&Math.abs(last[0]-r.time)<.1;
}
function createServer(){
 let records={};try{records=JSON.parse(fs.readFileSync(DATA,'utf8'))||{}}catch{}
 const attempts=new Map();
 function reply(res,status,obj){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(obj));
 }
 return http.createServer((req,res)=>{
  let url;try{url=new URL(req.url,'http://localhost')}catch{return reply(res,400,{error:'Bad URL'})}
  if(req.method==='GET'&&url.pathname==='/api/health')return reply(res,200,{ok:true,version:2});
  if(req.method==='GET'&&url.pathname==='/api/records'){
   let day=url.searchParams.get('map');if(!validDay(day))return reply(res,400,{error:'Invalid course date'});
   return reply(res,200,{records:records[day]||[]});
  }
  if(req.method==='POST'&&url.pathname==='/api/records'){
   // Browser submissions must come from the same origin.
   if(req.headers.origin){
    try{if(new URL(req.headers.origin).host!==req.headers.host)return reply(res,403,{error:'Origin rejected'})}
    catch{return reply(res,403,{error:'Origin rejected'})}
   }
   if(!String(req.headers['content-type']||'').startsWith('application/json'))return reply(res,415,{error:'JSON required'});
   let ip=req.socket.remoteAddress,now=Date.now(),a=attempts.get(ip)||[];
   a=a.filter(t=>now-t<60000);if(a.length>=20)return reply(res,429,{error:'Too many submissions'});
   a.push(now);attempts.set(ip,a);
   if(attempts.size>10000)for(let [k,v] of attempts)if(v.every(t=>now-t>=60000))attempts.delete(k);
   let chunks=[],size=0,tooBig=false;
   req.on('data',c=>{size+=c.length;if(size>8*1024*1024){tooBig=true;chunks=[]}else if(!tooBig)chunks.push(c)});
   req.on('end',()=>{
    if(tooBig)return reply(res,413,{error:'Submission too large'});
    let r;try{r=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reply(res,400,{error:'Invalid JSON'})}
    if(!validateRun(r))return reply(res,400,{error:'Invalid run'});
    let name=r.name.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,20)||'Driver';
    let row={name,time:r.time,frames:r.frames},list=records[r.map]||[];
    let old=list.find(v=>v.name.toLowerCase()===name.toLowerCase());
    if(!old||row.time<old.time){
     list=list.filter(v=>v.name.toLowerCase()!==name.toLowerCase());list.push(row);list.sort((a,b)=>a.time-b.time);
     records[r.map]=list.slice(0,20);
     try{fs.mkdirSync(path.dirname(DATA),{recursive:true});fs.writeFileSync(DATA+'.tmp',JSON.stringify(records));fs.renameSync(DATA+'.tmp',DATA)}
     catch{return reply(res,500,{error:'Could not save records'})}
    }
    reply(res,200,{ok:true});
   });
   return;
  }
  if(req.method==='GET'&&FILES.has(url.pathname)){
   let [file,type]=FILES.get(url.pathname);
   fs.readFile(path.join(ROOT,file),(err,bytes)=>{
    if(err)return reply(res,500,{error:'File unavailable'});
    res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'});res.end(bytes);
   });return;
  }
  reply(res,404,{error:'Not found'});
 });
}
if(require.main===module){
 const port=Number(process.env.PORT||8080),host=process.env.HOST||'127.0.0.1';
 createServer().listen(port,host,()=>console.log('Dayshift Rally is running at http://'+host+':'+port));
}
module.exports={createServer,courseDay,validDay,validateRun};
