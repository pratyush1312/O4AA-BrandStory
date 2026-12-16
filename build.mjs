// Reassemble only the larger packs. First verify the source, then generate the deployable output.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const hashes=JSON.parse(readFileSync('checksums.json'));
const chunks=readdirSync('parts').sort();
for(const name of new Set(chunks.filter(x=>/\.bin\.\d\d$/.test(x)).map(x=>x.slice(0,-3)))){
  const path='site/media/packs/'+name;
  const parts=chunks.filter(x=>x.startsWith(name+'.'));
  const data=Buffer.concat(parts.map(file=>readFileSync('parts/'+file)));
  assert.equal(createHash('sha256').update(data).digest('hex'),hashes['media/packs/'+name],'Missing or corrupted chunks for '+name);
  writeFileSync(path,data);
}
await import('./verify.mjs');
await import('./optimize.mjs');
