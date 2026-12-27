// Pure analysis for the frozen published inventory. No network access here.
export const production = 'https://toolelse.com';

const named = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' };
const decode = value => value.replace(/&(?:#x([\da-f]+)|#(\d+)|(quot|apos|lt|gt|amp));/gi, (_, hex, decimal, name) =>
  name ? named[name.toLowerCase()] : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal)));
// Quoted, unquoted and valueless attributes. The first occurrence wins, as in browsers.
function attributes(source) {
  const found = {};
  for (const [, name, double, single, bare] of source.matchAll(/([^\s=<>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    found[name.toLowerCase()] ??= decode(double ?? single ?? bare ?? '');
  }
  return found;
}
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}(?=[\\s/>])((?:"[^"]*"|'[^']*'|[^>"'])*)>`, 'gi'))].map(m => attributes(m[1]));
const hasToken = (value, token) => (value ?? '').toLowerCase().split(/\s+/).includes(token);
const isAlternate = link => hasToken(link.rel, 'alternate') && 'hreflang' in link;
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
// Entries stay a list of raw values so duplicates, conflicts and relative URLs remain visible.
const alternateEntries = links => links.filter(isAlternate).map(link => [link.hreflang, link.href ?? '']);
const expectedAlternates = path => {
  const english = isChinese(path) ? partnerOf(path) : path;
  return [['en', english], ['zh-Hant', partnerOf(english)]];
};
// The homepage is the same URL with or without its slash. Every other URL must match exactly.
const sameUrl = (href, path) => href === production + path || (path === '/' && href === production);
const alternatesMatch = (entries, path) => {
  const expected = expectedAlternates(path);
  return entries.length === expected.length && expected.every(([lang, target]) => entries.some(([l, href]) => l === lang && sameUrl(href, target)));
};

export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => {
    const loc = decode(entry.match(/<loc>([\s\S]*?)<\/loc>/)?.[1].trim() ?? '');
    const absolute = loc.startsWith(production + '/') || loc === production;
    return { loc, path: (absolute && toPath(loc)) || loc, alternates: alternateEntries(tags(entry, 'xhtml:link')) };
  });
}

export function parsePage(path, { status, location = null, robotsHeader = null, html }) {
  // Serialized framework data and comments are not links a crawler can follow.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template|textarea|title|iframe)\b[\s\S]*?<\/\1>/gi, '');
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
    canonical: links.filter(l => hasToken(l.rel, 'canonical')).map(l => l.href ?? ''),
    alternates: alternateEntries(links),
    lang: tags(markup, 'html')[0]?.lang ?? null,
    h1: tags(markup, 'h1').length,
    links: [...all.sameLanguage].sort(),
    contextualLinks: [...targets(main).sameLanguage].sort(),
    languageLinks: [...all.languageSwitch].sort(),
  };
}

// Google uses the group naming its crawler, otherwise the wildcard group.
// Within it the longest matching rule wins, and Allow wins ties.
export function robotsAllows(robots, path, agent = 'googlebot') {
  const groups = [];
  let group = null, inRules = true;
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = line.split('#', 1)[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      if (inRules) { groups.push(group = { agents: [], rules: [] }); inRules = false; }
      group.agents.push(value.toLowerCase());
    } else if (/^(dis)?allow$/i.test(key) && group) {
      inRules = true;
      if (value) group.rules.push({ allow: /^allow$/i.test(key), value });
    }
  }
  const specific = groups.filter(g => g.agents.includes(agent));
  const rules = (specific.length ? specific : groups.filter(g => g.agents.includes('*'))).flatMap(g => g.rules);
  let best = { length: -1, allow: true };
  for (const { allow, value } of rules) {
    const pattern = new RegExp('^' + value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replace(/\$(?!$)/g, '\\$'));
    if (pattern.test(path) && (value.length > best.length || (value.length === best.length && allow))) best = { length: value.length, allow };
  }
  return best.allow;
}
const crawlers = ['googlebot', '*'];
// One made-up path proves the whole prefix is blocked, not just today's endpoints.
const apiPaths = ['/api/', '/api/health', '/api/discover', '/api/events', '/api/events/v2', '/api/unlisted-audit-path'];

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

// `sitemap` or `robots` is null when it could not be read. That is a failure, and
// the checks depending on it are reported as unverified instead of being skipped silently.
export function auditInventory({ frozenPaths, sitemap, robots, pages, excluded = [] }) {
  const failures = [];
  const fail = (path, check, detail) => failures.push({ path, check, detail: String(detail) });
  const byPath = new Map(pages.map(page => [page.path, page]));
  const listed = (sitemap ?? []).map(entry => entry.path);
  const sitemapByPath = new Map((sitemap ?? []).map(entry => [entry.path, entry]));

  if (!sitemap) fail('/sitemap.xml', 'unverified', 'sitemap membership and sitemap language pairs were not checked');
  else {
    for (const path of new Set(listed.filter((p, i) => listed.indexOf(p) !== i))) fail(path, 'sitemap-duplicate', 'listed more than once');
    for (const path of frozenPaths) if (!sitemapByPath.has(path)) fail(path, 'sitemap-missing', 'frozen path not in sitemap');
    for (const path of new Set(listed)) if (!frozenPaths.includes(path)) fail(path, 'sitemap-unexpected', 'not in frozen inventory');
  }
  const blockedFor = path => crawlers.filter(agent => !robotsAllows(robots, path, agent));
  if (robots === null) fail('/robots.txt', 'unverified', 'crawl permissions were not checked');
  else {
    for (const path of apiPaths) if (blockedFor(path).length !== crawlers.length) fail(path, 'robots', 'API path is crawlable');
    if (!robots.split(/\r?\n/).some(line => line.trim().toLowerCase() === `sitemap: ${production}/sitemap.xml`)) fail('/robots.txt', 'robots', 'missing sitemap declaration');
  }

  const graph = linkGraph(pages);
  for (const path of frozenPaths) {
    const page = byPath.get(path);
    if (!page || page.error) { fail(path, 'fetch', page?.error ?? 'no observation'); continue; }
    if (page.status !== 200) { fail(path, 'status', `${page.status}${page.location ? ' -> ' + page.location : ''}`); continue; }
    if (robots !== null && blockedFor(path).length) fail(path, 'robots', 'blocked for ' + blockedFor(path).join(', '));
    if (blocksIndexing(page.robotsHeader) || blocksIndexing(page.robotsMeta)) fail(path, 'noindex', page.robotsHeader ?? page.robotsMeta);
    if (page.canonical.length !== 1 || !sameUrl(page.canonical[0], path)) fail(path, 'canonical', page.canonical.join(', ') || 'missing');
    if (page.lang !== (isChinese(path) ? 'zh-Hant' : 'en')) fail(path, 'lang', page.lang);
    if (page.h1 !== 1) fail(path, 'h1', page.h1);

    const partner = partnerOf(path);
    if (!alternatesMatch(page.alternates, path)) fail(path, 'hreflang', JSON.stringify(page.alternates));
    if (!alternatesMatch(byPath.get(partner)?.alternates ?? [], path)) fail(path, 'hreflang-reciprocal', partner);
    const entry = sitemapByPath.get(path);
    if (entry && !alternatesMatch(entry.alternates, path)) fail(path, 'hreflang-sitemap', JSON.stringify(entry.alternates));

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
