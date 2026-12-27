# SEO-R01: published inventory baseline (#62)

Read-only technical baseline for the #61 recovery cohorts. It records what the public site returned. It does not show that Google indexed any page.

- Observed: 2026-12-27T14:19:20.061Z to 2026-12-27T14:19:52.332Z
- Production commit: `c980184dae01bbb6017e6aae923f0dee7d414b89` (GitHub deployment 8185694608, created 2026-12-01T03:51:30Z)
- Frozen inventory: [`scripts/seo/frozen-inventory.json`](./scripts/seo/frozen-inventory.json), 96 paths. It was taken from the live sitemap on 2026-12-27, because the PM's own list is not in the repository. **PM must confirm that it matches the original 96.**
- Raw observations, one timestamped record per URL with link sources: [`seo/baseline-2026-12-27.json`](./seo/baseline-2026-12-27.json)

## Result

96/96 pages observed, 0 failures. No row is missing a status.

Each page was checked for: HTTP 200 HTML without a redirect; robots.txt for Googlebot and the wildcard group, robots meta and X-Robots-Tag; one self-referencing canonical; an exact en/zh-Hant pair that is reciprocal and matches the sitemap; HTML language; one H1; and a same-language route from its homepage through raw HTML links. Sitemap entries were compared as an exact set, including duplicates. The seven excluded URLs (privacy, discover, previews and a filtered homepage) are absent from the sitemap and either return 404 or carry noindex.

## Fixed cohorts

| Path | Cohort | HTTP | Clicks from same-language homepage | Inbound pages | Inbound from main content |
|---|---|---|---|---|---|
| /escape/notion-to-obsidian-or-joplin | A | 200 | 3 | 3 | 3 |
| /zh-hant/escape/notion-to-obsidian-or-joplin | A | 200 | 3 | 3 | 3 |
| /escape/notion-export-html-vs-markdown | A | 200 | 4 | 2 | 2 |
| /zh-hant/escape/notion-export-html-vs-markdown | A | 200 | 4 | 2 | 2 |
| /escape/notion-export-missing-attachments-broken-links | A | 200 | 4 | 2 | 2 |
| /zh-hant/escape/notion-export-missing-attachments-broken-links | A | 200 | 4 | 2 | 2 |
| /escape/offline-notion-alternatives | A | 200 | 1 | 5 | 5 |
| /zh-hant/escape/offline-notion-alternatives | A | 200 | 1 | 5 | 5 |
| /escape/grammarly-alternatives-without-a-subscription | B | 200 | 1 | 6 | 6 |
| /zh-hant/escape/grammarly-alternatives-without-a-subscription | B | 200 | 1 | 6 | 6 |
| /escape/photoshop-alternatives-without-a-subscription | B | 200 | 1 | 5 | 5 |
| /zh-hant/escape/photoshop-alternatives-without-a-subscription | B | 200 | 1 | 5 | 5 |

Language-switch links are excluded from every link count. "Main content" means links inside `<main>`.

The three migration guide pairs are 3 to 4 clicks from the homepage with 2 to 3 inbound pages. That is input for R03, not a gate failure.

## Release gate

```
npm ci
node --test scripts/seo/inventory-audit.test.mjs
node scripts/check-deployed-indexing.mjs --inventory output.json
```

The second command runs the existing smoke check, then the full audit with at most six concurrent GET requests. A smoke failure, or an unreadable sitemap or robots.txt, is recorded as a failure and the pages are still observed. It exits non-zero on any failure. Run it before and after a separately approved release. The deployment workflow keeps its existing smoke check, so preview protection behavior is unchanged.

## Pending PM

- [ ] Confirm the 96 paths against the original list.
- [ ] Private Search Console baseline: URL Inspection verdict, coverage, user and Google canonical, crawl date, and settled Web impressions and clicks with the exact date window. None of it is in this public repository, and none was collected here.
- [ ] Approve this gate.

No page, route or production setting was changed, and no indexing request or sitemap submission was made.

## All frozen pages

