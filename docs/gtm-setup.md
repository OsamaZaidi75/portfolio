# GTM + GA4 setup for osamazaidi.com

Current state (31 Dec 2026): GTM container **`GTM-K42S3K3X`** (account
Osama Shahid, container osamazaidi.com, published Version 2) is live. It
holds the GA4 `G-NEBFHDNSVX` Google tag (pageviews) plus a GA4 Event tag
for `button_click` (Custom Event trigger + data-layer variables).
`js/analytics.js` loads gtm.js and pushes every button/link click to
`dataLayer` as `button_click` — exactly once; it no longer calls `gtag()`
directly. The old direct gtag.js head snippet was removed from all pages
so pageviews do not double; do not re-add it (`seo_aeo.ensure_analytics()`
strips it on every rebuild). Legacy specific events that still call
`gtag('event', name, params)` are forwarded by a shim in analytics.js to
`dataLayer` as named events; add a Custom Event trigger + GA4 Event tag
per name in GTM to forward any of them to GA4.

## Event schema: `button_click`

| Parameter | Example | Notes |
|---|---|---|
| `button_text` | `Check answer` | aria-label or visible text, max 80 chars, emails/long numbers scrubbed |
| `button_id` | `prob-check` | empty if none |
| `button_class` | `btn btn-primary` | first 3 classes |
| `link_url` | `https://osamazaidi.com/prep/sql/` | query string dropped; `mailto:`/`tel:` scheme only |
| `page_path` | `/prep/companies/amazon/` | |
| `section` | `Real questions asked at these companies` | nearest section id/label or heading above |
| `element_type` | `a` / `button` | |

Specific events keep their own names and are not duplicated by the generic
one: `cheatsheet_download`, `company_pdf_download`, `funnel_click`, quiz /
poll / slider events. No input values, file names or salary/resume data are
ever sent.

In GA4: Reports → Engagement → Events → `button_click`. Register
`button_text`, `page_path`, `section` as custom dimensions (Admin → Custom
definitions) to break the event down by button.

## How it was set up (done 31 Dec 2026)

1. tagmanager.google.com → Create account/container for `osamazaidi.com`
   (Web). Note the `GTM-XXXXXXX` id.
2. In `js/analytics.js` set `GTM_ID = 'GTM-XXXXXXX'` (one line). The script
   then loads gtm.js itself and stops calling `gtag()` directly.
3. Remove the direct gtag.js snippet from the page head so pageviews do not
   double: generators `~/workspace/prep-build/generate.py` (`head()`) and
   `file_tools.py`, then regenerate. (The `dataLayer` init in analytics.js
   stays.)
4. In GTM create:
   - **Tag:** Google tag / GA4 Configuration, Measurement ID `G-NEBFHDNSVX`,
     trigger: Initialization – All Pages. (This replaces the removed direct
     snippet; pageview comes from here.)
   - **Variables:** Data Layer Variables `button_text`, `button_id`,
     `button_class`, `link_url`, `page_path`, `section`, `element_type`.
   - **Trigger:** Custom Event, event name `button_click`.
   - **Tag:** GA4 Event, event name `button_click`, parameters mapped from
     the variables above, trigger = the custom event.
   - Optional later: same pattern for `cheatsheet_download`,
     `company_pdf_download`, `funnel_click` (they are gtag-only today; add a
     dataLayer push next to each gtag call when migrating them).
5. Preview in GTM Tag Assistant: click Run / Check answer / a download
   button — one `button_click` per click, parameters filled, single
   pageview. Then publish the container.

## Event schema: `download` (added 31 Dec 2026)

Every download action pushes this to `dataLayer` **in addition to**
`button_click`. Covered: cheatsheet PDFs, company PDFs, resume download,
file-tool outputs (merged/split/compressed/converted/images ZIP/photo —
blob `a[download]`, including auto-downloads), ATS print/save-PDF, and any
`.pdf/.zip/.docx/...` link. Existing `cheatsheet_download`,
`company_pdf_download`, `file_tool_download` keep firing under their own
names — no same-name double count.

| Parameter | Example | Notes |
|---|---|---|
| `file_name` | `amazon-data-engineer-interview-questions.pdf` | site files only; tool outputs send `<tool>-output.<ext>` (e.g. `merge-pdf-output.pdf`) — the user's own file name is NEVER sent |
| `file_type` | `pdf` / `zip` / `docx` / `jpg` | extension |
| `download_type` | `cheatsheet` / `company_pdf` / `resume` / `tool_output` / `other` | |
| `button_text` | `Download these 77 questions as PDF` | scrubbed, max 80 chars |
| `page_path` | `/prep/companies/amazon/` | |

### GTM setup needed for `download` (one-time, in GTM UI)

1. **Variables:** Data Layer Variables `file_name`, `file_type`,
   `download_type` (`button_text`, `page_path` already exist).
2. **Trigger:** Custom Event, event name `download` (name it
   `CE - download`).
3. **Tag:** GA4 Event, Measurement ID `G-NEBFHDNSVX`, event name
   `download`, parameters `file_name={{file_name}}`,
   `file_type={{file_type}}`, `download_type={{download_type}}`,
   `button_text={{button_text}}`, `page_path={{page_path}}`,
   trigger = `CE - download`. Publish.
4. In GA4 register `download_type`, `file_name`, `file_type` as custom
   dimensions (Admin → Custom definitions) to break downloads down.
   (GA4 enhanced measurement also auto-fires `file_download` for file
   links; this explicit `download` event is the one with download_type —
   mark only one of them as a key event to avoid double-counting goals.)
