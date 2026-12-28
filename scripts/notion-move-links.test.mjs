import test from 'node:test';
import assert from 'node:assert/strict';
import { notionMoveLinks } from '../lib/discovery/notion-move-links.ts';
import { escapeDefinitions } from '../lib/discovery/escape-model.ts';

const guides = ['/escape/notion-to-obsidian-or-joplin', '/escape/notion-export-html-vs-markdown'];

test('only the two Notion comparisons link to the moving guides, in their own language', () => {
  const linked = escapeDefinitions.filter(d => notionMoveLinks(d.slug, 'en')).map(d => d.slug).sort();
  assert.deepEqual(linked, ['offline-notion-alternatives', 'simple-notion-alternatives']);
  for (const slug of linked) {
    const [en, zh] = ['en', 'zh-Hant'].map(language => notionMoveLinks(slug, language).filter(part => part.href));
    assert.deepEqual(zh.map(link => link.href).sort(), en.map(link => '/zh-hant' + link.href).sort());
    for (const link of en) assert.ok(guides.includes(link.href), link.href);
    for (const link of zh) assert.match(link.text, /[\u4e00-\u9fff]/);
  }
  for (const slug of ['grammarly-alternatives-without-a-subscription', 'photoshop-alternatives-without-a-subscription', 'made-up', 'constructor']) {
    assert.equal(notionMoveLinks(slug, 'en'), undefined);
    assert.equal(notionMoveLinks(slug, 'zh-Hant'), undefined);
  }
});
