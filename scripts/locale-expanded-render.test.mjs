// Build a disposable fixture site; never reuse a build containing owner environment settings.
import {createServer,request as httpRequest} from 'node:http';
import {spawn} from 'node:child_process';
import {prepareLocaleBuild} from './locale-isolated-build.mjs';
import {once} from 'node:events';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pilotSlugs} from '../lib/i18n/pilot.ts';
import {mockSupabase,products,routes} from './locale-products-fixtures.mjs';
// Fault injection for the isolated mock only: return true to answer this request with a 500.
let fault=()=>false;
const mock=createServer((req,res)=>{if(fault(new URL(req.url,'http://localhost').pathname)){res.writeHead(500,{'content-type':'application/json'});res.end('{"message":"injected failure"}');return;}mockSupabase(req,res);});mock.listen(0,'127.0.0.1');await once(mock,'listening');
const port=Number(process.env.LOCALE_TEST_PORT??3189),origin=`http://127.0.0.1:${port}`;
let isolated;try{isolated=await prepareLocaleBuild(`http://127.0.0.1:${mock.address().port}`);}catch(e){mock.close();throw e;}
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port)],{cwd:isolated.cwd,windowsHide:true,env:isolated.env});
let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
const pause=ms=>new Promise(r=>setTimeout(r,ms));let checks=0;
const get=(path,headers={})=>new Promise((resolve,reject)=>{const req=httpRequest(origin+path,{headers:{host:'toolelse.com',...headers}},response=>{let html='';response.on('data',c=>html+=c);response.on('end',()=>resolve({response:{status:response.statusCode},html}));});req.on('error',reject);req.end();});
try{
 let ready=false;for(let i=0;i<100;i++){try{const r=await fetch(origin+'/privacy');if(r.status===200){ready=true;break;}}catch{}await pause(300);}assert.ok(ready,output);
 for(const path of ['/zh-hant',...pilotSlugs.filter(s=>routes.some(r=>r.slug===s)).map(s=>'/zh-hant/escape/'+s),'/zh-hant/privacy','/zh-hant/hidden-gems','/zh-hant/discover']){
  const {response,html}=await get(path);assert.equal(response.status,200,path);assert.match(html,/<html[^>]*lang="zh-Hant"/);assert.equal((html.match(/<html\b/g)||[]).length,1);assert.match(html,/href="\/zh-hant"/);assert.match(html,/rel="canonical" href="https:\/\/toolelse.com/);
  if(path.includes('/escape/')&&!path.endsWith('notion-alternatives-without-ai'))assert.match(html,/Synthetic integration fixture; not verification evidence/,'Mock data required; refusing to test another data source');
  if(path.includes('/escape/')){const en=await get(path.slice(8));assert.equal(en.response.status,200);const placements=h=>[...h.matchAll(/data-discovery-product="([^"]+)" data-discovery-position="([^"]+)"/g)].map(m=>m[1]+':'+m[2]);assert.deepEqual(placements(html),placements(en.html),path);assert.match(html,/hrefLang="en"|hreflang="en"/);assert.match(html,/hrefLang="en"|hrefLang="en"|hreflang="en"/);assert.match(html,/href="\/zh-hant\/software\//);assert.doesNotMatch(html,/>Unknown</);}
  if(path.includes('privacy-friendly-grammarly')){assert.match(html,/僅限已查核的本機操作/);assert.match(html,/不保證零保留/);assert.doesNotMatch(html,/>是 · 查核日期/);}
  if(path==='/zh-hant'||path==='/zh-hant/discover'){assert.match(html,/<form/);assert.match(html,/你的需求會傳送至 OpenAI/);assert.doesNotMatch(html,/繁中搜尋功能尚未提供/);}
  if(path==='/zh-hant/discover'){assert.match(html,/noindex/);assert.match(html,/href="\/discover"/);}
  if(path.endsWith('/privacy'))assert.match(html,/noindex/);
  writeFileSync(join(isolated.cwd,'render-'+path.replaceAll('/','_')+'.html'),html);checks++;
 }

 for(const p of products){const path='/zh-hant/software/'+p.slug;const {response,html}=await get(path);assert.equal(response.status,200,path);assert.match(html,/<html[^>]*lang="zh-Hant"/);assert.ok(html.includes('rel="canonical" href="https://toolelse.com'+path+'"'));assert.match(html,/值得探索的原因/);assert.doesNotMatch(html,/>Unknown</);const en=await get('/software/'+p.slug);assert.equal(en.response.status,200);assert.match(en.html,/hrefLang="zh-Hant"|hreflang="zh-Hant"/);checks++;}
 assert.equal((await get('/zh-hant/software/untranslated-product')).response.status,404);checks++;
 for(const chinese of [false,true]){const response=await fetch(origin+'/api/discover',{method:'POST',headers:{'content-type':'application/json',...(chinese?{'x-discovery-locale':'zh-Hant'}:{})},body:JSON.stringify({query:'Notion 離線'})});assert.equal(response.status,503);const body=await response.json();assert.match(body.error,chinese?/搜尋暫時無法使用/:/Search is temporarily unavailable/);checks++;}
 assert.match((await get('/discover')).html,/href="\/zh-hant\/discover"/);checks++;
 for(const path of ['/','/escape/offline-notion-alternatives']){const {response,html}=await get(path,{'x-toolelse-language':'zh-Hant','x-toolelse-path':'/zh-hant'});assert.equal(response.status,200);assert.match(html,/<html[^>]*lang="en"/);assert.match(html,/hrefLang="zh-Hant"|hreflang="zh-Hant"/);checks++;}
 const {html:xml,response:sitemapResponse}=await get('/sitemap.xml');assert.equal(sitemapResponse.status,200);assert.equal((xml.match(/<loc>/g)||[]).length,2*products.length+2*routes.length+4+6);assert.match(xml,/hreflang="zh-Hant"/);assert.doesNotMatch(xml,/<loc>https:\/\/toolelse.com\/(?:zh-hant\/)?privacy<\/loc>/);checks++;
 const gems=await get('/zh-hant/hidden-gems');
 for(const [i,slug] of ['joplin','krita','pdf24-creator'].entries())assert.ok(gems.html.includes(`data-discovery-product="${slug}" data-discovery-position="${i+1}" href="/zh-hant/software/${slug}"`));
 assert.match(gems.html,/已查核的工作流程/);assert.match(gems.html,/適用範圍與限制的資料來源/);assert.doesNotMatch(gems.html,/Reviewed workflow|Trade-offs to consider/);assert.match(gems.html,/href="\/hidden-gems"/);
 assert.match((await get('/hidden-gems')).html,/hreflang="zh-Hant"|hrefLang="zh-Hant"/);checks++;
 const joplin=products.find(p=>p.slug==='joplin'),originalDescription=joplin.description;joplin.description+=' Untranslated update';
 const pendingGems=await get('/zh-hant/hidden-gems');assert.doesNotMatch(pendingGems.html,/content="noindex/);assert.match(pendingGems.html,/data-discovery-product="joplin"/);
 assert.match((await get('/hidden-gems')).html,/hreflang="zh-Hant"|hrefLang="zh-Hant"/);assert.match((await get('/sitemap.xml')).html,/<loc>https:\/\/toolelse.com\/zh-hant\/hidden-gems<\/loc>/);checks++;
 joplin.description=originalDescription;
 assert.equal((await get('/zh-hant/escape/made-up')).response.status,404);checks++;
 // Publication contract. Each case checks HTML, canonical, hreflang and sitemap together.
 const product=products[0],guide='offline-notion-alternatives',site='https://toolelse.com';
 const state=async path=>{
  const [en,zh,map]=await Promise.all([get(path),get('/zh-hant'+path),get('/sitemap.xml')]);
  const listed=p=>map.html.includes('<loc>'+site+p+'</loc>'),alternate=(h,l,p)=>new RegExp('rel="alternate" hreflang="'+l+'" href="'+site+p+'"','i').test(h);
  return {en,zh,map,enListed:listed(path),zhListed:listed('/zh-hant'+path),enToZh:alternate(en.html,'zh-Hant','/zh-hant'+path)&&alternate(zh.html,'zh-Hant','/zh-hant'+path),zhToEn:alternate(zh.html,'en',path)&&alternate(en.html,'en',path)};
 };
 const published=(s,path)=>{
  assert.deepEqual([s.en.response.status,s.zh.response.status,s.map.response.status],[200,200,200],path);
  assert.deepEqual([s.enListed,s.zhListed,s.enToZh,s.zhToEn],[true,true,true,true],path);
  assert.ok(s.zh.html.includes('rel="canonical" href="'+site+'/zh-hant'+path+'"'),path);assert.doesNotMatch(s.zh.html,/content="noindex/,path);
 };
 const visible=h=>h.replace(/<script[\s\S]*?<\/script>/g,'');
 const paths=['/software/'+product.slug,'/escape/'+guide];
 for(const path of paths){const s=await state(path);published(s,path);assert.doesNotMatch(visible(s.zh.html),/data-translation-pending/,path);checks++;}
 const wording='Changed wording without a reviewed translation',saved=structuredClone(product);
 product.description=wording;product.attributes.push({...structuredClone(product.attributes[0]),slug:'new-claim',name:wording,description:wording,value:wording});
 for(const path of paths){const s=await state(path);published(s,path);assert.match(visible(s.zh.html),/data-translation-pending/,path);assert.ok(!s.zh.html.includes(wording),path);if(path.startsWith('/software/')){assert.match(visible(s.zh.html),/中文翻譯待查核/,path);assert.ok(s.en.html.includes(wording),path);}checks++;}
 Object.assign(product,structuredClone(saved));
 // Hand-written guide copy must not keep showing a superseded quota as reviewed.
 const quota=products.find(p=>p.slug==='prowritingaid').attributes.find(c=>c.slug==='pricing-model'),quotaText=quota.value,quotaPath='/escape/grammarly-alternatives-without-a-subscription';
 assert.match(visible((await get('/zh-hant'+quotaPath)).html),/500 個英文單字/);
 quota.value=quotaText.replace('500 words','400 words');assert.notEqual(quota.value,quotaText);
 const changedQuota=await state(quotaPath);published(changedQuota,quotaPath);assert.doesNotMatch(changedQuota.zh.html,/500 個英文單字/);assert.match(visible(changedQuota.zh.html),/中文翻譯待查核/);checks++;
 const quotaProduct='/software/prowritingaid',changedProduct=await state(quotaProduct);published(changedProduct,quotaProduct);
 for(const s of [changedQuota,changedProduct])assert.doesNotMatch(s.zh.html,/500 ?(字|個英文單字|words)/);assert.match(visible(changedProduct.zh.html),/中文翻譯待查核/);checks++;
 quota.value=quotaText;published(await state(quotaProduct),quotaProduct);
 // Temporary read failures are retryable errors, never a 404, noindex or a shorter sitemap.
 let calls=0;
 for(const [label,inject] of [['all product reads',p=>p.endsWith('/rpc/product_discovery_page')],['all route reads',p=>p.endsWith('/escape_routes')],['partial product reads',p=>p.endsWith('/rpc/product_discovery_page')&&++calls%7===0]]){
  fault=inject;
  const map=await get('/sitemap.xml');assert.equal(map.response.status,503,label);assert.doesNotMatch(map.html,/<loc>/,label);
  if(label!=='partial product reads')for(const path of paths)for(const p of [path,'/zh-hant'+path]){const r=await get(p);assert.ok(r.response.status>=500,label+' '+p+' '+r.response.status);}
  else for(const path of paths)for(const p of [path,'/zh-hant'+path]){const r=await get(p);assert.ok(r.response.status===200||r.response.status>=500,label+' '+p+' '+r.response.status);}
  fault=()=>false;checks++;
 }
 for(const path of paths){published(await state(path),path);checks++;}
 // Explicit withdrawal removes both languages everywhere.
 product.status='draft';
 for(const path of paths){const s=await state(path);assert.deepEqual([s.en.response.status,s.zh.response.status,s.enListed,s.zhListed],[404,404,false,false],path);checks++;}
 product.status='published';
 for(const path of paths){published(await state(path),path);checks++;}
 console.log(`${checks} Next integration checks passed`);
 if(process.env.LOCALE_KEEP_SERVER==='true'){products[0].description=Object.keys((await import('../lib/i18n/zh-hant-content.ts')).zhHantText).find(s=>s.startsWith('An open-source, local-first'));console.log('Fixture preview ready at '+origin+'; no production data or analytics');await new Promise(()=>{});}
}finally{const exited=once(child,'exit');child.kill();await exited;mock.close();await isolated.cleanup();}
