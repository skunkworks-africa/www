import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { markets } from './markets.mjs';
import { globePoint, inverseGlobe, wrapLon, flatScale, mapPoint, clusterPoints, matchesMarket } from './map-math.mjs';

test('all 31 registered markets match unique country geometry and directory rows',()=>{
  const geography=JSON.parse(fs.readFileSync(new URL('./world-geography.json',import.meta.url),'utf8'));
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  assert.equal(geography.features.length,177);
  const codes=new Set(geography.features.map(f=>f.code));
  assert.equal(markets.length,31);assert.equal(new Set(markets.map(d=>d.code)).size,31);
  assert.equal(markets.filter(m=>m.region.includes('Africa')).length,23);
  for(const market of markets){
    assert.ok(codes.has(market.code),market.code+' is missing geometry');
    assert.ok(Math.abs(market.lon)<=180&&Math.abs(market.lat)<=90);
  }
  assert.deepEqual([...html.matchAll(/<tr data-region="[^"]+" data-status="[^"]+"><th scope="row">([^<]+)<\/th>/g)].map(m=>m[1]),markets.map(m=>m.country));
  assert.equal(markets.filter(m=>m.status==='Head office').length,1);
});
test('orthographic projection round-trips across hemispheres',()=>{
  for(const center of [[18,1],[-100,39],[134,-25],[179,0]]){
    for(const m of markets){
      const p=globePoint(m.lon,m.lat,...center);
      if(p.z<0.05)continue;
      const q=inverseGlobe(p.x,p.y,...center);
      assert.ok(Math.abs(wrapLon(q.lon-m.lon))<1e-7,m.country);
      assert.ok(Math.abs(q.lat-m.lat)<1e-7,m.country);
    }
  }
  assert.ok(globePoint(180,0,0,0).z<0);
  assert.equal(mapPoint({lon:180,lat:0},{mode:'globe',lon:0,lat:0,zoom:1},800,500),null);
});
test('flat view covers the globe at narrow and wide viewports',()=>{
  for(const [w,h] of [[320,340],[1240,650],[768,400]]){
    assert.ok(flatScale(w,h,1)>0);
    for(const m of markets){
      const p=mapPoint(m,{mode:'flat',lon:0,lat:0,zoom:1},w,h);
      assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h,m.country);
    }
  }
});
test('filters are accent insensitive and combine region and relationship status',()=>{
  const cote=markets.find(m=>m.code==='CIV');
  assert.ok(matchesMarket(cote,'cote divoire','Central and West Africa','Development'));
  assert.equal(matchesMarket(cote,'cote','Europe','Development'),false);
  assert.equal(markets.filter(m=>matchesMarket(m,'','Southern Africa','')).length,10);
});
test('clusters preserve each market once',()=>{
  const groups=clusterPoints([{x:0,y:0,id:1},{x:10,y:10,id:2},{x:90,y:90,id:3}],36);
  assert.equal(groups.length,2);
  assert.deepEqual(groups.flatMap(g=>g.members.map(p=>p.id)),[1,2,3]);
});

test('global presence SEO metadata, sitemap and WebPage schema remain consistent',()=>{
  const read=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  const html=read('./index.html'),sitemap=read('../sitemap.xml'),home=read('../index.html');
  const canonical='https://www.skunkworks.africa/global-presence/';
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert.ok(head,'document head is required');
  const attrs=tag=>Object.fromEntries([...tag.matchAll(/([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));
  const tags=(source,type)=>[...source.matchAll(new RegExp('<'+type+'\\b[^>]*>','gi'))].map(m=>attrs(m[0]));
  const meta=tags(head,'meta');
  function value(key,name){
    const matches=meta.filter(m=>m[key]===name);
    assert.equal(matches.length,1,'expected one '+name);
    assert.ok(matches[0].content?.trim(),name+' must not be empty');
    return matches[0].content;
  }
  const titles=[...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
  assert.equal(titles.length,1);
  const title=titles[0][1].trim(),description=value('name','description');
  assert.ok(title.includes('Global Presence')&&title.includes('Skunkworks Africa'));
  assert.ok(description.length>=50&&description.length<=160,'description length outside local editorial budget');
  const links=tags(head,'link').filter(l=>l.rel?.toLowerCase().split(/\s+/).includes('canonical'));
  assert.deepEqual(links.map(l=>l.href),[canonical]);
  assert.equal(value('property','og:url'),canonical);
  assert.equal(value('property','og:title'),title);
  assert.equal(value('name','twitter:title'),title);
  assert.equal(value('property','og:description'),description);
  assert.equal(value('name','twitter:description'),description);
  const image=value('property','og:image');
  assert.equal(value('property','og:image:secure_url'),image);
  assert.equal(value('name','twitter:image'),image);
  const imageUrl=new URL(image);
  assert.equal(imageUrl.origin,new URL(canonical).origin);
  assert.equal(imageUrl.pathname,'/assets/social-preview.png');
  assert.ok(fs.existsSync(new URL('../assets/social-preview.png',import.meta.url)),'social preview must exist');
  assert.ok(!meta.some(m=>['robots','googlebot'].includes(m.name?.toLowerCase())&&/\b(?:noindex|none)\b/i.test(m.content||'')),'page must remain indexable');
  const sitemapUrls=[...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m=>m[1]);
  assert.equal(sitemapUrls.filter(u=>u===canonical).length,1,'canonical must occur once in sitemap');
  assert.ok(tags(home,'a').some(a=>a.href==='/global-presence/'||a.href===canonical),'homepage must link to global presence');
  const schemas=[...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(m=>attrs(m[1]).type==='application/ld+json').map(m=>JSON.parse(m[2]));
  const pages=schemas.filter(s=>s['@type']==='WebPage');
  assert.equal(pages.length,1);
  const page=pages[0];
  assert.equal(page['@context'],'https://schema.org');
  assert.equal(page.url,canonical);
  assert.equal(page.name,title);
  assert.equal(page.description,description);
  assert.equal(page.inLanguage,'en-ZA');
  assert.equal(page.isPartOf?.url,new URL(canonical).origin+'/');
});
