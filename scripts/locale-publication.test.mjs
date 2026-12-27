import test from 'node:test';
import assert from 'node:assert/strict';
import { products } from './locale-products-fixtures.mjs';
import { localizedProductAvailable, localizedProductReady, translateProduct } from '../lib/i18n/product-localized.ts';
import { localizedAvailable, localizedReady, pendingTranslation, zhOrPending, zhRouteName } from '../lib/i18n/localized.ts';
import { rankCandidates, escapeDefinitions } from '../lib/discovery/escape-model.ts';

const english = 'Brand new unreviewed English wording';
const claim = { slug: 'new-claim', name: english, description: english, value: english, verificationStatus: 'verified', sources: [{ title: 'Source', url: 'https://example.org', retrievedAt: null }], confidence: 0.9, lastVerifiedAt: '2026-12-01T00:00:00Z' };

test('an untranslated edit keeps the published product and labels only the changed text', () => {
  for (const product of products) {
    for (const field of ['attributes', 'audiences', 'problems', 'anchors']) {
      const changed = structuredClone(product);
      changed[field].push(claim);
      assert.equal(localizedProductAvailable(changed), true);
      assert.equal(localizedProductReady(changed), false);
      const zh = translateProduct(changed), added = zh[field].at(-1);
      assert.equal(added.description, pendingTranslation);
      assert.equal(added.value, pendingTranslation);
      if (field !== 'anchors') assert.equal(added.name, '待翻譯項目');
      assert.deepEqual(added.sources, claim.sources);
      assert.equal(added.lastVerifiedAt, claim.lastVerifiedAt);
      assert.deepEqual(zh[field].slice(0, -1), translateProduct(product)[field]);
    }
    const described = translateProduct({ ...product, description: english });
    assert.equal(described.description, pendingTranslation);
  }
});

test('withdrawn, draft and unregistered products stay unavailable', () => {
  assert.equal(localizedProductAvailable(null), false);
  for (const patch of [{ status: 'draft' }, { status: 'withdrawn' }, { slug: 'invented' }]) {
    assert.equal(localizedProductAvailable({ ...products[0], ...patch }), false);
    assert.throws(() => translateProduct({ ...products[0], ...patch }));
  }
});

test('comparison availability follows publication, not translation', () => {
  const definition = escapeDefinitions.find(d => d.slug === 'offline-notion-alternatives');
  const page = { slug: definition.slug, name: definition.name, description: 'x', lastVerifiedAt: null, published: true,
    candidates: rankCandidates(definition, products.filter(p => ['affine', 'anytype', 'appflowy'].includes(p.slug)).map(product => ({ product }))) };
  assert.equal(localizedReady(page), false);
  assert.equal(localizedAvailable(page), true);
  assert.equal(localizedAvailable({ ...page, published: false }), false);
  assert.equal(localizedAvailable({ ...page, candidates: page.candidates.slice(0, 2) }), false);
  assert.equal(localizedAvailable({ ...page, slug: 'invented' }), false);
  assert.equal(zhRouteName({ ...page, name: english }), zhRouteName(page));
  assert.equal(zhOrPending(english), pendingTranslation);
  assert.equal(zhOrPending(null), undefined);
});
