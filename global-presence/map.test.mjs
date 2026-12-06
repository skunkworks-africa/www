import {panelLocales,panelLocale,panelText,panelMessageKeys} from './panel-i18n.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { markets, marketEnquiryHref, resellerPreviewHref, comparisonMarkets, MAX_COMPARISON_MARKETS, serviceTopics, serviceEnquiryHref } from './markets.mjs';
import { globePoint, inverseGlobe, wrapLon, flatScale, mapPoint, clusterPoints, matchesMarket, readMapLink, mapLink } from './map-math.mjs';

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
test('reseller handoffs use only registered markets and static preview routes',()=>{
  for (const market of markets) {
    const url=new URL(resellerPreviewHref(market.code),'https://www.skunkworks.africa');
    assert.equal(url.origin,'https://www.skunkworks.africa');
    assert.equal(url.pathname,'/resellers/');
    assert.deepEqual([...url.searchParams],[['market',market.code]]);
    assert.equal(url.hash,'');
  }
  for(const code of ['nam','unknown','__proto__','NAM&email=bad@example.org','NAM\r\nBcc:bad@example.org',null,{}]) {
    assert.equal(resellerPreviewHref(code),null);
  }
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  const links=[...html.matchAll(/<a\b[^>]*data-gp-reseller[^>]*>[^<]+<\/a>/g)].map(match=>match[0]);
  assert.equal(links.length,2);
  for(const link of links){assert.match(link,/href="\/resellers\/"/);assert.match(link,/preview/);}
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

test('map links accept only registered singleton market codes and supported modes',()=>{
  const codes=new Set(markets.map(m=>m.code)),base='https://www.skunkworks.africa/global-presence/';
  assert.deepEqual(readMapLink(base+'?market=aus&view=FLAT',codes),{market:'AUS',mode:'flat'});
  for(const query of ['market=ZZZ','market=AUS&market=NAM','market=%3Cscript%3E','market=AUS%20','market=','market=AU']){
    assert.equal(readMapLink(base+'?'+query,codes).market,null,query);
  }
  for(const query of ['view=unknown','view=flat&view=globe','view=%3Cscript%3E']){
    assert.equal(readMapLink(base+'?'+query,codes).mode,'globe',query);
  }
  assert.equal(mapLink(base+'?ref=qa&market=bad&view=bad#main','NAM','flat',codes),base+'?ref=qa&market=NAM&view=flat#main');
  assert.equal(mapLink(base,'AUS','globe',codes),base+'?market=AUS&view=globe');
  assert.equal(mapLink(base+'?market=NAM&view=flat',null,'globe',codes),base);
  assert.equal(mapLink(base,'ZZZ','javascript:alert(1)',codes),base);
});

test('market enquiries use the central sales mailbox and allowlisted market context, including without JavaScript',()=>{
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  const rows=[...html.matchAll(/<tr data-region="[^"]+" data-status="[^"]+"><th scope="row">([^<]+)<\/th><td>[^<]+<\/td><td>[^<]+<\/td><td><a href="([^"]+)" aria-label="([^"]+)">Email sales<\/a>/g)];
  assert.equal(rows.length,markets.length);
  for(const [i,market] of markets.entries()){
    const href=marketEnquiryHref(market.code);
    const parsed=new URL(href);
    assert.equal(parsed.protocol,'mailto:');
    assert.equal(parsed.pathname,'sales@skunkworks.africa');
    assert.equal(parsed.hash,'');
    assert.deepEqual([...parsed.searchParams.keys()],['subject','body']);
    assert.equal(parsed.searchParams.get('subject'),'Market enquiry — '+market.country+' ('+market.code+')');
    assert.equal(parsed.searchParams.get('body'),'Market: '+market.country+' ('+market.code+')\r\nRegion: '+market.region+'\r\n\r\nRequirements:\r\n');
    assert.equal(rows[i][1],market.country);
    assert.equal(rows[i][2].replaceAll('&amp;','&'),href);
    assert.equal(rows[i][3],'Email sales about '+market.country);
  }
  for(const input of [null,undefined,'ZZZ','nam','NAM\r\nBcc:bad@example.org','NAM&to=bad@example.org',{},'__proto__']){
    assert.equal(marketEnquiryHref(input),null);
  }
  assert.ok(html.includes('id="gp-market-enquiry" href="/#contact"'));
  assert.ok(html.includes('nothing is sent automatically.'));
});

test('Namibia links to the same public host in the market record and both static directories', () => {
  const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
  const market = markets.find(item => item.code === 'NAM');
  const site = 'https://www.skunkworksna.com/';
  assert.equal(market.website, site);
  assert.equal(JSON.parse(read('../site-map.json')).canonicalHosts.namibia, new URL(site).origin);
  const row = read('./index.html').split('<tr ').find(text => text.startsWith('data-') && text.includes('>Namibia</th>')).split('</tr>')[0];
  assert.ok(row.includes('<a href="' + site + '">Visit Skunkworks Namibia</a>'));
  const regionalCard = read('../global/index.html').split('<li>').find(text => text.includes('>Skunkworks Namibia</span>'));
  assert.ok(regionalCard.startsWith('<a href="' + site + '">'));
});

test('market comparison is ordered, unique, bounded and restricted to registered codes',()=>{
  assert.equal(MAX_COMPARISON_MARKETS,3);
  assert.deepEqual(comparisonMarkets(null),[]);
  assert.deepEqual(comparisonMarkets('NAM'),[]);
  const result=comparisonMarkets(['ZZZ','NAM','NAM',null,{},'AUS','CIV','ZAF']);
  assert.deepEqual(result.map(m=>m.code),['NAM','AUS','CIV']);
  assert.equal(result[0].region,'Southern Africa');
  assert.equal(result[0].status,'Development');
  assert.equal(result[1].status,'Commercial engagement');
  assert.equal(result[2].country,'Côte d’Ivoire');
  assert.deepEqual(comparisonMarkets(['nam','__proto__','<script>']),[]);
});

test('service discovery reflects published capability routes and uses only allowlisted enquiry context',()=>{
  const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
  const home=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const links=[...html.matchAll(/<a data-service="([^"]+)" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.equal(serviceTopics.length,7);
  assert.equal(links.length,serviceTopics.length);
  assert.equal(new Set(serviceTopics.map(t=>t.id)).size,serviceTopics.length);
  for(const [i,topic] of serviceTopics.entries()){
    assert.deepEqual(links[i].slice(1),[topic.id,topic.href,topic.label]);
    assert.ok(home.includes('href="'+topic.href+'"')||(topic.href==='/#services'&&home.includes('id="services"')),topic.id+' must match the published homepage');
    for(const market of markets){
      const url=new URL(serviceEnquiryHref(market.code,topic.id));
      assert.equal(url.protocol,'mailto:');
      assert.equal(url.pathname,'sales@skunkworks.africa');
      assert.equal(url.hash,'');
      assert.deepEqual([...url.searchParams.keys()],['subject','body']);
      assert.equal(url.searchParams.get('subject'),'Service enquiry — '+topic.label+' — '+market.country+' ('+market.code+')');
      assert.equal(url.searchParams.get('body'),'Market: '+market.country+' ('+market.code+')\r\nRegion: '+market.region+'\r\nService interest: '+topic.label+'\r\n\r\nRequirements:\r\n');
    }
  }
  for(const code of ['ZZZ','nam','NAM\r\nBcc:bad@example.org',null,{},'__proto__'])assert.equal(serviceEnquiryHref(code,'cloud'),null);
  for(const topic of ['unknown','cloud\r\nBcc:bad@example.org','__proto__',null,{}])assert.equal(serviceEnquiryHref('NAM',topic),null);
  assert.ok(html.includes('Country-specific availability, licensing and delivery are subject to confirmation.'));
});

test('panel translations are complete, safe and retain English fallback',()=>{
  assert.deepEqual(panelLocales,['en-ZA','fr','pt-PT']);
  for(const locale of panelLocales){
    for(const key of panelMessageKeys)assert.ok(panelText(locale,key).trim(),locale+': '+key);
    for(const topic of serviceTopics)assert.notEqual(panelText(locale,'topic.'+topic.id),'topic.'+topic.id);
    for(const market of markets){
      assert.notEqual(panelText(locale,'region.'+market.region),'region.'+market.region);
      assert.notEqual(panelText(locale,'status.'+market.status),'status.'+market.status);
    }
    const message=panelText(locale,'serviceContext',{topic:'Microsoft 365',country:'Namibia'});
    assert.ok(message.includes('Microsoft 365')&&message.includes('Namibia'));
    assert.ok(!message.includes('{topic}')&&!message.includes('{country}'));
  }
  for(const value of ['pt-BR','unknown','__proto__',null,{}])assert.equal(panelLocale(value),'en-ZA');
  assert.equal(panelText('invalid','serviceTitle'),'Explore Skunkworks services');
  assert.equal(panelText('fr','__proto__'),'__proto__');
  assert.equal(panelText('fr','topic.security'),'Cybersécurité');
  assert.equal(panelText('pt-PT','topic.security'),'Cibersegurança');
});
