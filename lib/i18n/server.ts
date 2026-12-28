import 'server-only';
import {cache} from 'react';
import {getEscape,escapePreview} from '@/lib/discovery/escapes';
import {localizedAvailable,localizedReady} from './localized';
import {pilotSlugs} from './pilot';
// Publication contract: null means withdrawn, unpublished or unregistered (404). A read failure
// throws (5xx, retryable). Missing translations keep the published URL and are labelled on the page.
const reportPending=(kind:string,slug:string)=>console.warn('[i18n] zh-Hant translation pending',kind,slug);
export const getChineseEscape=cache(async(slug:string)=>{
 if(!pilotSlugs.some(s=>s===slug)||escapePreview())return null;
 const page=await getEscape(slug);
 if(!localizedAvailable(page))return null;
 if(!localizedReady(page))reportPending('escape',slug);
 return page;
});

import {getProduct,localPreview} from '@/lib/discovery/products';
import {localizedProductAvailable,localizedProductReady} from './product-localized';
import {translatedProductSlugs} from './product-slugs';
export const getChineseProduct=cache(async(slug:string)=>{
 if(!translatedProductSlugs.some(s=>s===slug)||localPreview())return null;
 const page=await getProduct(slug);
 if(!localizedProductAvailable(page))return null;
 if(!localizedProductReady(page))reportPending('software',slug);
 return page;
});
export const availableChineseProducts=cache(async()=>{
 const slugs:string[]=[];
 for(let i=0;i<translatedProductSlugs.length;i+=6){const batch=await Promise.all(translatedProductSlugs.slice(i,i+6).map(async slug=>{try{return await getChineseProduct(slug)?slug:null;}catch{return null;}}));slugs.push(...batch.filter((s):s is NonNullable<typeof s>=>s!==null));}
 return slugs;
});

import {getHiddenGems} from '@/lib/discovery/hidden-gems-server';
import {indexableGemCollection} from '@/lib/discovery/hidden-gems';
import {localizedGemsReady} from './hidden-gems-localized';
export const getChineseHiddenGems=cache(async()=>{
 const cards=await getHiddenGems();
 if(!indexableGemCollection(cards))return [];
 if(!localizedGemsReady(cards))reportPending('hidden-gems','collection');
 const destinations=await Promise.all(cards.map(async c=>!!await getChineseProduct(c.slug)&&!!await getChineseEscape(c.routeSlug)));
 return destinations.every(Boolean)?cards:[];
});
