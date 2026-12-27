import assert from 'node:assert/strict';

const production = 'https://toolelse.com';
const pagePaths = ['/', '/software/affine', '/zh-hant/software/affine'];
// `--inventory [output.json]` audits every frozen production URL instead of the smoke check.
const fullInventory = process.argv[2] === '--inventory';
const preview = process.argv[2] && !fullInventory ? new URL(process.argv[2]) : null;
if (preview) {
  assert.match(preview.origin, /^https:\/\/software-discovery-engine-[a-z0-9-]+-whitehsus-projects\.vercel\.app$/);
  assert.equal(preview.href, preview.origin + '/', 'Expected a clean Vercel preview origin');
}

async function read(origin, path) {
  const response = await fetch(origin + path, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  return { response, body: await response.text() };
}

const blocksIndexing = value => /\b(?:noindex|none)\b/i.test(value ?? '');

function htmlBlocksIndexing(body) {
  const head = body.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const tags = head.match(/<meta\s+[^>]+>/gi) ?? [];
  return tags.some(tag => {
    const attributes = Object.fromEntries(
      [...tag.matchAll(/([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
        .map(([, name, doubleQuoted, singleQuoted, unquoted]) =>
          [name.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted]),
    );
    return /^(robots|googlebot)$/i.test(attributes.name ?? '') && blocksIndexing(attributes.content);
  });
}

function robotsLines(body) {
  return body.split(/\r?\n/).map(line => line.split('#', 1)[0].trim()).filter(Boolean);
}

function isProtectedPreview(response) {
  if (response.headers.get('server')?.toLowerCase() !== 'vercel') return false;
  const location = response.headers.get('location');
  if (!location || ![302, 303, 307, 308].includes(response.status)) return false;
  const target = new URL(location, response.url);
  return target.origin === 'https://vercel.com' && target.pathname === '/sso-api'
    && blocksIndexing(response.headers.get('x-robots-tag'));
}

async function checkProduction() {
  await Promise.all(pagePaths.map(async path => {
    const { response, body } = await read(production, path);
    assert.equal(response.status, 200, 'Production ' + path + ' HTTP status');
    assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i, path);
    assert(!blocksIndexing(response.headers.get('x-robots-tag')), path + ' blocks indexing via HTTP');
    assert(!htmlBlocksIndexing(body), path + ' blocks indexing in HTML');
    console.log('PASS production page', path);
  }));
  const { response, body } = await read(production, '/robots.txt');
  assert.equal(response.status, 200, 'Production robots.txt HTTP status');
  assert.match(response.headers.get('content-type') ?? '', /^text\/plain\b/i);
  const lines = robotsLines(body);
  assert(lines.some(line => /^user-agent:\s*\*$/i.test(line)), 'Missing wildcard robots group');
  assert(!lines.some(line => /^disallow:\s*\/\**\$?$/i.test(line)), 'Production robots.txt blocks the homepage or site');
  assert(lines.some(line => /^sitemap:\s*https:\/\/toolelse\.com\/sitemap\.xml$/i.test(line)), 'Missing production sitemap declaration');
  console.log('PASS production robots.txt');
}

async function checkPreview() {
  const results = await Promise.all(['/', '/robots.txt'].map(path => read(preview.origin, path)));
  if (results.every(({ response }) => isProtectedPreview(response))) {
    console.log('PASS preview access requires Vercel authentication and returns noindex');
    return;
  }

  const [{ response: page, body: html }, { response: robots, body: rules }] = results;
  assert.equal(page.status, 200, 'Public preview homepage HTTP status');
  assert(blocksIndexing(page.headers.get('x-robots-tag')) || htmlBlocksIndexing(html), 'Preview homepage missing noindex');
  assert.equal(robots.status, 200, 'Public preview robots.txt HTTP status');
  const lines = robotsLines(rules);
  assert.deepEqual(lines.map(line => line.toLowerCase()), ['user-agent: *', 'disallow: /'], 'Preview robots.txt must disallow all crawling');
  console.log('PASS public preview homepage noindex and robots.txt disallow all');
}

if (fullInventory) {
  // A failed smoke check is reported with the full observations, never instead of them.
  const smokeFailures = await checkProduction().then(() => [], error => [{ path: '/', check: 'smoke', detail: error.message }]);
  const { runInventoryAudit } = await import('./seo/run-inventory-audit.mjs');
  await runInventoryAudit(process.argv[3], smokeFailures);
} else if (preview) await checkPreview();
else await checkProduction();
