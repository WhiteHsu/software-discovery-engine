# SEO-R03: internal links for the Notion guides (#64)

Both graphs come from the R01 audit of server-rendered HTML, without running JavaScript. "Before" is the 2026-12-27 production baseline. "After" is a local production build that combines R01, R02 and this change and reads public production data. Links to the other language are not counted.

## Before and after

| Page | Clicks from home | Inbound pages | New inbound sources |
|---|---|---|---|
| `/escape/notion-export-html-vs-markdown` | 4 → 2 | 2 → 3 | `/escape/offline-notion-alternatives` |
| `/escape/notion-export-missing-attachments-broken-links` | 4 → 3 | 2 → 2 | None |
| `/escape/notion-to-obsidian-or-joplin` | 3 → 2 | 3 → 5 | `/escape/offline-notion-alternatives`<br>`/escape/simple-notion-alternatives` |
| `/escape/offline-notion-alternatives` | 1 → 1 | 5 → 6 | `/escape/notion-to-obsidian-or-joplin` |
| `/zh-hant/escape/notion-export-html-vs-markdown` | 4 → 2 | 2 → 3 | `/zh-hant/escape/offline-notion-alternatives` |
| `/zh-hant/escape/notion-export-missing-attachments-broken-links` | 4 → 3 | 2 → 2 | None |
| `/zh-hant/escape/notion-to-obsidian-or-joplin` | 3 → 2 | 3 → 5 | `/zh-hant/escape/offline-notion-alternatives`<br>`/zh-hant/escape/simple-notion-alternatives` |
| `/zh-hant/escape/offline-notion-alternatives` | 1 → 1 | 5 → 6 | `/zh-hant/escape/notion-to-obsidian-or-joplin` |

Every page is now within three clicks of the homepage of its own language and is linked from at least one related article.

## Inbound pages after the change

| Page | Linked from |
|---|---|
| `/escape/notion-export-html-vs-markdown` | `/escape/notion-export-missing-attachments-broken-links`<br>`/escape/notion-to-obsidian-or-joplin`<br>`/escape/offline-notion-alternatives` |
| `/escape/notion-export-missing-attachments-broken-links` | `/escape/notion-export-html-vs-markdown`<br>`/escape/notion-to-obsidian-or-joplin` |
| `/escape/notion-to-obsidian-or-joplin` | `/escape/notion-export-html-vs-markdown`<br>`/escape/notion-export-missing-attachments-broken-links`<br>`/escape/offline-notion-alternatives`<br>`/escape/portable-personal-notes`<br>`/escape/simple-notion-alternatives` |
| `/escape/offline-notion-alternatives` | `/`<br>`/escape/notion-alternatives-without-ai`<br>`/escape/notion-to-obsidian-or-joplin`<br>`/software/affine`<br>`/software/anytype`<br>`/software/appflowy` |
| `/zh-hant/escape/notion-export-html-vs-markdown` | `/zh-hant/escape/notion-export-missing-attachments-broken-links`<br>`/zh-hant/escape/notion-to-obsidian-or-joplin`<br>`/zh-hant/escape/offline-notion-alternatives` |
| `/zh-hant/escape/notion-export-missing-attachments-broken-links` | `/zh-hant/escape/notion-export-html-vs-markdown`<br>`/zh-hant/escape/notion-to-obsidian-or-joplin` |
| `/zh-hant/escape/notion-to-obsidian-or-joplin` | `/zh-hant/escape/notion-export-html-vs-markdown`<br>`/zh-hant/escape/notion-export-missing-attachments-broken-links`<br>`/zh-hant/escape/offline-notion-alternatives`<br>`/zh-hant/escape/portable-personal-notes`<br>`/zh-hant/escape/simple-notion-alternatives` |
| `/zh-hant/escape/offline-notion-alternatives` | `/zh-hant`<br>`/zh-hant/escape/notion-alternatives-without-ai`<br>`/zh-hant/escape/notion-to-obsidian-or-joplin`<br>`/zh-hant/software/affine`<br>`/zh-hant/software/anytype`<br>`/zh-hant/software/appflowy` |

## Why each link was added

| From | To | Reader need |
|---|---|---|
| Offline Notion alternatives | Export formats guide | Someone changing apps needs to check the Notion ZIP before importing it |
| Offline Notion alternatives | Migration test | Shows a tested move. The text says the tested apps were Obsidian and Joplin, which are not in this comparison |
| Simple Notion alternatives | Migration test | Joplin and Obsidian are both in this comparison and in the test |
| Migration test | Offline Notion alternatives | A reader who has not chosen an app can return to a comparison |

The migration guide already linked to the portable notes comparison, but inside its language switcher. That link moved into the text, so the switcher now holds only the language link.

## Not changed

- The troubleshooting guide gets no new link. It is one click from the other two guides, which is where a reader meets the problem.
- Cohort B: all four pages have the same outgoing links, inbound pages and depth as the baseline.
- Only six pages have different links: the migration, offline and simple-notes pages in both languages. The simple-notes pages are outside cohorts A and B.
- No footer, navigation or homepage link was added.

## Verification

- `node --test scripts/notion-move-links.test.mjs`: only the two intended comparisons link to the guides, and each language links to its own version.
- R01 audit of the combined build: 96/96 pages, 0 failures, and no link to an inventory page that does not return 200.

## Release notes

Log the production date of this change separately from R02 and R04. Rollback: revert this pull request.
