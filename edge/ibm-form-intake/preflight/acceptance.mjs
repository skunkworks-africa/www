import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {writeReport} from './preflight.mjs';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const checks=readdirSync(`${cwd}/tests`).filter(x=>x.endsWith('.test.mjs')).sort().map(suite=>{const r=spawnSync(process.execPath,['--test',`tests/${suite}`],{cwd,encoding:'utf8',timeout:60000,shell:false});return {suite,status:!r.error&&r.status===0?'PASS':'FAIL'};});
writeReport(process.argv[2]??`${cwd}/reports/synthetic-acceptance.json`,{schemaVersion:1,mode:'local-synthetic-only',generatedAt:new Date().toISOString(),liveAcceptance:'NOT_RUN',collectionMayBeEnabled:false,cloudMutationPerformed:false,checks});
process.exitCode=checks.length>0&&checks.every(x=>x.status==='PASS')?0:1;
