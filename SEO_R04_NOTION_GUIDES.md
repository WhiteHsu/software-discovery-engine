# SEO-R04: distinct jobs and traceable evidence for the Notion guides (#65)

Scope: the eight cohort A URLs only. No new test was run. Every added statement comes from an existing recorded test or from an official help page read on 2026-12-27.

## Evidence keys

- **T**: the November 10–11, 2026 Windows test. Its recorded results are in the acceptance comment of #24, in #25 and #26, and in the guide copy already published.
- **N1**: https://www.notion.com/help/use-pages-offline
- **N2**: https://www.notion.com/help/export-your-content
- **O1**: https://obsidian.md/help/import/notion

The original ZIPs, vaults, screenshots and hash output are not in this repository. T can be traced to a written record, not to raw files.

## Intent briefs

Each brief covers the English and Traditional Chinese page.

### 1. Migration comparison: `/escape/notion-to-obsidian-or-joplin`

- Reader decision: which app keeps what I need?
- Leading answer (unchanged): Obsidian's Notion ZIP import if the original TXT must survive, Joplin if readable text is enough.
- Change: the two long closing paragraphs now have headings, so failed runs and untested areas can be found. A new paragraph covers databases.
- Evidence: test text unchanged, T. Databases are not preserved by the ZIP import, with the API import as the alternative: O1. A full-page database exports as CSV plus Markdown subpages: N2. The page says we tested neither.

### 2. Export format: `/escape/notion-export-html-vs-markdown`

- Reader decision: which format and folder setting do I pick before exporting?
- Leading answer (unchanged): HTML for Obsidian's ZIP import, Markdown & CSV for Joplin's directory import.
- Change: states what the three exports show together. The layout followed the folder setting, not the format. A new section answers whether to create subpage folders.
- Evidence: layout finding and the Joplin note layout, T. HTML with folders for Obsidian: O1. The Windows path-length fixes: N2. HTML with folders off is stated as untested.

### 3. Troubleshooting: `/escape/notion-export-missing-attachments-broken-links`

- Reader decision: where did my file or link go missing, and what do I try next?
- Leading answer (unchanged): check the ZIP first, then the import. The page already separates "missing from the export", "failed after import" and "readable in another form".
- Change: a short list of documented limits to rule out before retrying. Raw "#24" references, which mean nothing to a reader, now say "our test", and the test scope is stated.
- Evidence: test results unchanged, T. Path length: N2. Importing everything at once, and databases: O1. The page says we did not reproduce the documented limits.

### 4. Offline fit: `/escape/offline-notion-alternatives`

- Reader decision: do I need a different app to work offline, and which one?
- Leading answer: whether Notion itself is enough, then the comparison table (unchanged).
- Change: a section on when Notion itself is enough, with its limits. It comes before the comparison table, because it answers whether the reader needs another app at all.
- Evidence: N1. Database-driven product claims on this page are not edited.

## Kept from earlier tests

The missing B-to-A link in the first HTML export, its unknown cause, the empty notes from the generic HTML importer, and the TXT file that became a Joplin note are all still published.

## Deferred: not enough evidence

- HTML export with subpage folders off, and Joplin import with folders on.
- Database moves, large workspaces, macOS, Linux and mobile.
- Search Console query data (#15). It is private and was not available here, so no title or description was changed.

## Release notes

- "Checked" dates apply to the official help pages only. No test date or page date was changed.
- Log the production date separately from R02 and R03. Cohort B is not touched. Rollback: revert the R04 commits.
- Pending PM: preview content review in both languages.
