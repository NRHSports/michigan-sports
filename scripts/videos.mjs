// Collects recent Lions videos from public YouTube feeds into a small JSON file the app reads.
// Usage: node scripts/videos.mjs path/to/videos.json
import {readFile,writeFile} from 'node:fs/promises';
// embed: whether the channel lets its videos play on other websites (the NFL's own channel does not).
const CHANNELS=[
 {name:'NFL',id:'UCDVYQ4Zhbm3S2dlz7P1GBDg',embed:false},
 {name:'NFL Network',id:'UC_1H9v258pXiyLDaW0R5exw',embed:true},
 {name:'Detroit Lions',id:'UCv5J06V-ESk5_1uriG65f3w',embed:true}];
const KEEP_DAYS=30,file=process.argv[2];
const text=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
let old=[];try{old=JSON.parse(await readFile(file,'utf8')).videos}catch{}
const all=new Map(old.map(v=>[v.id,v]));let ok=0;
for(const c of CHANNELS){
 try{
  const r=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+c.id);if(!r.ok)throw Error('HTTP '+r.status);
  let n=0;for(const[,e]of (await r.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)){
   const id=e.match(/<yt:videoId>([\w-]{11})</)?.[1],title=text(e.match(/<title>([^<]*)</)?.[1]||''),at=e.match(/<published>([^<]*)</)?.[1];
   if(id&&at&&(c.name==='Detroit Lions'||/\bLions\b|\bDetroit\b|NFC North/i.test(title))){all.set(id,{id,title,from:c.name,at,embed:c.embed});n++}}
  ok++;console.log(`${c.name}: ${n} Lions videos`);
 }catch(e){console.log(`${c.name}: ${e.message}`)}}
if(!ok)process.exit(1);
// Game footage is blocked elsewhere too, whichever channel posts it.
const videos=[...all.values()].map(v=>({...v,embed:v.embed&&!/highlights/i.test(v.title)})).filter(v=>Date.now()-new Date(v.at)<KEEP_DAYS*864e5).sort((a,b)=>new Date(b.at)-new Date(a.at));
if(JSON.stringify(videos)!==JSON.stringify(old))await writeFile(file,JSON.stringify({videos},null,1)+'\n');
console.log(videos.length+' videos kept');
