'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
let html=read('index.html')
 .replace('<link rel="stylesheet" href="style.css">','<style>\n'+read('style.css')+'\n</style>')
 .replace('<script src="game.js"></script>','<script>\n'+read('game.js').replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync(path.join(__dirname,'Dayshift_Rally_V2.html'),html);
console.log('Built Dayshift_Rally_V2.html');
