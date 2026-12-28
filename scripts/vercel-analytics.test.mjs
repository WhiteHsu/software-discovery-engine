import {test} from 'node:test';import assert from 'node:assert/strict';
import {cleanVercelUrl,safeVercelContext,vercelAnalyticsEnabled,QA_SESSIONS} from '../lib/analytics/vercel-policy.ts';
test('only explicit Vercel production opt-in enables',()=>{assert.equal(vercelAnalyticsEnabled({VERCEL:'1',VERCEL_ENV:'production',VERCEL_WEB_ANALYTICS_ENABLED:'true'}),true);for(const env of [{},{VERCEL:'1',VERCEL_ENV:'preview',VERCEL_WEB_ANALYTICS_ENABLED:'true'},{VERCEL:'1',VERCEL_ENV:'production'}])assert.equal(vercelAnalyticsEnabled(env),false);});
test('public page URL loses all query and hash identifiers',()=>{assert.equal(cleanVercelUrl('https://toolelse.com/discover?query=private&token=secret#email'), 'https://toolelse.com/discover');for(const url of ['https://other.com/','https://toolelse.com/api/discover','https://toolelse.com/software/customer-id','invalid','https://user:pass@toolelse.com/'])assert.equal(cleanVercelUrl(url),null);});
test('all accepted QA sessions and browser opt-out excluded',()=>{for(const id of QA_SESSIONS)assert.equal(safeVercelContext(id.toUpperCase(),null,''),false);assert.equal(safeVercelContext(null,'1',''),false);assert.equal(safeVercelContext(null,null,''),true);});
test('unmodifiable sensitive referrers are dropped',()=>{for(const ref of ['https://google.com/?q=private','https://external.com/customer-id','https://toolelse.com/?query=private','https://toolelse.com/api/private'])assert.equal(safeVercelContext(null,null,ref),false);for(const ref of ['https://www.google.com/','https://toolelse.com/hidden-gems'])assert.equal(safeVercelContext(null,null,ref),true);});
test('the three Notion guides are counted in both languages, without query data',()=>{
 for(const slug of ['notion-to-obsidian-or-joplin','notion-export-html-vs-markdown','notion-export-missing-attachments-broken-links'])for(const prefix of ['','/zh-hant']){
  const url='https://toolelse.com'+prefix+'/escape/'+slug;
  assert.equal(cleanVercelUrl(url+'?utm_source=forum&token=secret#section'),url);
  // A visit that continues from a guide to a listed page is kept, unless the guide URL carried a query.
  assert.equal(safeVercelContext(null,null,url),true);assert.equal(safeVercelContext(null,null,url+'?token=secret'),false);
  assert.equal(safeVercelContext(null,'1',url),false);
  for(const other of [url+'/x',url+'-draft',url.replace('/escape/','/preview/')])assert.equal(cleanVercelUrl(other),null);
 }
});
