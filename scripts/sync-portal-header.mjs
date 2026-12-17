import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const portalPages=['account/index.html','resellers/index.html','resellers/privacy.html','cookie-policy.html'];
export function headerRegion(html){
  const start=html.search(/<header\b/);
  let end=html.indexOf('</header>',start)+9;
  if(start<0||end<9)throw Error('Expected an existing header');
  if(html.slice(start,end).includes('sk-global-header')){
    const search=html.indexOf('id="sk-search"',end);
    if(search<0)throw Error('Shared header is missing the search dialog');
    end=html.indexOf('</dialog>',search)+9;
  }
  return {start,end,html:html.slice(start,end).replaceAll('\r\n','\n')};
}
export function canonicalHeader(){return headerRegion(fs.readFileSync('index.html','utf8')).html;}
export function syncHeader(html,canonical){const {start,end}=headerRegion(html);return html.slice(0,start)+canonical+html.slice(end);}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const canonical=canonicalHeader();
  for(const file of portalPages){
    const html=fs.readFileSync(file,'utf8');
    if(process.argv.includes('--write'))fs.writeFileSync(file,syncHeader(html,canonical));
    else if(headerRegion(html).html!==canonical)throw Error(file+': shared header drift; run node scripts/sync-portal-header.mjs --write');
  }
  console.log(process.argv.includes('--write')?'Synced canonical header across account, reseller and privacy pages.':'Canonical portal header check passed.');
}
