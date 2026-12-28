import Link from 'next/link';
import DiscoverySearch from '@/components/DiscoverySearch';
import type {Metadata} from 'next';
import {requestSeo} from '@/lib/discovery/seo-server';
import {getChineseEscape,getChineseHiddenGems,getChineseProduct} from '@/lib/i18n/server';
import {pilotSlugs,zhHome,languageAlternates} from '@/lib/i18n/pilot';
import {zhOrPending,zhRouteName} from '@/lib/i18n/localized';
import styles from '../home.module.css';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{const s=await requestSeo();return {title:'依你的需求，尋找更合適的軟體',description:'比較經查核的筆記、任務管理、寫作、影像、PDF 與冥想工具替代方案，了解價格、適用範圍與限制。',alternates:{canonical:zhHome,languages:languageAlternates('/')},robots:{index:s.indexable,follow:s.indexable}};}
const noteProductLinks = [
 {slug:'anytype',name:'Anytype',use:'用本機空間整理筆記與物件'},
 {slug:'appflowy',name:'AppFlowy',use:'用文件搭配看板管理待辦'},
 {slug:'simplenote',name:'Simplenote',use:'快速記下與整理簡單筆記'},
];

export default async function ChineseHome(){
 const pages=await Promise.all(pilotSlugs.map(getChineseEscape));
 const [gems, noteProducts] = await Promise.all([
  getChineseHiddenGems(),
  Promise.all(noteProductLinks.map(async item =>
   await getChineseProduct(item.slug).catch(() => null) ? item : null
  )),
 ]);
 return <div><section className={styles.hero}><p className="eyebrow">尋找更合適的選擇</p><h1>從你的需求出發，<br/>找到值得了解的軟體。</h1><p>想離線整理筆記，或減少強制訂閱？先比較使用範圍、價格與限制，再決定哪些工具適合進一步了解。</p><a href="#comparisons" className={styles.browse}>探索比較 ↓</a><DiscoverySearch chinese /></section>
 <section id="comparisons" className={styles.directory}><h2>你想改善什麼？</h2><p>繁中版與英文版共用產品資料、證據及排序。這不是國際排名，也不代表產品一定支援中文。</p><ul className={styles.grid}>{pages.flatMap(p=>p?[<li className={styles.card} key={p.slug}><h3><Link href={zhHome+'/escape/'+p.slug}>{zhRouteName(p)} →</Link></h3><p>{zhOrPending(p.description)}</p></li>]:[])}</ul>{!pages.some(Boolean)&&<p role="status">目前比較資料或翻譯暫時不可用，請稍後再試。</p>}
 {noteProducts.some(Boolean)&&<section aria-labelledby="note-products">
  <h3 id="note-products">依用途探索筆記工具</h3>
  <ul>{noteProducts.map(item=>item&&<li key={item.slug}>
   <Link href={zhHome+'/software/'+item.slug}>{item.name}</Link>：{item.use}
  </li>)}</ul>
 </section>}
 {gems.length>0&&<p><Link href={zhHome+'/hidden-gems'}>值得發掘的軟體 →</Link>：從編輯精選的個人筆記、數位繪畫與 PDF 頁面整理工具開始探索。</p>}
 <p>繁中版涵蓋十個比較主題，實際顯示以目前證據為準；產品詳細頁提供繁中與英文版本，尚未完成翻譯的更新會在頁面上標示。<Link href="/">前往英文版瀏覽全部主題</Link>。<Link href="/zh-hant/discover">依需求搜尋已查核的軟體 →</Link></p></section></div>;
}
