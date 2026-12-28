import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { notionMoveLinks, notionOfflineNote } from '../lib/discovery/notion-move-links.ts';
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

test('both languages of each Notion guide have the same structure and no internal issue numbers', () => {
  const shape = value => Array.isArray(value) ? value.map(shape) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort().map(([k, v]) => [k, shape(v)])) : typeof value;
  for (const guide of ['notion-to-obsidian-or-joplin', 'notion-export-html-vs-markdown', 'notion-export-missing-attachments-broken-links']) {
    const text = readFileSync(new URL(`../app/escape/${guide}/copy.json`, import.meta.url), 'utf8'), copy = JSON.parse(text);
    assert.deepEqual(shape(copy.en), shape(copy['zh-Hant']), guide);
    assert.doesNotMatch(text, /#\d/);
  }
  for (const language of ['en', 'zh-Hant']) {
    assert.ok(notionOfflineNote('offline-notion-alternatives', language).text.includes('50'));
    assert.equal(notionOfflineNote('simple-notion-alternatives', language), undefined);
  }
});

test('the offline note comes before the comparison table in both languages', () => {
  for (const page of ['escape', 'zh-hant/escape']) {
    const source = readFileSync(new URL(`../app/${page}/[slug]/page.tsx`, import.meta.url), 'utf8');
    const note = source.indexOf('<NotionOfflineNote');
    assert.ok(note > source.indexOf('</header>') && note < source.indexOf('<table>'), page);
  }
});
