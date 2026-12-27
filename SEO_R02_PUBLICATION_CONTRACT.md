# SEO-R02: stable bilingual publication (#63)

## Reproduced problem

Translation readiness compares every displayed English string with a reviewed dictionary. Before this change, one edited or added English string on a published product had these effects:

- its Traditional Chinese page returned 404
- every Chinese comparison containing that product returned 404
- the English pages and the sitemap dropped the language pair
- the Chinese Hidden Gems page became noindex

The previous rendered-page test asserted this as intended behavior ("A live evidence text change must remove only the stale Chinese equivalent"). It is a route-stability risk. It is not evidence that this caused the November indexing drop in #29.

## Contract

| State | Chinese page | English page | hreflang and sitemap |
|---|---|---|---|
| Published, fully translated | 200 | 200 | Both languages |
| Published, translation pending | 200 with a notice. Descriptive text of the changed product is replaced by a "translation pending" label | 200 | Both languages |
| Read failure | 5xx, retryable | 5xx, retryable | Sitemap returns 503 with Retry-After, never a partial list |
| Unpublished, withdrawn, or fewer than three qualified products | 404 | 404 | Removed |
| Not registered for Chinese | 404 | 200 | English only |

- The Chinese page never shows English text as Chinese, an older translation as current, or a silent gap. Sources, dates, order and eligibility still come from the live record.
- A product's description, prices, limits, comparison notes and hand-written guide copy restate each other. They are treated as one reviewed unit: if any of them changes, all of that product's descriptive Chinese text shows the pending label. Names, yes/no facts, sources and dates stay.
- After an edit, review the product's Chinese translations and its hand-written guide copy together, in one change. Adding only the dictionary entry would bring older guide copy back. That dependency existed before this change.
- The English guide pages have the same kind of hand-written copy and are not covered by this check. That is existing behavior and is not changed here. When a price, quota or limit changes, update the English guide copy in the same edit.
- A stored "last verified snapshot" was not added. It could present withdrawn or outdated facts as current, and it would need new storage and an expiry policy.
- Chinese search still fails closed when a result is not fully translated. It is a noindex feature, not a published route.
- Editorial guards are unchanged: publication status, approval, evidence confidence and the three-product minimum.

## Monitoring

A pending translation logs `[i18n] zh-Hant translation pending` with the page type and slug. A failed sitemap logs `[sitemap] inventory unavailable`. Both go to the server log only. The person editing English source text should treat the first message as a translation task.

## Verification

- `node --test scripts/locale-publication.test.mjs`: unit contract for every fixture product.
- `node scripts/locale-render.test.mjs`: builds an isolated site on fixture data and checks status, canonical, hreflang and sitemap together for an untranslated edit, total and partial read failures, withdrawal and recovery. This harness no longer built on `main` after the locale header route was added, because it forced webpack. It now uses the same bundler as production.
- The R01 audit against a local production build reading the public production data: see the result in the pull request.

## Release notes

- Common intervention: this is a sitewide technical repair that applies to cohorts A and B equally. Log its production date separately from R03 and R04. No cohort copy or targeted link changes here.
- Before release: run the R01 audit and keep the output. After release: run it again and compare.
- Rollback: revert this pull request. There is no database migration and no stored state.
