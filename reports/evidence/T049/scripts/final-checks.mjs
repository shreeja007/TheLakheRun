import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const root='reports/evidence/T049';
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[`${p}/${e.name}`]);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trimEnd();
git('diff','--check');git('diff','--exit-code','HEAD','--','src','public','server','index.html','scripts','README.md','docs','package.json','package-lock.json');
const status=git('status','--short','--untracked-files=all');
for(const line of status.split('\n').filter(Boolean)){const path=line.slice(3);assert(path.startsWith('reports/')||path==='tasks/00_TASK_INDEX.md',`Out of scope: ${path}`);}
const audit=readFileSync('reports/T049_POLISH_AUDIT.md','utf8');const rows=audit.split('\n').filter(l=>/^\| P-\d+ \|/.test(l));
assert.equal(rows.length,15);assert.equal(rows.filter(l=>l.includes('**P1**')).length,7);assert.equal(rows.filter(l=>l.includes('**P2**')).length,8);
for(const m of audit.matchAll(/\]\((evidence\/T049\/[^)]+)\)/g))assert(existsSync(`reports/${m[1]}`),`Missing evidence link: ${m[1]}`);
for(const w of [390,844,1280])for(const name of ['home','tutorial','first-run','biome-durbar','biome-river','biome-hill','blessing','tease','pause','settings','results','race-no-server','race-error'])assert(existsSync(`${root}/${name}-${w}.jpg`));
for(const w of [390,844,1280])for(const t of ['low_barrier','tall_block','rolling_matka','sliding_gate','overhead_beam','ghat_steps','bridge_rope','prayer_flag_gale','pulu_kisi_crossing'])assert(existsSync(`${root}/hazard-${t}-${w}.jpg`));
const index=readFileSync('tasks/00_TASK_INDEX.md','utf8').split('\n').find(l=>l.includes('[T049]'));assert(index.includes('REVIEW'));
const summaries=['capture','load','performance','robustness','supplement','events','biomes','inventory','wire-load'];
for(const name of summaries){const data=JSON.parse(readFileSync(`${root}/${name}.json`));assert(!data.failure,`${name} failed`);}
const data={diffCheck:'pass',protectedFilesUnchanged:'pass',scope:'reports/ and tasks/00_TASK_INDEX.md only',findings:{P0:0,P1:7,P2:8},requiredScreenshots:'pass',jsonResults:'pass',indexState:'REVIEW',status,head:git('rev-parse','HEAD'),branch:git('branch','--show-current'),jpegCount:walk(root).filter(f=>f.endsWith('.jpg')).length,evidenceBytes:0,evidenceLimitBytes:5000000};
const target=`${root}/final-checks.json`;
writeFileSync(target,JSON.stringify(data,null,2));
for(let i=0;i<3;i++){data.evidenceBytes=walk(root).reduce((s,p)=>s+statSync(p).size,0);writeFileSync(target,JSON.stringify(data,null,2));}
assert(data.evidenceBytes<=data.evidenceLimitBytes,`Evidence too large: ${data.evidenceBytes}`);console.log(JSON.stringify({diffCheck:data.diffCheck,scope:data.scope,findings:data.findings,jpegCount:data.jpegCount,evidenceBytes:data.evidenceBytes,branch:data.branch}));
