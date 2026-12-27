# SEO-R05: Notion guide discovery plan (#66)

**Status: draft. Nothing has been posted, sent or submitted.** Each placement needs the owner's explicit approval of the final text, channel and time. This adds the Notion cohort to the experiment framework in #14 and does not start a second general campaign.

## Blocker: the guides are not measured today

Checked in the code on `main` on 2026-12-27:

| Landing page (both languages) | Supabase analytics | Vercel page views |
|---|---|---|
| `/escape/notion-to-obsidian-or-joplin` | Not recorded | Dropped, not on the allowlist |
| `/escape/notion-export-html-vs-markdown` | Not recorded | Dropped, not on the allowlist |
| `/escape/notion-export-missing-attachments-broken-links` | Not recorded | Dropped, not on the allowlist |
| `/escape/offline-notion-alternatives` | Recorded | Allowed |

A post that links to the migration guide would show no landing visits. **Recommendation: do not post until a separate, reviewed change measures the guides.** The smallest version adds the six guide paths to the Vercel page-view allowlist, with a test. It also needs a check that the privacy page still describes what is collected. That change is not part of this pull request.

If the owner prefers to post without it, record the result as "landing visits not measured", not as zero.

## Audience and channel

| | First choice | Alternative, not in the same week |
|---|---|---|
| Audience | People moving notes from Notion to Joplin | People moving notes from Notion to Obsidian |
| Channel | Joplin forum, one topic | Obsidian forum, one topic |
| Landing page | `/escape/notion-to-obsidian-or-joplin` | Same page |
| Why it fits | The test covers Joplin's Markdown directory import and shows what happened to a TXT attachment | The test covers the Notion ZIP import and a failed run with the generic HTML importer |

One placement, then a seven-day review before any second one. Posting the same text in both places is not planned.

## Channel rules, read 2026-12-27

| Channel | What the rules say | What it means here |
|---|---|---|
| [Joplin forum guidelines](https://discourse.joplinapp.org/guidelines) | No spam, no topic in the wrong category, no cross-posting. Silent on self-promotion, affiliation and AI-assisted text | Silence is not permission. Post only if the topic is useful without the link. If unsure, ask a moderator first |
| [Obsidian forum guidelines](https://forum.obsidian.md/guidelines) | Same general guidelines | As above |
| [Obsidian code of conduct](https://obsidian.md/help/community-code-of-conduct) | Self-promotion is limited, must relate to Obsidian, and members should take part more than they promote. Repeating a request in several places is not allowed | Only suitable if the owner already takes part there. Otherwise skip it |
| Reddit | Rules could not be read | Not selected |

Read the rules again on the day of posting. Neither forum's rules mention AI-assisted text. The owner should check the draft against their own experience and rewrite it in their own words.

## Drafts, not posted

### Joplin forum

> **Title:** Moving a small Notion sample to Joplin: what carried over, and a question about TXT attachments
>
> I moved a small Notion sample to Joplin 3.7.22 on Windows in November: one parent page, two linked child pages, a checklist, a table, a PNG and a TXT file. I exported it as Markdown & CSV with "Create folders for subpages" turned off, extracted the ZIP, and used MD - Markdown (Directory) import.
>
> What worked: the links between all three notes, the checklist states, the table and the image.
>
> What surprised me: the TXT attachment came in as a readable note. When I exported to JEX, there was no separate TXT resource. The text was all I needed, but if you need the original file, keep the Notion ZIP.
>
> Has anyone found a way to keep a linked TXT file as an attachment during this import? I have not tested databases, large workspaces or an export with subpage folders turned on.
>
> Disclosure: I run ToolElse. The full results and a checklist are here: https://toolelse.com/escape/notion-to-obsidian-or-joplin

### Obsidian forum (alternative)

> **Title:** Notion ZIP import test: the TXT attachment survived, but the generic HTML importer gave me empty notes
>
> I tested a small Notion sample on Windows with Obsidian 1.15.0 and Importer 3.1.16: a parent page, two linked child pages, a checklist, a table, a PNG and a TXT file.
>
> With Notion → File import and the HTML ZIP, the links worked in both directions, and the PNG and TXT matched the files in the ZIP byte for byte. In a separate run with the generic HTML importer, links from the parent page and the TXT link opened empty notes. If you see that, check which import option you picked.
>
> I did not test databases. Obsidian's help says the ZIP import does not preserve them.
>
> Disclosure: I run ToolElse. The full comparison is here: https://toolelse.com/escape/notion-to-obsidian-or-joplin

Every statement in the drafts comes from the published migration guide or the linked Obsidian help page. The owner must confirm they match what they saw before posting.

## Attribution: what can and cannot be known

- **UTM tags do not work here.** Supabase events have no campaign field, and page query strings are removed before Vercel receives them. Use the plain URL.
- **Referrer is hostname only.** Supabase analytics keeps the host, for example `discourse.joplinapp.org`. The browser may send none, and that visit counts as direct or unknown.
- **Onward visits may be visible.** If a reader goes from the guide to a tracked comparison or product page in the same tab, that page can still record the forum's host. This is a lower bound, not a count of landing visits.
- **Vercel** drops visits with a full external referrer path. The Joplin forum currently sends only its origin to other sites, so those visits would pass that check once the guide is on the allowlist.
- A visit is not a Search Console impression. Search impressions, visits and outbound clicks are reported separately, and a change in one is not proof of an effect on another.

## Owner and QA traffic

- Before opening a guide to check it, use a browser with Global Privacy Control or Do Not Track on. Both analytics systems skip those visits.
- If a check has to be recorded, note its time and session ID, and add the ID to the QA list through the normal review.
- Do not click the link from the live post. Compare the URL as text.

## Placement log

Keep this separate from the content deployment log. Public copies hold aggregate numbers only.

| Field | Value |
|---|---|
| Status | Not posted |
| Owner approval, date and exact text | |
| Channel, category and post URL | |
| Landing page | |
| Posted at (UTC) | |
| Rules rechecked at | |
| Landing page measured? | No, see the blocker above |
| Production dates of R02, R03, R04 | |
| Other changes or mentions in the window | |
| Seven-day review due | |
| Visits with the channel's host, unknown visits | |
| Replies and corrections received | |
| Decision: repeat, revise or stop | |

## Confounding

- Post at least seven days after the last of R02, R03 and R04 goes live, and not on the day of any other site change. If that is not possible, record it.
- A forum link can itself help a page to be discovered. From the posting date, search changes on that page cannot be credited to R03 or R04 alone.
- Record posts by other people if they are noticed.

## Cohort B stays frozen

No link, outreach, mention or submission for `grammarly-alternatives-without-a-subscription` or `photoshop-alternatives-without-a-subscription` in either language. The drafts do not name them.

## Not allowed

Paid links, bulk or repeated posts, unsolicited messages, invented endorsements, posting from other accounts, and any request for indexing.

## Approval needed

1. Measure the guides first, or accept an unmeasured post.
2. The final text, channel and time of one placement.
