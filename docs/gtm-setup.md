# GTM + GA4 setup for osamazaidi.com

Current state (31 Dec 2026): direct GA4 `G-NEBFHDNSVX` via gtag.js in every
page head. No GTM container exists for this site yet (do not reuse any other
site's container). `js/analytics.js` already pushes every button/link click
to `dataLayer` and to GA4 as `button_click`, so events show in GA4 today.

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

## When the GTM container is created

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
