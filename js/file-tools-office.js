/*
 * file-tools-office.js — Office document tools for osamazaidi.com
 * Tools (selected by document.body.dataset.tool):
 *   word-to-pdf, pdf-to-word, ppt-to-pdf
 * Libraries are loaded before this script via CDN globals:
 *   mammoth, pdfjsLib (pdf.js, workerSrc set by the page), JSZip, html2pdf.
 * Everything runs locally in the browser. Files never leave your device.
 */
(function () {
  'use strict';

  var TOOL = (document.body && document.body.dataset && document.body.dataset.tool) || '';

  /* ---------------- small helpers ---------------- */

  function $(id) { return document.getElementById(id); }

  function ga(eventName) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, { tool: TOOL });
      }
    } catch (e) { /* analytics must never break a tool */ }
  }

  function fmtSize(bytes) {
    if (!isFinite(bytes) || bytes < 0) return '0 KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function baseName(name) {
    var n = String(name || 'file').replace(/\.[^.]+$/, '');
    n = n.replace(/[\\/:*?"<>|]+/g, '-').trim();
    return n || 'file';
  }

  function setStatus(msg, isError) {
    var el = $('ft-status');
    if (!el) return;
    el.textContent = msg || '';
    if (isError) el.setAttribute('data-error', 'true');
    else el.removeAttribute('data-error');
  }

  function ftError(message) {
    var e = new Error(message);
    e.__ftPlain = true;
    return e;
  }

  function plainError(err, fallback) {
    if (err && err.__ftPlain) return err.message;
    return fallback || 'Something went wrong. Please try another file.';
  }

  function requireLib(name, globalName) {
    if (typeof window[globalName] === 'undefined') {
      throw ftError('A required library (' + name + ') failed to load. Please refresh the page and try again.');
    }
    return window[globalName];
  }

  function escapeXml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  var lastDownloadUrl = null;

  function hideDownload() {
    var el = $('ft-download');
    if (!el) return;
    el.hidden = true;
    if (el.style) el.style.display = 'none';
  }

  function triggerDownload(url, filename) {
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Point #ft-download at the finished blob (or auto-download if the page
  // has no download element).
  function prepareDownload(blob, filename, label) {
    if (lastDownloadUrl) {
      try { URL.revokeObjectURL(lastDownloadUrl); } catch (e) {}
      lastDownloadUrl = null;
    }
    var url = URL.createObjectURL(blob);
    var el = $('ft-download');
    if (!el) {
      ga('file_tool_download');
      triggerDownload(url, filename);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return;
    }
    lastDownloadUrl = url;
    if (el.tagName === 'A') {
      el.href = url;
      el.setAttribute('download', filename);
      el.removeAttribute('onclick');
      el.onclick = null;
      el.textContent = label || ('Download ' + filename);
      if (!el.dataset.ftGaBound) {
        el.dataset.ftGaBound = '1';
        el.addEventListener('click', function () { ga('file_tool_download'); });
      }
    } else {
      el.textContent = label || ('Download ' + filename);
      el.onclick = function () {
        ga('file_tool_download');
        triggerDownload(url, filename);
      };
    }
    el.hidden = false;
    if (el.style) el.style.display = '';
  }

  /* ---------------- core: Word (.docx) to HTML ---------------- */

  async function docxToHtml(file) {
    var mammoth = requireLib('mammoth', 'mammoth');
    if (!file) throw ftError('Please choose a Word (.docx) file.');
    var result;
    try {
      result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    } catch (e) {
      throw ftError('Could not read "' + (file.name || 'that file') + '". ' +
        'Make sure it is a .docx file (older .doc files are not supported).');
    }
    return result.value || '';
  }

  var PREVIEW_STYLE =
    '#ft-preview{max-width:794px;margin:0 auto;padding:40px;background:#fff;color:#111;' +
    'font-family:Georgia,"Times New Roman",serif;font-size:16px;line-height:1.55;' +
    'box-sizing:border-box;overflow-wrap:break-word}' +
    '#ft-preview h1,#ft-preview h2,#ft-preview h3,#ft-preview h4,' +
    '#ft-preview h5,#ft-preview h6{font-family:Arial,Helvetica,sans-serif;line-height:1.25}' +
    '#ft-preview p{margin:0 0 12px}' +
    '#ft-preview img{max-width:100%;height:auto}' +
    '#ft-preview table{border-collapse:collapse;width:100%;margin:0 0 16px}' +
    '#ft-preview th,#ft-preview td{border:1px solid #999;padding:6px 8px;' +
    'text-align:left;vertical-align:top}' +
    '#ft-preview ul,#ft-preview ol{margin:0 0 12px;padding-left:28px}' +
    '#ft-preview a{color:#1a56db}' +
    '#ft-preview .ft-slide{border:1px solid #ddd;padding:32px;margin:0 0 24px;' +
    'background:#fff;page-break-after:always;break-after:page;box-sizing:border-box}' +
    '#ft-preview .ft-slide:last-child{page-break-after:auto;break-after:auto}' +
    '#ft-preview .ft-slide h2{margin:0 0 16px;font-size:28px}' +
    '#ft-preview .ft-slide img{display:block;max-width:100%;max-height:420px;' +
    'margin:16px auto}';

  function stylePreview(preview) {
    // Inline style injection so the styling travels with the preview node
    // when html2pdf renders it.
    var style = document.createElement('style');
    style.textContent = PREVIEW_STYLE;
    preview.appendChild(style);
  }

  /* ---------------- core: PDF to Word (.docx) ---------------- */

  // Group pdf.js text items into lines (by y), then lines into paragraphs
  // (by vertical gap). Returns an array of pages; each page is an array of
  // paragraph strings.
  function itemsToParagraphs(items) {
    var cleaned = [];
    (items || []).forEach(function (item) {
      if (typeof item.str !== 'string') return;
      var t = item.transform || [1, 0, 0, 1, 0, 0];
      cleaned.push({
        str: item.str,
        x: t[4],
        y: t[5],
        width: item.width || 0,
        height: item.height || Math.abs(t[3]) || 10
      });
    });
    if (!cleaned.length) return [];

    // Top of page first (PDF y grows upwards), then left to right.
    cleaned.sort(function (a, b) {
      if (Math.abs(b.y - a.y) > 2) return b.y - a.y;
      return a.x - b.x;
    });

    var lines = [];
    cleaned.forEach(function (item) {
      var line = lines[lines.length - 1];
      var tol = line ? Math.max(2, Math.max(line.height, item.height) * 0.5) : 0;
      if (line && Math.abs(item.y - line.y) <= tol) {
        line.items.push(item);
        line.height = Math.max(line.height, item.height);
      } else {
        lines.push({ y: item.y, height: item.height, items: [item] });
      }
    });

    lines.forEach(function (line) {
      line.items.sort(function (a, b) { return a.x - b.x; });
      var text = '';
      var prev = null;
      line.items.forEach(function (item) {
        if (prev) {
          var gap = item.x - (prev.x + prev.width);
          var needSpace = gap > Math.max(1.5, item.height * 0.2) &&
            !/\s$/.test(text) && !/^\s/.test(item.str);
          if (needSpace) text += ' ';
        }
        text += item.str;
        prev = item;
      });
      line.text = text.replace(/\s+/g, ' ').trim();
    });
    lines = lines.filter(function (l) { return l.text; });
    if (!lines.length) return [];

    var paragraphs = [];
    var current = lines[0].text;
    for (var i = 1; i < lines.length; i++) {
      var gapY = lines[i - 1].y - lines[i].y;
      var bigGap = gapY > Math.max(16, lines[i - 1].height * 1.9);
      if (bigGap) {
        paragraphs.push(current);
        current = lines[i].text;
      } else if (/[A-Za-z]-$/.test(current) && /^[a-z]/.test(lines[i].text)) {
        current = current.slice(0, -1) + lines[i].text; // de-hyphenate
      } else {
        current += ' ' + lines[i].text;
      }
    }
    paragraphs.push(current);
    return paragraphs;
  }

  async function extractPdfParagraphs(file) {
    var pdfjsLib = requireLib('pdf.js', 'pdfjsLib');
    if (!file) throw ftError('Please choose a PDF file.');
    var data = new Uint8Array(await file.arrayBuffer());
    var pdf;
    try {
      pdf = await pdfjsLib.getDocument({ data: data }).promise;
    } catch (e) {
      throw ftError('Could not read "' + (file.name || 'that file') + '". It may be damaged or password-protected.');
    }
    var pages = [];
    try {
      for (var n = 1; n <= pdf.numPages; n++) {
        var page = await pdf.getPage(n);
        var tc = await page.getTextContent();
        pages.push(itemsToParagraphs(tc.items));
        page.cleanup();
      }
    } finally {
      try { await pdf.destroy(); } catch (e) {}
    }
    return pages;
  }

  function buildDocumentXml(pages) {
    var body = '';
    pages.forEach(function (paragraphs, pageIdx) {
      if (!paragraphs.length) {
        body += '<w:p/>';
      }
      paragraphs.forEach(function (text) {
        body += '<w:p><w:r><w:t xml:space="preserve">' +
          escapeXml(text) + '</w:t></w:r></w:p>';
      });
      if (pageIdx < pages.length - 1) {
        body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      }
    });
    body += '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>' +
      '</w:sectPr>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<w:body>' + body + '</w:body></w:document>';
  }

  async function buildDocx(pages) {
    var JSZip = requireLib('JSZip', 'JSZip');
    var zip = new JSZip();
    zip.file('[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ' +
      'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>');
    zip.file('_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" ' +
      'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" ' +
      'Target="word/document.xml"/></Relationships>');
    zip.file('word/document.xml', buildDocumentXml(pages));
    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  async function pdfToWord(file) {
    var pages = await extractPdfParagraphs(file);
    return buildDocx(pages);
  }

  /* ---------------- core: PowerPoint (.pptx) to slides ---------------- */

  var IMAGE_MIME = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp',
    svg: 'image/svg+xml'
  };

  function resolveZipPath(baseDir, target) {
    var parts = (baseDir + '/' + target).split('/');
    var out = [];
    parts.forEach(function (part) {
      if (!part || part === '.') return;
      if (part === '..') out.pop();
      else out.push(part);
    });
    return out.join('/');
  }

  function parseXml(xmlText, what) {
    var doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) {
      throw ftError('Could not read ' + what + ' inside that presentation. The file may be damaged.');
    }
    return doc;
  }

  // All elements with the given qualified name, falling back to local name.
  function elementsByName(doc, qualified, local) {
    var found = doc.getElementsByTagName(qualified);
    if (found.length) return Array.prototype.slice.call(found);
    var all = doc.getElementsByTagName('*');
    var out = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].localName === local) out.push(all[i]);
    }
    return out;
  }

  async function pptxToSlides(file) {
    var JSZip = requireLib('JSZip', 'JSZip');
    if (!file) throw ftError('Please choose a PowerPoint (.pptx) file.');
    var zip;
    try {
      zip = await JSZip.loadAsync(await file.arrayBuffer());
    } catch (e) {
      throw ftError('Could not read "' + (file.name || 'that file') + '". ' +
        'Make sure it is a .pptx file (older .ppt files are not supported).');
    }

    var slidePaths = Object.keys(zip.files)
      .filter(function (p) { return /^ppt\/slides\/slide\d+\.xml$/.test(p); })
      .sort(function (a, b) {
        var na = parseInt(a.match(/slide(\d+)\.xml$/)[1], 10);
        var nb = parseInt(b.match(/slide(\d+)\.xml$/)[1], 10);
        return na - nb;
      });
    if (!slidePaths.length) {
      throw ftError('No slides were found in that file. Make sure it is a .pptx presentation.');
    }

    var slides = [];
    for (var s = 0; s < slidePaths.length; s++) {
      var path = slidePaths[s];
      var num = path.match(/slide(\d+)\.xml$/)[1];
      var xml = await zip.file(path).async('string');
      var doc = parseXml(xml, 'slide ' + num);

      // Text: a:p paragraphs, each made of a:t runs.
      var paragraphs = [];
      elementsByName(doc, 'a:p', 'p').forEach(function (p) {
        var text = '';
        var runs = p.getElementsByTagName('a:t');
        if (!runs.length) {
          var all = p.getElementsByTagName('*');
          for (var i = 0; i < all.length; i++) {
            if (all[i].localName === 't') text += all[i].textContent;
            else if (all[i].localName === 'br') text += ' ';
          }
        } else {
          for (var j = 0; j < runs.length; j++) text += runs[j].textContent;
        }
        text = text.replace(/\s+/g, ' ').trim();
        if (text) paragraphs.push(text);
      });

      // Images: ppt/slides/_rels/slideN.xml.rels -> ppt/media/...
      var images = [];
      var relsEntry = zip.file('ppt/slides/_rels/slide' + num + '.xml.rels');
      if (relsEntry) {
        var relsDoc = parseXml(await relsEntry.async('string'), 'slide ' + num + ' relationships');
        var rels = relsDoc.getElementsByTagName('Relationship');
        for (var r = 0; r < rels.length; r++) {
          var type = rels[r].getAttribute('Type') || '';
          var target = rels[r].getAttribute('Target') || '';
          if (!/\/image$/.test(type) && target.indexOf('media/') === -1) continue;
          var ext = (target.split('.').pop() || '').toLowerCase();
          if (!IMAGE_MIME[ext]) continue; // e.g. emf/wmf cannot render in a browser
          var mediaPath = resolveZipPath('ppt/slides', target.replace(/^\//, ''));
          var media = zip.file(mediaPath) || zip.file(target.replace(/^\//, ''));
          if (!media) continue;
          var b64 = await media.async('base64');
          images.push('data:' + IMAGE_MIME[ext] + ';base64,' + b64);
        }
      }

      slides.push({
        title: paragraphs.length ? paragraphs[0] : ('Slide ' + (s + 1)),
        lines: paragraphs.slice(1),
        images: images
      });
    }
    return slides;
  }

  /* ---------------- test hooks ---------------- */

  window.__ftOfficeTest = {
    pdfToWord: pdfToWord,
    pptxToSlides: pptxToSlides,
    docxToHtml: docxToHtml
  };

  /* ---------------- UI wiring ---------------- */

  function init() {
    var input = $('ft-file');
    var runBtn = $('ft-run');
    if (!input || !runBtn) return;

    var currentFile = null;
    var previewReadyFor = null; // file whose preview is currently rendered

    hideDownload();

    var EXPECTED = {
      'word-to-pdf': { test: /\.docx$/i, label: 'a Word (.docx) file' },
      'pdf-to-word': { test: /\.pdf$/i, label: 'a PDF file' },
      'ppt-to-pdf': { test: /\.pptx$/i, label: 'a PowerPoint (.pptx) file' }
    };

    async function renderWordPreview(file) {
      var preview = $('ft-preview');
      var html = await docxToHtml(file);
      if (preview) {
        preview.innerHTML = html || '<p><em>This document appears to be empty.</em></p>';
        stylePreview(preview);
      }
      previewReadyFor = file;
      return html;
    }

    async function renderPptPreview(file) {
      var preview = $('ft-preview');
      var slides = await pptxToSlides(file);
      if (preview) {
        preview.innerHTML = '';
        slides.forEach(function (slide, idx) {
          var div = document.createElement('div');
          div.className = 'ft-slide';

          var h = document.createElement('h2');
          h.textContent = slide.title;
          div.appendChild(h);

          if (slide.lines.length) {
            var ul = document.createElement('ul');
            slide.lines.forEach(function (line) {
              var li = document.createElement('li');
              li.textContent = line;
              ul.appendChild(li);
            });
            div.appendChild(ul);
          }

          slide.images.forEach(function (src) {
            var img = document.createElement('img');
            img.src = src;
            img.alt = 'Image from slide ' + (idx + 1);
            div.appendChild(img);
          });

          preview.appendChild(div);
        });
        stylePreview(preview);
      }
      previewReadyFor = file;
      return slides;
    }

    async function acceptFile(file) {
      if (!file) return;
      var expected = EXPECTED[TOOL];
      if (expected && !expected.test.test(file.name || '')) {
        setStatus('"' + file.name + '" does not look like ' + expected.label +
          '. Please choose ' + expected.label + '.', true);
        return;
      }
      currentFile = file;
      previewReadyFor = null;
      hideDownload();
      setStatus(file.name + ' (' + fmtSize(file.size) + ') selected.');

      // Show a preview straight away for the two preview-based tools.
      if (TOOL === 'word-to-pdf' || TOOL === 'ppt-to-pdf') {
        runBtn.disabled = true;
        try {
          setStatus('Reading ' + file.name + '...');
          if (TOOL === 'word-to-pdf') {
            await renderWordPreview(file);
            setStatus('Preview ready. Layout is approximated — complex formatting, ' +
              'headers/footers and exact page breaks may differ from Word. ' +
              'Click the button to create the PDF.');
          } else {
            var slides = await renderPptPreview(file);
            setStatus('Preview ready — ' + slides.length +
              (slides.length === 1 ? ' slide' : ' slides') +
              '. This keeps the text and images in a clean layout; the original ' +
              'design, theme and animations are not preserved. Click the button to create the PDF.');
          }
        } catch (err) {
          currentFile = null;
          setStatus(plainError(err), true);
        } finally {
          runBtn.disabled = false;
        }
      }
    }

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.value = ''; // allow re-selecting the same file
      acceptFile(file);
    });

    var drop = $('ft-drop');
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) {
          e.preventDefault();
          drop.classList.add('ft-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) {
          e.preventDefault();
          drop.classList.remove('ft-dragover');
        });
      });
      drop.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files.length) {
          acceptFile(e.dataTransfer.files[0]);
        }
      });
    }

    /* ----- per-tool run actions ----- */

    async function runWordToPdf() {
      if (!currentFile) throw ftError('Please choose a Word (.docx) file first.');
      var html2pdf = requireLib('html2pdf', 'html2pdf');
      var preview = $('ft-preview');
      if (!preview) throw ftError('The preview area is missing from this page.');
      if (previewReadyFor !== currentFile) {
        setStatus('Reading ' + currentFile.name + '...');
        await renderWordPreview(currentFile);
      }
      var filename = baseName(currentFile.name) + '.pdf';
      setStatus('Creating your PDF... Layout is approximated, so complex formatting ' +
        'may differ slightly from Word.');
      await html2pdf().set({
        margin: 10,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).from(preview).save();
      ga('file_tool_download');
      setStatus('Done. ' + filename + ' has been downloaded.');
    }

    async function runPdfToWord() {
      if (!currentFile) throw ftError('Please choose a PDF file first.');
      setStatus('Extracting text from ' + currentFile.name + '...');
      var pages = await extractPdfParagraphs(currentFile);
      var blob = await buildDocx(pages);
      var filename = baseName(currentFile.name) + '.docx';
      var totalChars = pages.reduce(function (sum, paras) {
        return sum + paras.join(' ').length;
      }, 0);
      prepareDownload(blob, filename);
      if (!totalChars) {
        setStatus('No selectable text was found in this PDF — it is probably a ' +
          'scanned document, which needs OCR. The Word file below will be empty.', true);
      } else {
        setStatus('Done. Your Word file is ' + fmtSize(blob.size) +
          ' — click Download to save it. Text and paragraphs are kept; images, ' +
          'tables and exact layout are not.');
      }
    }

    async function runPptToPdf() {
      if (!currentFile) throw ftError('Please choose a PowerPoint (.pptx) file first.');
      var html2pdf = requireLib('html2pdf', 'html2pdf');
      var preview = $('ft-preview');
      if (!preview) throw ftError('The preview area is missing from this page.');
      if (previewReadyFor !== currentFile) {
        setStatus('Reading ' + currentFile.name + '...');
        await renderPptPreview(currentFile);
      }
      var filename = baseName(currentFile.name) + '.pdf';
      setStatus('Creating your PDF... Text and images are kept in a clean layout; ' +
        'the original design and animations are not preserved.');
      await html2pdf().set({
        margin: 10,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
        pagebreak: { mode: ['css', 'legacy'] }
      }).from(preview).save();
      ga('file_tool_download');
      setStatus('Done. ' + filename + ' has been downloaded.');
    }

    var runners = {
      'word-to-pdf': runWordToPdf,
      'pdf-to-word': runPdfToWord,
      'ppt-to-pdf': runPptToPdf
    };

    runBtn.addEventListener('click', async function () {
      var runner = runners[TOOL];
      if (!runner) return;
      ga('file_tool_use');
      runBtn.disabled = true;
      try {
        await runner();
      } catch (err) {
        setStatus(plainError(err), true);
      } finally {
        runBtn.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
