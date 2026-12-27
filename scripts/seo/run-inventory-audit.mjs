// Read-only GET audit of the published site. Never submits, writes or triggers indexing.
import { readFileSync, writeFileSync } from 'node:fs';
import { auditInventory, parsePage, parseSitemap, production } from './inventory-audit.mjs';

const inventory = JSON.parse(readFileSync(new URL('./frozen-inventory.json', import.meta.url), 'utf8'));
const concurrency = 6;

async function get(path) {
  const response = await fetch(production + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  return { status: response.status, contentType: response.headers.get('content-type'), location: response.headers.get('location'), robotsHeader: response.headers.get('x-robots-tag'), html: await response.text() };
}

async function observe(paths) {
  const pages = [], queue = [...paths];
  await Promise.all(Array.from({ length: concurrency }, async () => {
    for (let path; (path = queue.shift());) {
      const fetchedAt = new Date().toISOString();
      try { pages.push({ ...parsePage(path, await get(path)), fetchedAt }); }
      catch (error) { pages.push({ path, error: String(error), links: [], contextualLinks: [], fetchedAt }); }
    }
  }));
  return pages.sort((a, b) => a.path < b.path ? -1 : 1);
}

export async function runInventoryAudit(outputFile, priorFailures = []) {
  const startedAt = new Date().toISOString();
  const unavailable = [];
  const read = async (path, type, parse) => {
    try {
      const response = await get(path);
      if (response.status !== 200) throw Error('HTTP ' + response.status);
      if (!type.test(response.contentType ?? '')) throw Error('content type ' + response.contentType);
      return parse(response.html);
    } catch (error) { unavailable.push({ path, check: 'fetch', detail: String(error) }); }
    return null;
  };
  const [sitemap, robots] = await Promise.all([
    read('/sitemap.xml', /^(application|text)\/xml\b/i, parseSitemap),
    read('/robots.txt', /^text\/plain\b/i, text => text),
  ]);
  const pages = await observe(inventory.paths);
  const excluded = await observe(inventory.excluded);
  const audit = auditInventory({ frozenPaths: inventory.paths, sitemap, robots, pages, excluded });
  const failures = [...priorFailures, ...unavailable, ...audit.failures], { graph } = audit;
  const cohort = path => inventory.treatment.includes(path) ? 'A' : inventory.comparison.includes(path) ? 'B' : 'rest';
  const report = {
    origin: production, startedAt, finishedAt: new Date().toISOString(),
    frozen: inventory.paths.length, observed: pages.filter(page => !page.error).length, sitemapEntries: sitemap?.length ?? null,
    failures, robots, sitemap,
    pages: pages.map(page => ({ cohort: cohort(page.path), ...page, ...graph.get(page.path) })),
    excluded: excluded.map(({ path, status, contentType, robotsMeta, robotsHeader, error, fetchedAt }) => ({ path, status, contentType, robotsMeta, robotsHeader, error, fetchedAt })),
  };
  if (outputFile) writeFileSync(outputFile, JSON.stringify(report, null, 1) + '\n');
  for (const failure of failures) console.log('FAIL', failure.path, failure.check, failure.detail);
  console.log(`${report.observed}/${report.frozen} frozen pages observed, ${sitemap?.length ?? 'unknown'} sitemap entries, ${failures.length} failures`);
  if (failures.length) process.exitCode = 1;
  return report;
}
