/* osamazaidi.com click analytics — GA4 now, GTM-ready.
 *
 * Every button / link / [role=button] click sends ONE generic event:
 *   dataLayer.push({event:'button_click', button_text, button_id,
 *                   button_class, link_url, page_path, section, element_type})
 *   gtag('event','button_click',{...same params})   -> GA4 G-NEBFHDNSVX
 * Existing specific events (cheatsheet_download, company_pdf_download,
 * funnel_click, ...) keep firing under their own names; this generic event
 * has a different name, so nothing double-counts under one name.
 *
 * GTM: no container exists for this site yet, so GTM_ID is empty and no
 * GTM script loads. When Osama creates one: set GTM_ID below to 'GTM-XXXX'
 * AND remove the direct gtag.js snippet from the page <head> (generators:
 * generate.py head(), file_tools.py) so pageviews don't double. With GTM_ID
 * set, this file loads gtm.js and stops calling gtag() directly — the GTM
 * GA4 tag then sends button_click from the dataLayer push. Full steps:
 * docs/gtm-setup.md in the repo.
 *
 * Privacy: never sends input values, file names, resume/salary data.
 * Button text is truncated and scrubbed of emails / long numbers;
 * link_url drops query strings; mailto:/tel: keep only the scheme.
 */
(function () {
  'use strict';
  if (window.__ozAnalytics) return;
  window.__ozAnalytics = true;

  var GTM_ID = ''; /* <-- paste 'GTM-XXXX' here when the container exists */

  window.dataLayer = window.dataLayer || [];

  if (GTM_ID) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(s);
  }

  function scrub(text, max) {
    if (!text) return '';
    return String(text)
      .replace(/\s+/g, ' ')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
      .replace(/\d[\d\s-]{5,}\d/g, '[number]')
      .trim()
      .slice(0, max || 80);
  }

  function cleanUrl(el) {
    var href = el.getAttribute && el.getAttribute('href');
    if (!href) return '';
    if (/^mailto:/i.test(href)) return 'mailto:';
    if (/^tel:/i.test(href)) return 'tel:';
    try {
      var u = new URL(href, location.href);
      return scrub(u.origin + u.pathname + u.hash, 200);
    } catch (e) {
      return scrub(href.split('?')[0], 200);
    }
  }

  function sectionOf(el) {
    var host = el.closest && el.closest('[data-section],section,article,header,footer,nav,main');
    if (host) {
      var named = host.getAttribute('data-section') || host.id ||
        host.getAttribute('aria-label');
      if (named) return scrub(named, 60);
      if (/^(HEADER|FOOTER|NAV)$/.test(host.tagName)) return host.tagName.toLowerCase();
    }
    var heads = document.querySelectorAll('h1,h2,h3');
    var best = '';
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) {
        best = heads[i].textContent;
      } else break;
    }
    return scrub(best, 60);
  }

  var lastEl = null, lastAt = 0;

  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest &&
      ev.target.closest('a,button,[role="button"],input[type="button"],input[type="submit"]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;

    /* one event per physical click, even if handlers re-dispatch */
    var now = Date.now();
    if (el === lastEl && now - lastAt < 300) return;
    lastEl = el; lastAt = now;

    var isInput = el.tagName === 'INPUT';
    var text = scrub(
      el.getAttribute('aria-label') ||
      (isInput ? '' : (el.innerText || el.textContent)) ||
      el.getAttribute('title') || '', 80);

    var params = {
      button_text: text,
      button_id: scrub(el.id || '', 60),
      button_class: scrub(String(el.className || '').split(/\s+/).slice(0, 3).join(' '), 80),
      link_url: cleanUrl(el),
      page_path: location.pathname,
      section: sectionOf(el),
      element_type: el.tagName.toLowerCase()
    };

    var payload = { event: 'button_click' };
    for (var k in params) payload[k] = params[k];
    window.dataLayer.push(payload);

    /* Direct GA4 until GTM takes over (see header note). */
    if (!GTM_ID && typeof window.gtag === 'function') {
      window.gtag('event', 'button_click', params);
    }
  }, true);
})();
