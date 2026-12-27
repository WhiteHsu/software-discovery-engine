// Pure analysis for the frozen published inventory. No network access here.
export const production = 'https://toolelse.com';

const decode = value => value.replaceAll('&quot;', '"').replaceAll('&#x27;', "'")
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const attributes = tag => Object.fromEntries(
  [...tag.matchAll(/([^\s=<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    .map(([, name, double, single]) => [name.toLowerCase(), decode(double ?? single)]),
);
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(m => attributes(m[0]));
const blocksIndexing = value => /\b(?:noindex|none)\b/i.test(value ?? '');

export const isChinese = path => path === '/zh-hant' || path.startsWith('/zh-hant/');
export const partnerOf = path => path === '/' ? '/zh-hant'
  : path === '/zh-hant' ? '/' : isChinese(path) ? path.slice('/zh-hant'.length) : '/zh-hant' + path;

// Same-origin URL to path. The homepage may be published with or without its slash.
export function toPath(href, base = production + '/') {
  try {
    const url = new URL(href, base);
    return url.origin === production && !url.search ? url.pathname : null;
  } catch { return null; }
}
const alternateMap = entries => Object.fromEntries(entries.map(([lang, href]) => [lang, toPath(href) ?? href]));

export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => {
    const loc = decode(entry.match(/<loc>([\s\S]*?)<\/loc>/)?.[1].trim() ?? '');
    return {
      path: toPath(loc) ?? loc,
      alternates: alternateMap(tags(entry, 'xhtml:link').map(link => [link.hreflang, link.href])),
    };
  });
}

export function parsePage(path, { status, location = null, robotsHeader = null, html }) {
  // Serialized framework data and comments are not links a crawler can follow.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, '');
  const main = markup.match(/<main\b[\s\S]*<\/main>/i)?.[0] ?? '';
  const links = tags(markup, 'link');
  const targets = source => {
    const found = { sameLanguage: new Set(), languageSwitch: new Set() };
    for (const anchor of tags(source, 'a')) {
      const target = anchor.href && toPath(anchor.href, production + path);
      if (!target || target === path) continue;
      found[isChinese(target) === isChinese(path) ? 'sameLanguage' : 'languageSwitch'].add(target);
    }
    return found;
  };
  const all = targets(markup);
  return {
    path, status, location, robotsHeader,
    robotsMeta: tags(markup, 'meta').filter(m => /^(robots|googlebot)$/i.test(m.name ?? '')).map(m => m.content).join(', ') || null,
    canonical: links.filter(l => l.rel === 'canonical').map(l => l.href),
    alternates: alternateMap(links.filter(l => l.hreflang).map(l => [l.hreflang, l.href])),
    alternateHrefs: links.filter(l => l.hreflang).map(l => l.href),
    lang: tags(markup, 'html')[0]?.lang ?? null,
    h1: tags(markup, 'h1').length,
    links: [...all.sameLanguage].sort(),
    contextualLinks: [...targets(main).sameLanguage].sort(),
    languageLinks: [...all.languageSwitch].sort(),
  };
}

// Longest matching rule of the wildcard group wins; Allow wins ties.
export function robotsAllows(robots, path) {
  let agents = [], inRules = false, best = { length: -1, allow: true };
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = line.split('#', 1)[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      if (inRules) { agents = []; inRules = false; }
      agents.push(value);
    } else if (/^(dis)?allow$/i.test(key)) {
      inRules = true;
      if (!agents.includes('*') || !value) continue;
      const allow = /^allow$/i.test(key);
      const pattern = new RegExp('^' + value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*'));
      if (pattern.test(path) && (value.length > best.length || (value.length === best.length && allow))) best = { length: value.length, allow };
    }
  }
  return best.allow;
}

export function linkGraph(pages) {
  const byPath = new Map(pages.map(page => [page.path, page]));
  const depth = new Map();
  for (const home of ['/', '/zh-hant']) {
    const queue = byPath.has(home) ? [home] : [];
    if (queue.length) depth.set(home, 0);
    for (let path; (path = queue.shift());) {
      for (const target of byPath.get(path).links) {
        if (!byPath.has(target) || depth.has(target)) continue;
        depth.set(target, depth.get(path) + 1);
        queue.push(target);
      }
    }
  }
  const incoming = (path, field) => pages.filter(page => page.path !== path && page[field].includes(path)).map(page => page.path);
  return new Map(pages.map(({ path }) => [path, {
    depth: depth.get(path) ?? null,
    incoming: incoming(path, 'links'),
    incomingContextual: incoming(path, 'contextualLinks'),
  }]));
}

const sameEntries = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

export function auditInventory({ frozenPaths, sitemap, robots, pages, excluded = [] }) {
  const failures = [];
  const fail = (path, check, detail) => failures.push({ path, check, detail: String(detail) });
  const byPath = new Map(pages.map(page => [page.path, page]));
  const listed = sitemap.map(entry => entry.path);
  const sitemapByPath = new Map(sitemap.map(entry => [entry.path, entry]));

  for (const path of new Set(listed.filter((p, i) => listed.indexOf(p) !== i))) fail(path, 'sitemap-duplicate', 'listed more than once');
  for (const path of frozenPaths) if (!sitemapByPath.has(path)) fail(path, 'sitemap-missing', 'frozen path not in sitemap');
  for (const path of new Set(listed)) if (!frozenPaths.includes(path)) fail(path, 'sitemap-unexpected', 'not in frozen inventory');
  if (robotsAllows(robots, '/api/health')) fail('/api/', 'robots', 'API paths are crawlable');
  if (!robots.split(/\r?\n/).some(line => line.trim().toLowerCase() === `sitemap: ${production}/sitemap.xml`)) fail('/robots.txt', 'robots', 'missing sitemap declaration');

  const graph = linkGraph(pages);
  for (const path of frozenPaths) {
    const page = byPath.get(path);
    if (!page || page.error) { fail(path, 'fetch', page?.error ?? 'no observation'); continue; }
    if (page.status !== 200) { fail(path, 'status', `${page.status}${page.location ? ' -> ' + page.location : ''}`); continue; }
    if (!robotsAllows(robots, path)) fail(path, 'robots', 'blocked by robots.txt');
    if (blocksIndexing(page.robotsHeader) || blocksIndexing(page.robotsMeta)) fail(path, 'noindex', page.robotsHeader ?? page.robotsMeta);
    const canonical = production + (path === '/' ? '' : path);
    if (page.canonical.length !== 1 || page.canonical[0].replace(/\/$/, '') !== canonical) fail(path, 'canonical', page.canonical.join(', ') || 'missing');
    if (page.lang !== (isChinese(path) ? 'zh-Hant' : 'en')) fail(path, 'lang', page.lang);
    if (page.h1 !== 1) fail(path, 'h1', page.h1);

    const partner = partnerOf(path);
    const expected = isChinese(path) ? { en: partner, 'zh-Hant': path } : { en: path, 'zh-Hant': partner };
    if (!sameEntries(page.alternates, expected)) fail(path, 'hreflang', JSON.stringify(page.alternates));
    if (page.alternateHrefs.some(href => !href.startsWith('https://'))) fail(path, 'hreflang-relative', page.alternateHrefs.join(', '));
    if (!sameEntries(byPath.get(partner)?.alternates ?? {}, expected)) fail(path, 'hreflang-reciprocal', partner);
    if (!sameEntries(sitemapByPath.get(path)?.alternates ?? {}, page.alternates)) fail(path, 'hreflang-sitemap', JSON.stringify(sitemapByPath.get(path)?.alternates));

    if (graph.get(path).depth === null) fail(path, 'unreachable', 'no same-language path from its homepage');
    if (path !== '/' && path !== '/zh-hant' && !graph.get(path).incomingContextual.length) fail(path, 'orphan', 'no contextual same-language inbound link');
  }
  for (const page of excluded) {
    if (page.error) fail(page.path, 'excluded-fetch', page.error);
    else if (page.status === 200 && !blocksIndexing(page.robotsHeader) && !blocksIndexing(page.robotsMeta)) fail(page.path, 'excluded-indexable', 'missing noindex');
    else if (![200, 404].includes(page.status)) fail(page.path, 'excluded-status', page.status);
    if (sitemapByPath.has(page.path)) fail(page.path, 'excluded-in-sitemap', 'must not be published');
  }
  return { failures, graph };
}
