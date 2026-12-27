// Pure analysis for the frozen published inventory. No network access here.
import { Parser } from 'htmlparser2';

export const production = 'https://toolelse.com';

const hasToken = (value, token) => (value ?? '').toLowerCase().split(/\s+/).includes(token);
const isAlternate = link => hasToken(link.rel, 'alternate') && 'hreflang' in link;

// X-Robots-Tag directives may be scoped to one crawler. Repeated headers arrive joined by commas,
// so an unscoped directive after another crawler's scope is ambiguous rather than proven.
const valueDirectives = new Set(['unavailable_after', 'max-snippet', 'max-image-preview', 'max-video-preview']);
export function headerBlocksIndexing(header) {
  let scope = null, ambiguous = false;
  for (const part of (header ?? '').toLowerCase().split(',')) {
    const [, name, rest] = part.match(/^\s*([\w-]+)\s*:\s*(.*)$/) ?? [];
    const scoped = name && !valueDirectives.has(name);
    if (scoped) scope = name;
    if (!/^\s*(?:noindex|none)\s*$/.test(scoped ? rest : part)) continue;
    if (scope === null || scope === 'googlebot') return 'yes';
    if (!scoped) ambiguous = true;
  }
  return ambiguous ? 'ambiguous' : 'no';
}
const metaBlocksIndexing = value => (value ?? '').toLowerCase().split(',').some(part => ['noindex', 'none'].includes(part.trim()));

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
  if (!/<\/urlset>\s*$/.test(xml)) throw Error('sitemap is incomplete');
  const entries = [], stack = [];
  let entry = null;
  const parser = new Parser({
    onopentag(name, attributes) {
      stack.push(name);
      if (stack.length === 1 && (attributes.xmlns !== 'http://www.sitemaps.org/schemas/sitemap/0.9' || attributes['xmlns:xhtml'] !== 'http://www.w3.org/1999/xhtml')) throw Error('unexpected sitemap namespace');
      if (stack.join('>') === 'urlset>url') entries.push(entry = { loc: '', links: [] });
      else if (entry && name === 'xhtml:link') entry.links.push(attributes);
    },
    ontext(text) { if (stack.join('>') === 'urlset>url>loc') entry.loc += text; },
    onclosetag(name) { stack.pop(); if (name === 'url') entry = null; },
    onerror(error) { throw error; },
  }, { xmlMode: true });
  parser.end(xml);
  if (!entries.length) throw Error('no sitemap entries found');
  return entries.map(({ loc, links }) => {
    const path = toPath(loc.trim());
    // Only the exact absolute URL counts as a listing; anything else keeps its raw value.
    return { loc: loc.trim(), path: path && sameUrl(loc.trim(), path) ? path : null, alternates: alternateEntries(links) };
  });
}

export function parsePage(path, { status, contentType = null, location = null, robotsHeader = null, html }) {
  const found = { link: [], meta: [], html: [], h1: [], a: [], base: [] }, mainAnchors = [];
  let main = 0, template = 0, head = false;
  const parser = new Parser({
    onopentag(name, attributes) {
      if (name === 'template') template++;
      if (template) return;
      if (name === 'main') main++;
      if (name === 'head') head = true;
      if (name === 'body') head = false;
      // Canonical and hreflang links only count inside the document head.
      if (name === 'link' && !head) return;
      if (name === 'a' && main) mainAnchors.push(attributes);
      if (Object.hasOwn(found, name)) found[name].push(attributes);
    },
    onclosetag(name) {
      if (name === 'template') template--;
      else if (name === 'main' && !template) main--;
      else if (name === 'head') head = false;
    },
  });
  parser.end(html);

  const base = new URL(found.base[0]?.href ?? path, production + path).href;
  const targets = anchors => {
    const split = { sameLanguage: new Set(), languageSwitch: new Set() };
    for (const { href } of anchors) {
      const target = href && toPath(href, base);
      if (target && target !== path) split[isChinese(target) === isChinese(path) ? 'sameLanguage' : 'languageSwitch'].add(target);
    }
    return split;
  };
  const all = targets(found.a);
  return {
    path, status, contentType, location, robotsHeader,
    robotsMeta: found.meta.filter(m => /^(robots|googlebot)$/i.test(m.name ?? '')).map(m => m.content).join(', ') || null,
    canonical: found.link.filter(l => hasToken(l.rel, 'canonical')).map(l => l.href ?? ''),
    alternates: alternateEntries(found.link),
    lang: found.html[0]?.lang ?? null,
    h1: found.h1.length,
    links: [...all.sameLanguage].sort(),
    contextualLinks: [...targets(mainAnchors).sameLanguage].sort(),
    languageLinks: [...all.languageSwitch].sort(),
  };
}

