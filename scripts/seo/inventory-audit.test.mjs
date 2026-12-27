import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditInventory, linkGraph, parsePage, parseSitemap, partnerOf, robotsAllows, toPath } from './inventory-audit.mjs';

const origin = 'https://toolelse.com';
const inventory = JSON.parse(readFileSync(new URL('./frozen-inventory.json', import.meta.url), 'utf8'));
const robots = `User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
const frozenPaths = ['/', '/zh-hant', '/escape/a', '/zh-hant/escape/a'];

function html(path, { links = [], canonical = origin + path, extraHead = '', nav = '' } = {}) {
  const zh = path.startsWith('/zh-hant'), en = zh ? partnerOf(path) : path, cn = zh ? path : partnerOf(path);
  return `<html lang="${zh ? 'zh-Hant' : 'en'}"><head><link rel="canonical" href="${canonical}"/>`
    + `<link rel="alternate" hrefLang="en" href="${origin + en}"/><link rel="alternate" hrefLang="zh-Hant" href="${origin + cn}"/>${extraHead}</head>`
    + `<body><header>${nav}<a href="${partnerOf(path)}" hrefLang="x">switch</a></header><main><h1>t</h1>${links.map(l => `<a class="x" href="${l}">l</a>`).join('')}</main>`
    + `<script>self.x='<a href="/software/only-in-script">'</script><!-- <a href="/commented">--></body></html>`;
}
const sitemapOf = paths => parseSitemap('<urlset>' + paths.map(p => {
  const en = p.startsWith('/zh-hant') ? partnerOf(p) : p;
  return `<url><loc>${origin + p}</loc><xhtml:link rel="alternate" hreflang="en" href="${origin + en}"/><xhtml:link rel="alternate" hreflang="zh-Hant" href="${origin + partnerOf(en)}"/></url>`;
}).join('') + '</urlset>');
const links = { '/': ['/escape/a'], '/zh-hant': ['/zh-hant/escape/a'] };
function site(overrides = {}) {
  return frozenPaths.map(path => parsePage(path, { status: 200, html: html(path, { links: links[path] }), ...overrides[path] }));
}
const audit = (overrides, extra = {}) => auditInventory({ frozenPaths, sitemap: sitemapOf(frozenPaths), robots, pages: site(overrides), ...extra });
const checks = result => result.failures.map(f => f.path + ' ' + f.check);

test('frozen inventory has 96 unique, fully paired paths and the fixed cohorts', () => {
  assert.equal(new Set(inventory.paths).size, 96);
  for (const path of inventory.paths) assert.ok(inventory.paths.includes(partnerOf(path)), path);
  assert.equal(inventory.treatment.length, 8);
  assert.equal(inventory.comparison.length, 4);
  for (const path of [...inventory.treatment, ...inventory.comparison]) assert.ok(inventory.paths.includes(path), path);
  for (const path of inventory.excluded) assert.ok(!inventory.paths.includes(path), path);
});

test('a healthy site passes', () => assert.deepEqual(audit().failures, []));

test('page links come from raw anchors, split by language and location', () => {
  const page = parsePage('/escape/a', { status: 200, html: html('/escape/a', { nav: '<a href="/">home</a>', links: ['/software/b', '/software/b?x=1', 'https://example.org/c', '#top'] }) });
  assert.deepEqual(page.links, ['/', '/software/b']);
  assert.deepEqual(page.contextualLinks, ['/software/b']);
  assert.deepEqual(page.languageLinks, ['/zh-hant/escape/a']);
  assert.equal(toPath('https://toolelse.com.evil.example/'), null);
});

test('status, noindex, canonical, lang and heading faults are each reported', () => {
  const page = options => ({ status: 200, html: html('/escape/a', options) });
  const cases = {
    status: { status: 404, html: '' },
    noindex: page({ extraHead: '<meta name="robots" content="noindex, follow"/>' }),
    canonical: page({ canonical: origin + '/escape/other' }),
    lang: { status: 200, html: html('/escape/a').replace('lang="en"', 'lang="zh-Hant"') },
    h1: { status: 200, html: html('/escape/a').replace('<h1>t</h1>', '') },
  };
  for (const [check, override] of Object.entries(cases)) assert.ok(checks(audit({ '/escape/a': override })).includes('/escape/a ' + check), check);
  assert.ok(checks(audit({ '/escape/a': { ...page(), robotsHeader: 'noindex' } })).includes('/escape/a noindex'));
});

test('hreflang must target the real partner, both ways, and match the sitemap', () => {
  const wrong = { status: 200, html: html('/zh-hant/escape/a').replaceAll(`href="${origin}/escape/a"`, `href="${origin}/escape/b"`) };
  const found = checks(audit({ '/zh-hant/escape/a': wrong }));
  for (const expected of ['/zh-hant/escape/a hreflang', '/escape/a hreflang-reciprocal', '/zh-hant/escape/a hreflang-sitemap']) assert.ok(found.includes(expected), expected);
});

test('missing, duplicate and unexpected sitemap entries are reported', () => {
  const sitemap = sitemapOf(['/', '/', '/zh-hant', '/escape/a', '/escape/new']);
  const found = checks(audit({}, { sitemap }));
  for (const expected of ['/ sitemap-duplicate', '/zh-hant/escape/a sitemap-missing', '/escape/new sitemap-unexpected']) assert.ok(found.includes(expected), expected);
});

test('orphans, depth and network errors are never reported as passes', () => {
  const orphan = audit({ '/': { status: 200, html: html('/') } });
  assert.deepEqual(checks(orphan), ['/escape/a unreachable', '/escape/a orphan']);
  assert.equal(linkGraph(site()).get('/escape/a').depth, 1);
  const pages = site().map(p => p.path === '/escape/a' ? { path: p.path, error: 'timeout', links: [], contextualLinks: [] } : p);
  assert.ok(checks(auditInventory({ frozenPaths, sitemap: sitemapOf(frozenPaths), robots, pages })).includes('/escape/a fetch'));
});

test('robots rules use the wildcard group and longest match', () => {
  assert.equal(robotsAllows(robots, '/software/a'), true);
  assert.equal(robotsAllows(robots, '/api/health'), false);
  assert.equal(robotsAllows('User-agent: other\nDisallow: /\n\nUser-agent: *\nDisallow: /x\nAllow: /x/y', '/x/y/z'), true);
  assert.ok(checks(audit({}, { robots: 'User-agent: *\nDisallow: /' })).includes('/escape/a robots'));
});

test('excluded pages must stay noindex and out of the sitemap', () => {
  const page = robotsMeta => ({ path: '/privacy', status: 200, robotsMeta });
  assert.deepEqual(audit({}, { excluded: [page('noindex, follow')] }).failures, []);
  assert.deepEqual(checks(audit({}, { excluded: [page('index, follow')] })), ['/privacy excluded-indexable']);
});
