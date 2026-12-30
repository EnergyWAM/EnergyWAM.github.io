import {strict as assert} from 'node:assert';
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {join,extname} from 'node:path';
import {createHash} from 'node:crypto';

const root='dist';
const html=readFileSync('dist/index.html','utf8');
const files=readdirSync(root,{recursive:true}).map(name=>name.replaceAll('\\','/')).filter(name=>statSync(join(root,name)).isFile());
const size=files.reduce((n,file)=>n+statSync(join(root,file)).size,0);
assert(size<500_000_000);
assert.match(html,/<title>EnergyWAM: JEPA-Based/);
assert.match(html,/<meta name="description" content="EnergyWAM /);
assert.match(html,/<meta property="og:url" content="https:\/\/energywam\.github\.io\/"/);
assert.match(html,/<script type="application\/ld\+json">[^<]*"@type":"ScholarlyArticle"/);
// Preserve the complete abstract and verified method overview.
const digest = text=>createHash('sha256').update(text,'utf8').digest('hex');
for(const [id,expected] of Object.entries({"abstract": "191f83bdff76b01dff1bc7c13570b6744427235707bb58556380fdaaa20ad6ba", "method": "41ad51247c305f94e75a0cf304e4ec75c7b99943b9b6fd8d33a6fad661166cac"})){
  const section=html.split('id="'+id+'"')[1].split('</section>')[0];
  const text=section.match(/<p[^>]*>([^<]+)<\/p>/)[1];
  assert.equal(digest(text),expected,id+' must match the approved copy');
}
assert(!/<select\b|\.pdf\b/i.test(html));
assert.equal(html.match(/<video /g)?.length,5);
const tables=JSON.parse(readFileSync('src/data/tables.json','utf8'));
for(const key of ['nav','hug']){
  const table=tables[key];
  const ours=table.groups.flatMap(group=>group.rows).find(row=>row[0]==='EnergyWAM (Ours)');
  assert(ours,key+' missing EnergyWAM row');
  const score=ours[table.scoreIndex];
  assert(html.includes('<strong>'+score+'</strong>'),key+' score missing');
}
for (const match of html.matchAll(/\s(?:href|src|poster|data-poster|data-loop|data-src)="([^"]+)"/g)){
  const url=match[1];
  if(url.startsWith('#'))assert(html.includes('id="'+url.slice(1)+'"'),url);
  else if(url.startsWith('/'))assert(files.includes(url.slice(1).split('?')[0]),url);
  else assert(url.startsWith('https://'),url);
}
const drives=JSON.parse(readFileSync('src/data/drives.json','utf8'));
assert.equal(drives.length,4);
assert.equal(html.match(/Route completion 100%/g)?.length,4);
assert.deepEqual(drives.map(d=>d.completion),[100,100,100,100]);
for(const item of ['energy','portrait',...drives.flatMap(d=>[d.name,d.name+'-mobile'])]){
  for(const ext of ['mp4','webm','webp']) assert(existsSync('dist/videos/'+item+'.'+ext));
}
assert(html.includes('id="navsim"'));
assert(html.includes('BEV · +4 s'));
// All paper rows, including precision, missing entries and method references.
for(const [benchmark,expected] of Object.entries({
  nav:'ec1bd1d6f008a0599f590cc68f5ca65dae1caa596c37fbc82c7d0d272b37e674',
  hug:'214a768266b85e34f405fe1d417c09c3ee997abf22ae05d87b00bb2ad9d89216'
})){
  const {headers,groups,scoreIndex}=tables[benchmark];
  const rows=groups.flatMap(group=>group.rows);
  assert(rows.every(row=>row.length===headers.length));
  assert.equal(digest(JSON.stringify(rows)),expected);
  assert.equal(rows.at(-1)[scoreIndex],benchmark==='nav'?'92.1':'0.4664');
}
assert.equal(html.match(/<canvas /g)?.length,6);
for(let i=0;i<=8;i++){
  const frame=readFileSync('dist/navsim/plan-'+i+'.webp');
  assert.equal(frame.toString('ascii',8,16),'WEBPVP8 ');
  assert.deepEqual([frame.readUInt16LE(26)&16383,frame.readUInt16LE(28)&16383],[2100,1344]);
}
const png=readFileSync('dist/images/social.png');
assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630]);
for(const f of files){
  assert(['.svg','.png','.webp','.woff2','.txt','.mp4','.webm','.css','.js','.html'].includes(extname(f)),f);
  const bytes=readFileSync(join(root,f));
  assert(!/file:\/\/\/|\/(?:home|tmp|root|mnt)\/[a-z0-9_.-]+\/|\.pkl\b|\.npz\b|\.ckpt\b/i.test(bytes.toString('latin1')),f);
}
console.log(files.length+' files, '+size+' bytes. Valid scores, resources and internal links.');
