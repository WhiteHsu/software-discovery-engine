# SEO-R05: Notion guide discovery plan (#66)

**Status: draft. Nothing has been posted, sent or submitted.** On 2026-12-28 the owner chose the Joplin forum, after the day-14 reading on 2027-01-11. The final text and posting time still need the owner's approval, and the owner posts it personally. This adds the Notion cohort to the experiment framework in #14 and does not start a second general campaign.

## Schedule

1. **2027-01-11:** record the day-14 reading first, before anything is posted.
2. **After that reading:** the owner rechecks the forum rules, rewrites the draft in their own words and posts it. Do not deploy anything on the same day, including this document.
3. **Seven days after posting:** fill in the placement log and decide whether to repeat, revise or stop.

If the reading is late, the post waits for it. The day-30 reading on 2027-01-27 will then include any effect of the post. See Confounding.

## Measurement status

The guides were not recorded when this plan was first drafted. That was fixed in production on 2026-12-28 at 04:20 UTC (#73).

| Landing page (both languages) | Supabase analytics | Vercel page views |
|---|---|---|
| `/escape/notion-to-obsidian-or-joplin` | Not recorded | Allowed since 2026-12-28 |
| `/escape/notion-export-html-vs-markdown` | Not recorded | Allowed since 2026-12-28 |
| `/escape/notion-export-missing-attachments-broken-links` | Not recorded | Allowed since 2026-12-28 |
| `/escape/offline-notion-alternatives` | Recorded | Allowed |

A check on the live site confirmed that each guide triggers a page view. No real visitor's guide view has been confirmed in the Vercel dashboard yet. Confirm one before posting. If that is not possible, record the result as "landing visits not verified", not as zero.

## Audience and channel

| | Chosen | Alternative, not in the same week |
|---|---|---|
| Audience | People moving notes from Notion to Joplin | People moving notes from Notion to Obsidian |
| Channel | Joplin forum, one topic in the Support category | Obsidian forum, one topic |
| Landing page | `/escape/notion-to-obsidian-or-joplin` | Same page |
| Why it fits | The test covers Joplin's Markdown directory import and shows what happened to a TXT attachment | The test covers the Notion ZIP import and a failed run with the generic HTML importer |

One placement, then a seven-day review before any second one. Posting the same text in both places is not planned.

## Channel rules, read 2026-12-27 and again 2026-12-28

| Channel | What the rules say | What it means here |
|---|---|---|
| [Joplin forum guidelines](https://discourse.joplinapp.org/guidelines) | No spam, no topic in the wrong category, no cross-posting. Silent on self-promotion, affiliation and AI-assisted text | Silence is not permission. Post only if the topic is useful without the link. If unsure, ask a moderator first |
| [Obsidian forum guidelines](https://forum.obsidian.md/guidelines) | Same general guidelines | As above |
| [Obsidian code of conduct](https://obsidian.md/help/community-code-of-conduct) | Self-promotion is limited, must relate to Obsidian, and members should take part more than they promote. Repeating a request in several places is not allowed | Only suitable if the owner already takes part there. Otherwise skip it |
| Reddit | Rules could not be read | Not selected |

Read the rules again on the day of posting. Neither forum's rules mention AI-assisted text. The owner should check the draft against their own experience and rewrite it in their own words. The drafts say "I". If someone else ran the test, say so instead.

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
- **Vercel** drops visits with a full external referrer path. The Joplin forum currently sends only its origin to other sites, so those visits pass that check. Visitors who opt out, send Global Privacy Control or Do Not Track, or block the script are not counted, so the number is a lower bound.
- A visit is not a Search Console impression. Search impressions, visits and outbound clicks are reported separately, and a change in one is not proof of an effect on another.

## Owner and QA traffic

- Before opening a guide to check it, use a browser with Global Privacy Control or Do Not Track on. Both analytics systems skip those visits. The one exception is the dashboard check above: the owner opens one guide once in a normal browser and notes the time, so that view can be left out of the results.
- If a check has to be recorded, note its time and session ID, and add the ID to the QA list through the normal review.
- Do not click the link from the live post. Compare the URL as text.

## Placement log

Keep this separate from the content deployment log. Public copies hold aggregate numbers only.

| Field | Value |
|---|---|
| Status | Not posted. Planned after the 2027-01-11 reading |
| Owner approval, date and exact text | Channel and timing chosen 2026-12-28. Text not approved yet |
| Channel, category and post URL | Joplin forum, Support |
| Landing page | `/escape/notion-to-obsidian-or-joplin` |
| Posted at (UTC) | |
| Rules rechecked at | |
| Landing page measured? | Vercel page views since 2026-12-28 04:20 UTC. Dashboard check pending |
| Production dates of R02, R03, R04 | 2026-12-28 at 01:20, 05:40 and 07:29 UTC |
| Other changes or mentions in the window | Guide page views (04:20 UTC) and Next.js 16.5.3 (06:57 UTC), both 2026-12-28 |
| Seven-day review due | |
| Visits with the channel's host, unknown visits | |
| Replies and corrections received | |
| Decision: repeat, revise or stop | |

## Confounding

- R02, R03 and R04 all went live on 2026-12-28, so their effects cannot be separated from each other. The planned date leaves at least 14 days after them. Do not post on the day of any other site change. If that is not possible, record it.
- The 2027-01-11 reading comes before the post. The 2027-01-27 reading comes after it, so read the migration guide separately there. Pages it links to may also be affected.
- A forum link can itself help a page to be discovered. From the posting date, search changes on that page cannot be credited to the site changes alone.
- Record posts by other people if they are noticed.

## Cohort B stays frozen

No link, outreach, mention or submission for `grammarly-alternatives-without-a-subscription` or `photoshop-alternatives-without-a-subscription` in either language. The drafts do not name them.

## Not allowed

Paid links, bulk or repeated posts, unsolicited messages, invented endorsements, posting from other accounts, and any request for indexing.

## Approval needed

1. The final text, after the owner confirms it matches the test.
2. The posting time, after the 2027-01-11 reading is recorded.

The owner signs in and posts. Neither Claude nor Codex posts or replies.
