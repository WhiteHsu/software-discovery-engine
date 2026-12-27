import type {ProductPage,Claim} from '../discovery/model.ts';
import {supported,claimValue} from '../discovery/model.ts';
import {translatedProductSlugs} from './product-slugs.ts';
import {zh,zhOrPending,pendingTranslation,reviewedCopyCurrent} from './localized.ts';
// Dedicated sections render translated fixed headings and claim values, not taxonomy metadata.
const dedicated=new Set(['pricing-model','supported-platforms','trade-off-summary']);
const meaningReady=(c:Claim)=>!c.description||!!zh(c.description);
// Publication, not translation progress, decides whether a registered Chinese page exists.
export function localizedProductAvailable(p:ProductPage|null):p is ProductPage{
 return !!p&&p.status==='published'&&translatedProductSlugs.some(s=>s===p.slug);
}
// True only when every displayed string has a reviewed translation.
export function localizedProductReady(p:ProductPage|null):p is ProductPage{
 if(!p||p.status!=='published'||!translatedProductSlugs.some(s=>s===p.slug)||!p.description||!zh(p.description))return false;
 if(!p.attributes.every(c=>(dedicated.has(c.slug)||(!!zh(c.name)&&meaningReady(c)))&&(!supported(c)||typeof c.value!=='string'||!!zh(claimValue(c)))))return false;
 return [...p.audiences,...p.problems].filter(supported).every(c=>!!zh(c.name)&&meaningReady(c)&&(!c.relationshipType||!!zh(c.relationshipType)))&&p.anchors.filter(supported).every(c=>meaningReady(c)&&(!c.relationshipType||!!zh(c.relationshipType)));
}
// Only display copies are translated. Shared facts, evidence, dates, status and order stay intact.
export function translateProduct(p:ProductPage):ProductPage{
 if(!localizedProductAvailable(p))throw Error('Unavailable product translation');
 const current=reviewedCopyCurrent(p);
 const text=(v:string|null|undefined)=>v&&!current?pendingTranslation:zhOrPending(v);
 const value=(c:Claim)=>typeof c.value==='string'&&supported(c)?current?zh(c.value)??zhOrPending(claimValue(c)):pendingTranslation:c.value;
 const claim=(c:Claim,brand=false):Claim=>({...c,name:brand?c.name:zh(c.name)??'待翻譯項目',description:(brand?text(c.description):zhOrPending(c.description))??null,relationshipType:zhOrPending(c.relationshipType),value:value(c)});
 return {...p,description:text(p.description)??null,attributes:p.attributes.map(c=>claim(c)),anchors:p.anchors.map(c=>claim(c,true)),audiences:p.audiences.map(c=>claim(c)),problems:p.problems.map(c=>claim(c))};
}
