import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apiExcluded, auditInventory, headerBlocksIndexing, linkGraph, parsePage, parseSitemap, partnerOf, robotsAllows, toPath } from './inventory-audit.mjs';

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
const urlset = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
const sitemapOf = paths => parseSitemap(urlset + paths.map(p => {
  const en = p.startsWith('/zh-hant') ? partnerOf(p) : p;
  return `<url><loc>${origin + p}</loc><xhtml:link rel="alternate" hreflang="en" href="${origin + en}"/><xhtml:link rel="alternate" hreflang="zh-Hant" href="${origin + partnerOf(en)}"/></url>`;
}).join('') + '</urlset>');
const links = { '/': ['/escape/a'], '/zh-hant': ['/zh-hant/escape/a'] };
function site(overrides = {}) {
  return frozenPaths.map(path => parsePage(path, { status: 200, contentType: 'text/html; charset=utf-8', html: html(path, { links: links[path] }), ...overrides[path] }));
}
const audit = (overrides, extra = {}) => auditInventory({ frozenPaths, sitemap: sitemapOf(frozenPaths), robots, pages: site(overrides), ...extra });
const checks = result => result.failures.map(f => f.path + ' ' + f.check);

test('frozen inventory has 96 unique, fully paired paths and the fixed cohorts', () => {
  assert.equal(new Set(inventory.paths).size, 96);
  for (const path of inventory.paths) assert.ok(inventory.paths.includes(partnerOf(path)), path);
  const pairs = slugs => slugs.flatMap(slug => ['/escape/' + slug, '/zh-hant/escape/' + slug]);
  assert.deepEqual(inventory.treatment, pairs(['notion-to-obsidian-or-joplin', 'notion-export-html-vs-markdown', 'notion-export-missing-attachments-broken-links', 'offline-notion-alternatives']));
  assert.deepEqual(inventory.comparison, pairs(['grammarly-alternatives-without-a-subscription', 'photoshop-alternatives-without-a-subscription']));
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

test('hreflang must target the real partner, both ways', () => {
  const wrong = { status: 200, html: html('/zh-hant/escape/a').replaceAll(`href="${origin}/escape/a"`, `href="${origin}/escape/b"`) };
  const found = checks(audit({ '/zh-hant/escape/a': wrong }));
  for (const expected of ['/zh-hant/escape/a hreflang', '/escape/a hreflang-reciprocal']) assert.ok(found.includes(expected), expected);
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
  const page = robotsMeta => ({ path: '/privacy', status: 200, contentType: 'text/html', robotsMeta });
  assert.deepEqual(audit({}, { excluded: [page('noindex, follow')] }).failures, []);
  for (const open of [page('index, follow'), page('index, follow, max-image-preview:none'), { ...page('noindex'), contentType: 'text/plain' }]) {
    assert.deepEqual(checks(audit({}, { excluded: [open] })), ['/privacy excluded-indexable']);
  }
});

test('alternates need rel=alternate, absolute URLs and no conflicting duplicate', () => {
  const bad = {
    rel: html('/escape/a').replaceAll('rel="alternate"', 'rel="stylesheet"'),
    conflict: html('/escape/a', { extraHead: `<link rel="alternate" hreflang="en" href="${origin}/escape/b"/>` }),
    relative: html('/escape/a').replace(`hrefLang="en" href="${origin}/escape/a"`, 'hrefLang="en" href="/escape/a"'),
  };
  for (const [name, body] of Object.entries(bad)) assert.ok(checks(audit({ '/escape/a': { status: 200, html: body } })).includes('/escape/a hreflang'), name);
});

test('sitemap entries must be exact absolute URLs and alternates need rel', () => {
  for (const loc of ['/escape/a', origin + '/escape/a#part', origin + '/escape/a?x=1', 'http://toolelse.com/escape/a']) {
    const sitemap = sitemapOf(frozenPaths);
    const entry = sitemap.find(e => e.path === '/escape/a');
    Object.assign(entry, { loc, path: parseSitemap(`${urlset}<url><loc>${loc}</loc></url></urlset>`)[0].path });
    assert.deepEqual(checks(audit({}, { sitemap })), [loc + ' sitemap-invalid', '/escape/a sitemap-missing'], loc);
  }
  const noRel = parseSitemap(`${urlset}<url><loc>${origin}/escape/a</loc><xhtml:link hreflang="en" href="${origin}/escape/a"/></url></urlset>`);
  assert.deepEqual(noRel[0].alternates, []);
  assert.throws(() => parseSitemap('not a sitemap'));
  const complete = `${urlset}<url><loc>${origin}/escape/a</loc></url></urlset>`;
  assert.equal(parseSitemap(complete).length, 1);
  assert.throws(() => parseSitemap(complete.replace('</urlset>', '')), /incomplete/);
  assert.throws(() => parseSitemap(complete.replace('http://www.w3.org/1999/xhtml', 'urn:wrong')), /namespace/);
});

test('Googlebot-specific blocks and partial API exclusions are caught', () => {
  assert.ok(checks(audit({}, { robots: robots + '\nUser-agent: Googlebot\nDisallow: /escape/\nDisallow: /api/\n' })).includes('/escape/a robots'));
  assert.ok(checks(audit({}, { robots: robots.replace('Disallow: /api/', 'Disallow: /api/health') })).includes('/api/ robots'));
  assert.equal(apiExcluded(robots, 'googlebot'), true);
  assert.deepEqual(audit({}, { robots: robots + 'Allow: /software/*\n' }).failures, []);
  for (const rule of ['Allow: /api/discover/', 'Allow: /*/discover']) assert.deepEqual([...new Set(checks(audit({}, { robots: robots.replace('Disallow: /api/', 'Disallow: /api/\n' + rule) })))], ['/api/ robots'], rule);
});

test('unquoted attributes and raw-text elements are parsed like a browser', () => {
  assert.ok(checks(audit({ '/escape/a': { status: 200, html: html('/escape/a', { extraHead: '<meta name=robots content=noindex>' }) } })).includes('/escape/a noindex'));
  const page = parsePage('/escape/a', { status: 200, html: '<main><textarea><a href="/fake">t</a></textarea><a title="a > b" href=/real>r</a></main>' });
  assert.deepEqual(page.contextualLinks, ['/real']);
  const inAttribute = { status: 200, html: html('/').replace('</main>', `<div data-html='<a href="/escape/a">x</a>'></div><template><a href="/escape/a">x</a></template></main>`) };
  assert.deepEqual(checks(audit({ '/': inAttribute })), ['/escape/a unreachable', '/escape/a orphan']);
});

test('canonical must match exactly except for the homepage slash', () => {
  assert.ok(checks(audit({ '/escape/a': { status: 200, html: html('/escape/a', { canonical: origin + '/escape/a/' }) } })).includes('/escape/a canonical'));
  assert.deepEqual(audit({ '/': { status: 200, html: html('/', { canonical: origin, links: links['/'] }) } }).failures, []);
});

test('an unreadable sitemap or robots.txt is reported as unverified while pages are still audited', () => {
  const result = auditInventory({ frozenPaths, sitemap: null, robots: null, pages: site({ '/escape/a': { status: 404, html: '' } }) });
  for (const expected of ['/sitemap.xml unverified', '/robots.txt unverified', '/escape/a status']) assert.ok(checks(result).includes(expected), expected);
});

test('the runner keeps observing pages and exits non-zero when every request fails', async () => {
  const { fetch } = globalThis, { exitCode } = process, { log } = console;
  globalThis.fetch = async () => new Response('down', { status: 503 });
  console.log = () => {};
  try {
    const { runInventoryAudit } = await import('./run-inventory-audit.mjs');
    const report = await runInventoryAudit(undefined, [{ path: '/', check: 'smoke', detail: 'down' }]);
    assert.equal(report.pages.length, 96);
    assert.equal(report.failures.filter(f => f.check === 'status').length, 96);
    assert.ok(report.failures.some(f => f.check === 'smoke'));
    assert.equal(process.exitCode, 1);
  } finally { Object.assign(globalThis, { fetch }); console.log = log; process.exitCode = exitCode; }
});

test('a page served as another content type fails', () => {
  assert.deepEqual(checks(audit({ '/escape/a': { contentType: 'text/plain' } })), ['/escape/a content-type']);
});

test('X-Robots-Tag scope decides whether Google is blocked', () => {
  for (const [header, expected] of [
    [null, 'no'], ['noindex', 'yes'], ['nofollow, none', 'yes'], ['googlebot: noindex', 'yes'], ['googlebot: nofollow, noindex', 'yes'],
    ['bingbot: noindex', 'no'], ['bingbot: nofollow, noindex', 'ambiguous'], ['max-snippet: 20, noindex', 'yes'], ['index, follow', 'no'],
  ]) assert.equal(headerBlocksIndexing(header), expected, header);
  const privacy = robotsHeader => ({ path: '/privacy', status: 200, contentType: 'text/html', robotsMeta: null, robotsHeader });
  assert.deepEqual(checks(audit({}, { excluded: [privacy('bingbot: noindex')] })), ['/privacy excluded-indexable']);
  assert.deepEqual(checks(audit({}, { excluded: [privacy('noindex')] })), []);
  assert.ok(checks(audit({ '/escape/a': { robotsHeader: 'bingbot: nofollow, noindex' } })).includes('/escape/a noindex'));
});

test('an unparseable sitemap is a recorded failure, not a crash', async () => {
  const { fetch } = globalThis, { exitCode } = process, { log } = console;
  globalThis.fetch = async url => String(url).endsWith('/sitemap.xml')
    ? new Response('<html>error</html>', { headers: { 'content-type': 'application/xml' } })
    : new Response(html('/'), { headers: { 'content-type': 'text/html' } });
  console.log = () => {};
  try {
    const { runInventoryAudit } = await import('./run-inventory-audit.mjs');
    const report = await runInventoryAudit();
    assert.equal(report.pages.length, 96);
    for (const path of ['/sitemap.xml', '/robots.txt']) assert.ok(report.failures.some(f => f.path === path && f.check === 'unverified'), path);
    assert.equal(process.exitCode, 1);
  } finally { Object.assign(globalThis, { fetch }); console.log = log; process.exitCode = exitCode; }
});

test('language links in the body do not count, and only <a> elements are links', () => {
  const moved = html('/escape/a').replace(/<link rel="alternate"[^>]*>/g, '').replace('<main>', `<main><link rel="alternate" hreflang="en" href="${origin}/escape/a"/><link rel="alternate" hreflang="zh-Hant" href="${origin}/zh-hant/escape/a"/>`);
  const found = checks(audit({ '/escape/a': { html: moved, status: 200 } }));
  for (const expected of ['/escape/a hreflang', '/zh-hant/escape/a hreflang-reciprocal']) assert.ok(found.includes(expected), expected);
  const fake = html('/').replace('</main>', '<anchor href="/escape/a">x</anchor></main>');
  assert.deepEqual(checks(audit({ '/': { status: 200, html: fake } })), ['/escape/a unreachable', '/escape/a orphan']);
});