| Path | Cohort | HTTP | Clicks from same-language homepage | Inbound pages | Inbound from main content |
|---|---|---|---|---|---|
| / | rest | 200 | 0 | 47 | 43 |
| /escape/account-free-note-taking-apps | rest | 200 | 1 | 4 | 4 |
| /escape/grammarly-alternatives-without-a-subscription | B | 200 | 1 | 6 | 6 |
| /escape/meditation-apps-without-a-subscription | rest | 200 | 1 | 5 | 5 |
| /escape/notion-alternatives-without-ai | rest | 200 | 1 | 4 | 4 |
| /escape/notion-export-html-vs-markdown | A | 200 | 4 | 2 | 2 |
| /escape/notion-export-missing-attachments-broken-links | A | 200 | 4 | 2 | 2 |
| /escape/notion-to-obsidian-or-joplin | A | 200 | 3 | 3 | 3 |
| /escape/offline-notion-alternatives | A | 200 | 1 | 5 | 5 |
| /escape/pdf-editors-without-a-subscription | rest | 200 | 1 | 8 | 8 |
| /escape/photoshop-alternatives-without-a-subscription | B | 200 | 1 | 5 | 5 |
| /escape/portable-personal-notes | rest | 200 | 2 | 3 | 3 |
| /escape/privacy-friendly-grammarly-alternatives | rest | 200 | 1 | 4 | 4 |
| /escape/productivity-apps-you-can-buy-once | rest | 200 | 1 | 4 | 4 |
| /escape/simple-notion-alternatives | rest | 200 | 1 | 5 | 5 |
| /escape/todoist-alternatives-with-a-one-time-purchase | rest | 200 | 1 | 4 | 4 |
| /hidden-gems | rest | 200 | 1 | 1 | 1 |
| /software/2do | rest | 200 | 2 | 2 | 2 |
| /software/affine | rest | 200 | 1 | 4 | 4 |
| /software/anytype | rest | 200 | 2 | 2 | 2 |
| /software/appflowy | rest | 200 | 2 | 2 | 2 |
| /software/foxit-pdf-editor | rest | 200 | 2 | 1 | 1 |
| /software/gimp | rest | 200 | 2 | 1 | 1 |
| /software/grazie-free-browser | rest | 200 | 2 | 1 | 1 |
| /software/healthy-minds-program | rest | 200 | 2 | 1 | 1 |
| /software/hemingway-classic | rest | 200 | 2 | 1 | 1 |
| /software/hemingway-free-web | rest | 200 | 2 | 1 | 1 |
| /software/insight-timer | rest | 200 | 2 | 1 | 1 |
| /software/joplin | rest | 200 | 2 | 2 | 2 |
| /software/krita | rest | 200 | 2 | 2 | 2 |
| /software/languagetool-local-cli-6-6 | rest | 200 | 2 | 1 | 1 |
| /software/medito | rest | 200 | 2 | 1 | 1 |
| /software/obsidian | rest | 200 | 2 | 2 | 2 |
| /software/omnifocus | rest | 200 | 2 | 2 | 2 |
| /software/paint-net | rest | 200 | 2 | 1 | 1 |
| /software/pdf-xchange-editor | rest | 200 | 2 | 1 | 1 |
| /software/pdf24-creator | rest | 200 | 2 | 2 | 2 |
| /software/pdfgear | rest | 200 | 2 | 1 | 1 |
| /software/prowritingaid | rest | 200 | 2 | 1 | 1 |
| /software/real-write-passive-checker | rest | 200 | 2 | 1 | 1 |
| /software/sejda | rest | 200 | 2 | 1 | 1 |
| /software/simplenote | rest | 200 | 2 | 1 | 1 |
| /software/smiling-mind | rest | 200 | 2 | 1 | 1 |
| /software/standard-notes | rest | 200 | 2 | 1 | 1 |
| /software/stirling-pdf | rest | 200 | 2 | 1 | 1 |
| /software/things | rest | 200 | 2 | 2 | 2 |
| /software/vale-local-passive-3-24-0 | rest | 200 | 2 | 1 | 1 |
| /software/write-good-local-library-1-0-8 | rest | 200 | 2 | 1 | 1 |
| /zh-hant | rest | 200 | 0 | 43 | 43 |
| /zh-hant/escape/account-free-note-taking-apps | rest | 200 | 1 | 4 | 4 |
| /zh-hant/escape/grammarly-alternatives-without-a-subscription | B | 200 | 1 | 6 | 6 |
| /zh-hant/escape/meditation-apps-without-a-subscription | rest | 200 | 1 | 5 | 5 |
| /zh-hant/escape/notion-alternatives-without-ai | rest | 200 | 1 | 4 | 4 |
| /zh-hant/escape/notion-export-html-vs-markdown | A | 200 | 4 | 2 | 2 |
| /zh-hant/escape/notion-export-missing-attachments-broken-links | A | 200 | 4 | 2 | 2 |
| /zh-hant/escape/notion-to-obsidian-or-joplin | A | 200 | 3 | 3 | 3 |
| /zh-hant/escape/offline-notion-alternatives | A | 200 | 1 | 5 | 5 |
| /zh-hant/escape/pdf-editors-without-a-subscription | rest | 200 | 1 | 8 | 8 |
| /zh-hant/escape/photoshop-alternatives-without-a-subscription | B | 200 | 1 | 5 | 5 |
| /zh-hant/escape/portable-personal-notes | rest | 200 | 2 | 3 | 3 |
| /zh-hant/escape/privacy-friendly-grammarly-alternatives | rest | 200 | 1 | 4 | 4 |
| /zh-hant/escape/productivity-apps-you-can-buy-once | rest | 200 | 1 | 4 | 4 |
| /zh-hant/escape/simple-notion-alternatives | rest | 200 | 1 | 5 | 5 |
| /zh-hant/escape/todoist-alternatives-with-a-one-time-purchase | rest | 200 | 1 | 4 | 4 |
| /zh-hant/hidden-gems | rest | 200 | 1 | 1 | 1 |
| /zh-hant/software/2do | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/affine | rest | 200 | 2 | 3 | 3 |
| /zh-hant/software/anytype | rest | 200 | 1 | 3 | 3 |
| /zh-hant/software/appflowy | rest | 200 | 1 | 3 | 3 |
| /zh-hant/software/foxit-pdf-editor | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/gimp | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/grazie-free-browser | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/healthy-minds-program | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/hemingway-classic | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/hemingway-free-web | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/insight-timer | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/joplin | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/krita | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/languagetool-local-cli-6-6 | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/medito | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/obsidian | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/omnifocus | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/paint-net | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/pdf-xchange-editor | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/pdf24-creator | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/pdfgear | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/prowritingaid | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/real-write-passive-checker | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/sejda | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/simplenote | rest | 200 | 1 | 2 | 2 |
| /zh-hant/software/smiling-mind | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/standard-notes | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/stirling-pdf | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/things | rest | 200 | 2 | 2 | 2 |
| /zh-hant/software/vale-local-passive-3-24-0 | rest | 200 | 2 | 1 | 1 |
| /zh-hant/software/write-good-local-library-1-0-8 | rest | 200 | 2 | 1 | 1 |
