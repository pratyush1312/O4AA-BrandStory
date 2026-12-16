// Node 20+. No dependency installation or external services.
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const files=JSON.parse(readFileSync('checksums.json','utf8'));
const actual=readdirSync('site',{recursive:true,withFileTypes:true})
  .filter(entry=>entry.isFile()).map(entry=>(entry.parentPath+'/'+entry.name).replaceAll('\\','/').replace(/^site\//,''));
assert.deepEqual(actual.sort(),Object.keys(files).sort(),'Unexpected or missing files in site/');
for(const [path,digest] of Object.entries(files)){
  const data=readFileSync('site/'+path);
  assert.equal(createHash('sha256').update(data).digest('hex'),digest,'File changed or wrong response for '+path);
}
const packs=JSON.parse(readFileSync('site/media/packs/manifest.json'));
for(const [key,{url,frames,offsets}] of Object.entries(packs)){
  assert.ok(files[url],key);
  assert.equal(offsets.length,frames+1,key);
  const data=readFileSync('site/'+url);
  assert.equal(offsets[0],0,key);
  assert.equal(offsets.at(-1),data.length,key);
  for(let i=0;i<frames;i++){
    const frame=data.subarray(offsets[i],offsets[i+1]);
    assert.equal(frame.toString('ascii',0,4),'RIFF',key+' '+i);
    assert.equal(frame.toString('ascii',8,12),'WEBP',key+' '+i);
    assert.equal(frame.readUInt32LE(4)+8,frame.length,key+' '+i);
  }
}
console.log('Verified',Object.keys(files).length,'files and',Object.keys(packs).length,'frame packs.');
