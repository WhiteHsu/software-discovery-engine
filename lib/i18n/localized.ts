import {zhHantProductText} from './zh-hant-products.ts';
import type {EscapePage} from '../discovery/escape-model.ts';
import {publishable,escapeDefinitions} from '../discovery/escape-model.ts';
import {claimValue,supported,type ProductPage} from '../discovery/model.ts';
import {pilotSlugs} from './pilot.ts';
import {zhHantText} from './zh-hant-content.ts';
export function zh(value:string|null|undefined){return value?zhHantText[value]??zhHantProductText[value]:undefined;}
// Shown in place of text whose reviewed Chinese copy does not exist yet. Never show the
// English text as Chinese, an older translation as current, or a blank.
export const pendingTranslation='此項內容已更新，中文翻譯待查核，請參閱英文版。';
export function zhOrPending(value:string|null|undefined){return value?zh(value)??pendingTranslation:undefined;}
export function zhValueOrPending(claim:Parameters<typeof claimValue>[0]){return zhValue(claim)??pendingTranslation;}
export function zhValue(claim:Parameters<typeof claimValue>[0]){const v=claimValue(claim);return v==='Unknown'?'未知':v==='Yes'?'是':v==='No'?'否':zh(v);}
// Publication, not translation progress, decides whether a registered Chinese route exists.
export function localizedAvailable(page:EscapePage|null):page is EscapePage{
 return !!page&&pilotSlugs.some(s=>s===page.slug)&&publishable(page);
}
// Route names are fixed topic names, so the registered name stays valid while a rename is translated.
const reviewedNames=new Map<string,string>(escapeDefinitions.map(d=>[d.slug,d.name]));
export function zhRouteName(route:{slug:string;name:string}){return zh(route.name)??zh(reviewedNames.get(route.slug))??route.slug;}
// A product's descriptions, limits and hand-written guide copy restate each other's prices and
// quotas, so they are reviewed as one unit: one changed text withholds all of them. Names,
// yes/no facts, sources and dates stay.
export function reviewedCopyCurrent(product:ProductPage){
 return !!zh(product.description)&&[...product.attributes,...product.anchors].filter(supported).every(c=>
  (typeof c.value!=='string'||!!zhValue(c))&&(!c.relationshipType||!c.description||!!zh(c.description)));
}
// True only when every displayed string has a reviewed translation.
// Never silently publish stale translations or remove a qualified candidate to fit a dictionary.
export function localizedReady(page:EscapePage|null):page is EscapePage{
 if(!page||!pilotSlugs.some(s=>s===page.slug)||!publishable(page)||!zh(page.name)||!zh(page.description))return false;
 return page.candidates.filter(c=>c.eligible).every(c=>c.product.status==='published'&&
  !!zh(c.product.description)&&c.fit.every(f=>!!zh(f.name)&&(!f.description||!f.relationshipType||!!zh(f.description))&&(f.value===undefined||!!zhValue(f))));
}
