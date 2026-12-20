// Package generated in-betweens separately. A missing/partial render fails here.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const plan=JSON.parse(execFileSync(process.execPath,['tools/timeline.mjs']));
const manifest={};
mkdirSync('motion30',{recursive:true});
for(const [key,spans] of Object.entries(plan)){
 const tiers=['camera','outcome','second'].includes(key)?['540','1080','2160']:[''];
 for(const tier of tiers){
  const id='motion-'+key+(tier?'-'+tier:'');
  let frames=0,bytes=[],offsets=[0],first=1;
  const pieces=[],slots={};
  const flush=()=>{
   if(!bytes.length)return;
   const data=Buffer.concat(bytes),hash=createHash('sha256').update(data).digest('hex');
   const file=id+'-'+first+'-'+hash.slice(0,20)+'.bin';
   write('motion30/'+file,data);
   pieces.push({first,last:frames,offsets,hash,url:'media/packs/'+file});
   first=frames+1;offsets=[0];bytes=[];
  };
  for(const [f,{ticks,src,bridge=0}] of Object.entries(spans)){
   slots[f]=[ticks,src?frames+1+bridge:0,...(bridge?[frames+1]:[])];
   if(!src)continue;
   for(let i=1;i<ticks+bridge;i++){
    const source=src==='opening'?src+'-'+tier:src;
    const data=read('.interpolation/'+source+'/'+key+'-'+f+'-'+i+'.webp');
    assert(data.toString('ascii',8,12)==='WEBP'&&data.readUInt32LE(4)+8===data.length);
    if(offsets.at(-1)+data.length>5000000)flush();
    frames++;bytes.push(data);offsets.push(offsets.at(-1)+data.length);
   }
  }
  flush();manifest[id]={frames,slots,pieces};
 }
}
write('motion30/index.json',JSON.stringify(manifest));
