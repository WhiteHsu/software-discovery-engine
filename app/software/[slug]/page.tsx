import { productSourceTitle } from '@/lib/discovery/product-source-title';
import {productWorkflowCopy} from "@/lib/discovery/product-workflow-copy";
import {getChineseProduct} from '@/lib/i18n/server';
import {languageAlternates} from '@/lib/i18n/pilot';
import DiscoveryBreadcrumb from "@/components/DiscoveryBreadcrumb";
import {indexableProduct,productData,jsonLd,isoDate} from "@/lib/discovery/structured-data";
import {requestSeo} from "@/lib/discovery/seo-server";
import DiscoveryTracker from '@/components/DiscoveryTracker';
import {pageTrackingEnabled} from '@/lib/analytics/page-tracking';
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, localPreview } from "@/lib/discovery/products";
import { claimValue, latestVerification, safeUrl, supported, type Claim } from "@/lib/discovery/model";
import {reviewedPrivacyOperation,privacyClaimForDisplay} from "@/lib/discovery/privacy-route";
import styles from "./product.module.css";

const noteProductCopy = {
  affine: {
    description: "A desktop workspace for building documents, databases, and whiteboards together. Use a local workspace for personal work, and plan how to export it before relying on attachments or links.",
    heading: "Check your export before moving an AFFiNE workspace",
    guidance: "Export a sample page that uses the blocks and files you rely on. Open the Markdown and check its task states, tables, attachments, and relative links before moving a larger workspace.",
  },
  obsidian: {
    description: "A local Markdown vault for keeping notes as files you can inspect and edit. Start with a folder of notes and check how its links and attachments behave before changing editors.",
    heading: "Try your Markdown folder as an Obsidian vault",
    guidance: "Open a small folder as a vault. Follow a note-to-note link and open an attached file. If you plan to move on from Obsidian later, repeat those checks in the destination app.",
  },
};

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug}=await params;
  const p=await getProduct(slug);
  const seo=await requestSeo();
  return {title:p?.name ?? "Product not found",description:p?.description ?? undefined,
    metadataBase:new URL(seo.origin),
    alternates:{canonical:`/software/${slug}`,...(await getChineseProduct(slug)?{languages:languageAlternates(`/software/${slug}`)}:{})},
    robots:{index:seo.indexable && !!p && indexableProduct(p) && !localPreview(),follow:seo.indexable && !!p && indexableProduct(p) && !localPreview()}};
}
function date(d:string|null) { return d && Number.isFinite(Date.parse(d)) ? new Date(d).toISOString().slice(0,10) : "Unknown"; }
function Evidence({claim}:{claim:Claim}) {
  const state=supported(claim)?claim.verificationStatus:"unknown";
  return <div className={styles.evidence}><span className={styles.badge}>{state}</span><span>{state==="unknown"?"Verification date unknown":<>Checked <time dateTime={isoDate(claim.lastVerifiedAt)??undefined}>{date(claim.lastVerifiedAt)}</time></>}</span>
    {claim.sources.map((s,i)=>safeUrl(s.url)?<a key={i} href={safeUrl(s.url)!} target="_blank" rel="noopener noreferrer">{productSourceTitle(s, 'en')} ↗</a>:null)}
  </div>;
}
function Claims({items,empty,showDescriptions=true}:{items:Claim[];empty:string;showDescriptions?:boolean}) {
  return items.length?<ul className={styles.claims}>{items.map(c=><li key={c.slug+(c.relationshipType??"")}><strong>{c.name}</strong>{c.relationshipType&&<p>Relationship: {c.relationshipType}</p>}{showDescriptions&&c.description&&<p>{c.description}</p>}<Evidence claim={c}/></li>)}</ul>:<p className={styles.muted}>{empty}</p>;
}
export default async function Product({params}:Props) {
  const {slug}=await params; const p=await getProduct(slug); if(!p)notFound();
  const seo=await requestSeo();
  const preview=localPreview(); const url=safeUrl(p.websiteUrl);
  const workflowCopy = !preview && p.status === "published" ? productWorkflowCopy(slug, "en") : undefined;
  const attribute=(slug:string)=>p.attributes.find(c=>c.slug===slug);
  const noteCopy = !preview && (slug === "affine" || slug === "obsidian") ? noteProductCopy[slug] : undefined;
  const portability = noteCopy ? attribute("personal-note-portability-scope") : undefined;
  const reviewedPortability = portability?.verificationStatus === "verified" && supported(portability) ? portability : undefined;
  const pricing=attribute("pricing-model"),platforms=attribute("supported-platforms"),tradeoffs=attribute("trade-off-summary");
  const facts=p.attributes.filter(c=>c !== reviewedPortability && !["pricing-model","supported-platforms","trade-off-summary"].includes(c.slug));
  const privacyOperation=reviewedPrivacyOperation(p);
  const positive=facts.filter(c=>c.slug!=="privacy-friendly"&&supported(c)&&c.verificationStatus==="verified"&&c.value===true);
  const audiences=p.audiences.filter(supported),problems=p.problems.filter(supported),anchors=p.anchors.filter(supported);
  return <article className={styles.page}>
    <DiscoveryBreadcrumb name={p.name}/>
    {seo.indexable&&!preview&&indexableProduct(p)&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(productData(seo.origin,p))}}/>}
    <DiscoveryTracker enabled={!preview&&p.status==="published"&&pageTrackingEnabled()} surface="product" slug={slug} officialUrl={url} />
    {preview&&<aside className={styles.preview}>Local draft preview · Publication has not been approved.</aside>}
    <header className={styles.hero}><p className="eyebrow">Software worth a closer look</p><h1>{p.name}</h1><p className={styles.positioning}>{workflowCopy?.description??noteCopy?.description??p.description??"Product positioning has not been reviewed yet."}</p>
      <div className={styles.actions}>{url?<a className={styles.cta} href={url} data-discovery-outbound target="_blank" rel="noopener noreferrer">Visit {p.name} ↗</a>:<span>Official website unknown</span>}<span className={styles.muted}>Latest claim check: <time dateTime={isoDate(latestVerification(p))??undefined}>{date(latestVerification(p))}</time></span></div>
    </header>
    {workflowCopy && <section className={styles.section}>
      <h2>{workflowCopy.heading}</h2>
      <p>{workflowCopy.guidance}</p>
      {tradeoffs && supported(tradeoffs) && <><p>{claimValue(tradeoffs)}</p><Evidence claim={tradeoffs}/></>}
    </section>}
    {noteCopy && <section className={styles.section}>
      <h2>{noteCopy.heading}</h2>
      <p>{noteCopy.guidance}</p>
      {reviewedPortability && <>
        <h3>What the Windows sample showed</h3>
        <p>{claimValue(reviewedPortability)}</p>
        <Evidence claim={reviewedPortability}/>
      </>}
    </section>}
    <section className={styles.section}><h2>Why it’s worth discovering</h2>{!noteCopy&&!workflowCopy&&<p>Start with the supported features below, then compare the limits with your workflow.</p>}<Claims items={positive} empty="No positive verified feature claims are available yet." showDescriptions={!noteCopy&&!workflowCopy}/></section>
    <div className={styles.columns}><section className={styles.section}><h2>Best for</h2><p className={styles.muted}>Audience fits are editorial judgments. “Likely” describes a potential fit.</p><Claims items={audiences} empty="Suitable audiences have not been established."/></section>
    <section className={styles.section}><h2>Consider it if…</h2><p className={styles.muted}>These are problems worth comparing against your needs, not guaranteed outcomes.</p><Claims items={problems} empty="No evidence-backed problem fits have been established."/></section></div>
    <div className={styles.columns}>{[["Platforms",platforms],["Pricing",pricing]].map(([title,c])=>{
      const claim=c as Claim|undefined;
      const usable=claim&&supported(claim)&&(title!=="Pricing"||claim.verificationStatus==="verified");
      return <section className={styles.section} key={title as string}><h2>{title as string}</h2><p>{usable?claimValue(claim):"Unknown — not verified."}</p>{claim&&<Evidence claim={claim}/>}<p className={styles.muted}>{title==="Pricing"?"Check the official source for current regional prices and plan limits.":"Platform availability does not imply feature parity."}</p></section>;
    })}</div>
    {(!workflowCopy || !tradeoffs || !supported(tradeoffs)) && <section className={styles.section}><h2>Skip it if… / Trade-offs</h2><p>Compare these limits before deciding:</p><p>{tradeoffs?claimValue(tradeoffs):"Unknown — meaningful trade-offs have not been documented."}</p>{tradeoffs&&<Evidence claim={tradeoffs}/>}</section>}
    <section className={styles.section}><h2>Attribute details</h2><p className={styles.muted}>Unknown means unconfirmed. “No” appears only for a supported explicit negative claim.</p><div className={styles.facts}>{facts.map(c=><div className={styles.fact} key={c.slug}><h3>{c.name}</h3><p>{c.slug==="privacy-friendly"?(privacyOperation?"Verified only for the reviewed local operation":"Not verified for a reviewed local operation."):claimValue(c)}</p>{c.slug==="privacy-friendly"&&privacyOperation&&<p>{privacyOperation}</p>}{c.description&&((!noteCopy&&!workflowCopy)||typeof c.value!=="boolean")&&<p className={styles.muted}>Attribute meaning: {c.description}</p>}<Evidence claim={privacyClaimForDisplay(p,c)}/></div>)}</div></section>
    <section className={styles.section}><h2>Mainstream software to compare</h2><p className={styles.muted}>These graph relationships describe alternatives or complements, not full replacement guarantees.</p><Claims items={anchors} empty="No supported mainstream comparison is available."/></section>
    <section className={styles.section}><h2>Related Escape Routes</h2>{p.routes.length?<ul className={styles.claims}>{p.routes.map(r=><li key={r.slug}><strong><Link href={`/escape/${r.slug}`}>{r.name}</Link></strong>{!noteCopy&&!workflowCopy&&<p className={styles.muted}>{preview?"Draft route · not approved for publication.":r.description}</p>}</li>)}</ul>:<p className={styles.muted}>No approved related Escape Routes are available.</p>}</section>
    <footer className={styles.footer}>Source checks are scoped to individual claims. They do not imply hands-on testing of every feature.{url&&<a href={url} data-discovery-outbound target="_blank" rel="noopener noreferrer">Explore {p.name} on its official website ↗</a>}</footer>
  </article>;
}
