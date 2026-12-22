// Build V3.4 from the checked original packs. Never resample or re-encode a frame.
import {readFileSync as read,writeFileSync as write,mkdirSync,rmSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {filmLengths,filmSource} from './site/renewal-film.mjs';
const sha=data=>createHash('sha256').update(data).digest('hex');
const original=JSON.parse(read('site/media/packs/manifest.json'));
const order=new Map();
function use(key,frame){
 if(!order.has(key))order.set(key,new Set());
 order.get(key).add(frame);
}
for(const key of ['opening-540','opening-1080','opening-2160','transport','admin','second']){
 for(let f=key==='transport'?85:1;f<=(key==='second'?129:original[key].frames);f++)use(key,f);
}
for(const [chapter,length] of Object.entries(filmLengths)){
 for(let n=1;n<=length;n++){
  const {source,frame}=filmSource(chapter,n);
  if(source!=='campus-exit')use(source,frame); // closing uses opening frames in reverse
 }
}
rmSync('dist',{recursive:true,force:true});
const files={},manifest={};
function emit(path,data){
 mkdirSync(dirname('dist/'+path),{recursive:true});
 write('dist/'+path,data);files[path]=sha(data);
}
for(const path of Object.keys(JSON.parse(read('checksums.json')))){
 if(!path.startsWith('media/packs/')&&path!=='index.html')emit(path,read('site/'+path));
}
let count=0;
for(const [key,used] of order){
 const {frames,offsets,url}=original[key],data=read('site/'+url);
 const opening=key.startsWith('opening-');
 const pieces=[];
 let first=Math.min(...used);
 for(const last of opening?[1,15,30,50,88,141,240]:[Math.max(...used)]){
  const from=offsets[first-1],bytes=data.subarray(from,offsets[last]);
  const hash=sha(bytes),path='media/packs/'+key+'-'+first+'-'+hash.slice(0,20)+'.bin';
  emit(path,bytes);
  const piece={first,last,url:path,hash,offsets:offsets.slice(first-1,last+1).map(n=>n-from)};
  pieces.push(piece);
  const copy=read('dist/'+path);
  for(let f=first;f<=last;f++){
   assert(used.has(f));
   const i=f-first;
   assert(copy.subarray(piece.offsets[i],piece.offsets[i+1]).equals(data.subarray(offsets[f-1],offsets[f])),key+' '+f);
   count++;
  }
  first=last+1;
 }
 manifest[key]={frames,pieces};
}
const tracks=JSON.parse(read('motion30/index.json'));
let generated=0;
for(const [key,pack] of Object.entries(tracks)){
 let start=1;
 for(const piece of pack.pieces){
  assert.equal(piece.first,start);
  assert.equal(piece.last-piece.first+2,piece.offsets.length);
  const data=read('motion30/'+piece.url.split('/').pop());
  assert.equal(sha(data),piece.hash);
  assert.equal(data.length,piece.offsets.at(-1));
  emit(piece.url,data);start=piece.last+1;
 }
 assert.equal(start-1,pack.frames);manifest[key]=pack;generated+=pack.frames;
}
console.log('Verified '+generated+' intermediate frames across all display tiers.');
emit('media/packs/manifest.json',JSON.stringify(manifest));
const preload=Object.keys(files).filter(p=>/\.m?js$/.test(p)&&!p.endsWith('pricing-glass.mjs')&&!p.endsWith('pricing-display.mjs')).map(p=>'<link rel="modulepreload" href="'+p+'">').join('');
const bootstrap=read('startup.js','utf8').replace('/*MANIFEST*/',JSON.stringify(manifest));
const html=read('site/index.html','utf8')
 .replace('<link href="experience.css" rel="stylesheet"/>','<script>'+bootstrap+'</script>'+preload+'<style>'+read('site/experience.css','utf8')+read('startup.css','utf8')+'</style>')
 .replace('experience.mjs?v=meeting-1','experience.mjs')
 .replace('<a href="#overview">','<a href="#overview" aria-current="page">')
 .replace('Preparing Okta for AI Agents','Preparing the campus…')
 .replace('<head>', '<head><link rel="preload" href="brand/okta-black.png" as="image" fetchpriority="high">')
 .replace('id="overview"','id="overview" class="active"')
 .replace('id="stage"','id="stage" data-scene="overview"')
 .replace('<body>','<body class="starting">');
emit('index.html',html);
console.log('V3.4 verified '+count+' original WebP frames byte for byte.');
if(process.argv[2]){
 const base=new URL(process.argv[2]);
 assert(base.pathname.endsWith('/'));
 for(const [path,digest] of Object.entries(files)){
  const response=await fetch(new URL(path==='index.html'?'./':path,base),{redirect:'error'});
  assert.equal(response.status,200,path);
  if(/\.m?js$/.test(path))assert.match(response.headers.get('content-type')||'',/javascript/,path);
  assert.equal(sha(Buffer.from(await response.arrayBuffer())),digest,path);
 }
 console.log('Deployment verified',Object.keys(files).length,'files');
}