// Google uses the group naming its crawler, otherwise the wildcard group.
// Within it the longest matching rule wins, and Allow wins ties.
function robotsRules(robots, agent) {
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
  return (specific.length ? specific : groups.filter(g => g.agents.includes('*'))).flatMap(g => g.rules);
}
export function robotsAllows(robots, path, agent = 'googlebot') {
  let best = { length: -1, allow: true };
  for (const { allow, value } of robotsRules(robots, agent)) {
    const pattern = new RegExp('^' + value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replace(/\$(?!$)/g, '\\$'));
    if (pattern.test(path) && (value.length > best.length || (value.length === best.length && allow))) best = { length: value.length, allow };
  }
  return best.allow;
}
const crawlers = ['googlebot', '*'];
// Sampling paths cannot prove a prefix is closed. Require a rule covering all of /api/
// and no Allow rule that could reopen part of it.
export function apiExcluded(robots, agent) {
  const rules = robotsRules(robots, agent);
  return rules.some(({ allow, value }) => !allow && ['/', '/api', '/api/', '/api*', '/api/*'].includes(value))
    && !robotsAllows(robots, '/api/', agent)
    && !rules.some(({ allow, value }) => {
      const prefix = value.split(/[*$]/, 1)[0];
      return allow && (prefix.startsWith('/api/') || (prefix !== value && '/api/'.startsWith(prefix)));
    });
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

const isHtml = page => /^text\/html\b/i.test(page.contentType ?? '');

// `sitemap` or `robots` is null when it could not be read. That is a failure, and
// the checks depending on it are reported as unverified instead of being skipped silently.
export function auditInventory({ frozenPaths, sitemap, robots, pages, excluded = [] }) {
  const failures = [];
  const fail = (path, check, detail) => failures.push({ path, check, detail: String(detail) });
  const byPath = new Map(pages.map(page => [page.path, page]));
  const valid = (sitemap ?? []).filter(entry => entry.path !== null);
  const listed = valid.map(entry => entry.path);
  const sitemapByPath = new Map(valid.map(entry => [entry.path, entry]));

  if (!sitemap) fail('/sitemap.xml', 'unverified', 'sitemap membership and sitemap language pairs were not checked');
  else {
    for (const entry of sitemap) if (entry.path === null) fail(entry.loc, 'sitemap-invalid', 'not an exact absolute production URL');
    for (const path of new Set(listed.filter((p, i) => listed.indexOf(p) !== i))) fail(path, 'sitemap-duplicate', 'listed more than once');
    for (const path of frozenPaths) if (!sitemapByPath.has(path)) fail(path, 'sitemap-missing', 'frozen path not in sitemap');
    for (const path of new Set(listed)) if (!frozenPaths.includes(path)) fail(path, 'sitemap-unexpected', 'not in frozen inventory');
  }
  const blockedFor = path => crawlers.filter(agent => !robotsAllows(robots, path, agent));
  if (robots === null) fail('/robots.txt', 'unverified', 'crawl permissions were not checked');
  else {
    for (const agent of crawlers) if (!apiExcluded(robots, agent)) fail('/api/', 'robots', 'exclusion of every API path is not proven for ' + agent);
    if (!robots.split(/\r?\n/).some(line => line.trim().toLowerCase() === `sitemap: ${production}/sitemap.xml`)) fail('/robots.txt', 'robots', 'missing sitemap declaration');
  }

  const graph = linkGraph(pages);
  for (const path of frozenPaths) {
    const page = byPath.get(path);
    if (!page || page.error) { fail(path, 'fetch', page?.error ?? 'no observation'); continue; }
    if (page.status !== 200) { fail(path, 'status', `${page.status}${page.location ? ' -> ' + page.location : ''}`); continue; }
    if (robots !== null && blockedFor(path).length) fail(path, 'robots', 'blocked for ' + blockedFor(path).join(', '));
    if (!isHtml(page)) fail(path, 'content-type', page.contentType);
    if (headerBlocksIndexing(page.robotsHeader) !== 'no' || metaBlocksIndexing(page.robotsMeta)) fail(path, 'noindex', page.robotsHeader ?? page.robotsMeta);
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
    else if (page.status === 200 && headerBlocksIndexing(page.robotsHeader) !== 'yes' && !(isHtml(page) && metaBlocksIndexing(page.robotsMeta))) fail(page.path, 'excluded-indexable', 'missing noindex');
    else if (![200, 404].includes(page.status)) fail(page.path, 'excluded-status', page.status);
    if (sitemapByPath.has(page.path)) fail(page.path, 'excluded-in-sitemap', 'must not be published');
  }
  return { failures, graph };
}
