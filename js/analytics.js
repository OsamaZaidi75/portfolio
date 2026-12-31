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
 * GTM container GTM-K42S3K3X (account Osama Shahid) loads from here and
 * sends GA4 G-NEBFHDNSVX pageviews + button_click. The direct gtag.js head
 * snippet was removed 31 Dec 2026 so pageviews don't double; do not re-add
 * it (seo_aeo.ensure_analytics strips it on rebuild). This file no longer
 * calls gtag() for button_click — GTM's GA4 event tag sends it from the
 * dataLayer push, exactly once. Full setup: docs/gtm-setup.md.
 *
 * Privacy: never sends input values, file names, resume/salary data.
 * Button text is truncated and scrubbed of emails / long numbers;
 * link_url drops query strings; mailto:/tel: keep only the scheme.
 *
 * Downloads: every download action ALSO pushes
 *   {event:'download', file_name, file_type, download_type,
 *    button_text, page_path}
 * download_type: cheatsheet | company_pdf | resume | tool_output | other.
 * Site PDF names are sent; file-tool outputs (blob/data URLs) never send
 * the user's file name — file_name is "<tool>-output.<ext>" only.
 * Existing cheatsheet_download / company_pdf_download / file_tool_download
 * keep firing under their own names; no same-name double count.
 */
(function () {
  'use strict';
  if (window.__ozAnalytics) return;
  window.__ozAnalytics = true;

  var GTM_ID = 'GTM-K42S3K3X'; /* osamazaidi.com container, published 31 Dec 2026 */

  window.dataLayer = window.dataLayer || [];

  /* Legacy specific events (cheatsheet_download, company_pdf_download,
   * funnel_click, quiz/poll/tool events) still call gtag('event', name,
   * params). With the direct gtag.js snippet gone, forward those calls to
   * dataLayer as named events so nothing errors and GTM can pick them up
   * with a Custom Event trigger per name. */
  if (typeof window.gtag !== 'function') {
    window.gtag = function (cmd, name, params) {
      if (cmd !== 'event' || !name) return;
      var payload = { event: name };
      if (params) for (var k in params) payload[k] = params[k];
      window.dataLayer.push(payload);
    };
  }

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

  var DOWNLOAD_EXTS = /^(pdf|zip|docx?|xlsx?|pptx?|csv|txt|jpe?g|png|gif|webp|svg|mp4|mp3|wav)$/;

  /* Classify a click as a download, or return null. Covers anchor links
   * to files, a[download], and file-tool outputs (blob:/data: anchors,
   * including programmatic a.click() auto-downloads, which still bubble
   * to this capture listener). */
  function downloadInfo(el, text) {
    if (el.tagName !== 'A') {
      /* ATS "Print / save PDF" — a download in intent */
      if (el.id === 'ats-print') {
        return { file_name: 'ats-score-summary.pdf', file_type: 'pdf',
                 download_type: 'other' };
      }
      return null;
    }
    var href = el.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#') return null;
    var isBlob = /^(blob:|data:)/i.test(href);
    var path = '', ext = '';
    if (!isBlob) {
      try { path = new URL(href, location.href).pathname; }
      catch (e) { path = href.split(/[?#]/)[0]; }
      var m = path.toLowerCase().match(/\.([a-z0-9]+)$/);
      ext = m ? m[1] : '';
    }
    var dlName = el.getAttribute('download');
    if (!isBlob && dlName == null && !DOWNLOAD_EXTS.test(ext)) return null;
    if (isBlob && dlName == null && el.id !== 'ft-download') return null;

    if (isBlob || el.id === 'ft-download' || /^\/tools\//.test(location.pathname)) {
      /* tool output: NEVER the user's file name, tool + type only */
      var tool = (location.pathname.split('/').filter(Boolean).pop() || 'tool');
      var outExt = '';
      if (dlName) {
        var dm = String(dlName).toLowerCase().match(/\.([a-z0-9]+)$/);
        if (dm && DOWNLOAD_EXTS.test(dm[1])) outExt = dm[1];
      }
      outExt = outExt || ext || 'file';
      return { file_name: scrub(tool, 40) + '-output.' + outExt,
               file_type: outExt, download_type: 'tool_output' };
    }
    var base = scrub(decodeURIComponent(path.split('/').pop() || ''), 100);
    var type = 'other';
    if (/\/prep\/cheatsheets\//.test(path)) type = 'cheatsheet';
    else if (/\/prep\/companies\//.test(path) && ext === 'pdf') type = 'company_pdf';
    else if (/resume|cv/i.test(base)) type = 'resume';
    return { file_name: base, file_type: ext || 'file', download_type: type };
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

    var dl = downloadInfo(el, text);

    /* Programmatic auto-download anchors (blob, no visible text) are not
     * a button the user pressed — the Convert/Run click already counted.
     * They still fire 'download' below. */
    var synthetic = dl && !text && el.tagName === 'A' &&
      /^(blob:|data:)/i.test(el.getAttribute('href') || '');

    if (!synthetic) {
      var payload = { event: 'button_click' };
      for (var k in params) payload[k] = params[k];
      window.dataLayer.push(payload);
    }

    if (dl) {
      window.dataLayer.push({
        event: 'download',
        file_name: dl.file_name,
        file_type: dl.file_type,
        download_type: dl.download_type,
        button_text: text,
        page_path: location.pathname
      });
    }

    /* Direct GA4 until GTM takes over (see header note). */
    if (!GTM_ID && typeof window.gtag === 'function') {
      window.gtag('event', 'button_click', params);
    }
  }, true);
})();
