/*
 * file-tools-pdf.js — PDF tools for osamazaidi.com
 * Tools (selected by document.body.dataset.tool):
 *   merge-pdf, split-pdf, images-to-pdf, pdf-to-images, compress-pdf, pdf-to-ppt
 * Libraries are loaded before this script via CDN globals:
 *   PDFLib (pdf-lib), pdfjsLib (pdf.js, workerSrc set by the page),
 *   JSZip, PptxGenJS.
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

  function plainError(err, fallback) {
    if (err && err.__ftPlain) return err.message;
    return fallback || 'Something went wrong. Please try another file.';
  }

  function ftError(message) {
    var e = new Error(message);
    e.__ftPlain = true;
    return e;
  }

  function requireLib(name, globalName) {
    if (typeof window[globalName] === 'undefined') {
      throw ftError('A required library (' + name + ') failed to load. Please refresh the page and try again.');
    }
    return window[globalName];
  }

  var lastDownloadUrl = null;

  function hideDownload() {
    var el = $('ft-download');
    if (!el) return;
    el.hidden = true;
    if (el.style) el.style.display = 'none';
  }

  // Point #ft-download at the finished blob (or auto-download if the page
  // has no download element). Returns nothing.
  function prepareDownload(blob, filename, label) {
    if (lastDownloadUrl) {
      try { URL.revokeObjectURL(lastDownloadUrl); } catch (e) {}
      lastDownloadUrl = null;
    }
    var url = URL.createObjectURL(blob);
    var el = $('ft-download');
    if (!el) {
      triggerDownload(url, filename);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return;
    }
    lastDownloadUrl = url;
    if (el.tagName === 'A') {
      el.href = url;
      el.setAttribute('download', filename);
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

  function triggerDownload(url, filename) {
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function isPdfFile(file) {
    return /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
  }

  function isImageFile(file) {
    return /^image\//.test(file.type || '') ||
      /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || '');
  }

  /* ---------------- core: merge ---------------- */

  async function merge(files) {
    var PDFLib = requireLib('pdf-lib', 'PDFLib');
    if (!files || !files.length) throw ftError('Please choose at least one PDF file.');
    var out = await PDFLib.PDFDocument.create();
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var src;
      try {
        src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
      } catch (e) {
        throw ftError('Could not read "' + (file.name || 'a file') + '". It may be damaged or password-protected.');
      }
      var pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(function (p) { out.addPage(p); });
    }
    var bytes = await out.save();
    return new Blob([bytes], { type: 'application/pdf' });
  }

  /* ---------------- core: split ---------------- */

  // Parse "1-3,5,8-" into a de-duplicated list of 0-based page indices,
  // in the order given. Throws plain-English errors.
  function parseRange(range, pageCount) {
    var text = String(range == null ? '' : range).trim();
    if (!text) {
      throw ftError('Please enter the pages to extract, for example "1-3,5".');
    }
    var seen = {};
    var indices = [];
    function add(pageNum) {
      if (pageNum < 1 || pageNum > pageCount) {
        throw ftError('Page ' + pageNum + ' does not exist — this PDF has ' +
          pageCount + (pageCount === 1 ? ' page.' : ' pages.'));
      }
      if (!seen[pageNum]) {
        seen[pageNum] = true;
        indices.push(pageNum - 1);
      }
    }
    var parts = text.split(',');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var single = part.match(/^(\d+)$/);
      var span = part.match(/^(\d*)\s*-\s*(\d*)$/);
      if (single) {
        add(parseInt(single[1], 10));
      } else if (span && (span[1] || span[2])) {
        var from = span[1] ? parseInt(span[1], 10) : 1;
        var to = span[2] ? parseInt(span[2], 10) : pageCount;
        if (from > to) {
          throw ftError('The range "' + part + '" goes backwards. Write it as "' + to + '-' + from + '".');
        }
        if (from < 1 || from > pageCount) {
          throw ftError('Page ' + from + ' does not exist — this PDF has ' + pageCount + ' pages.');
        }
        if (to > pageCount) {
          throw ftError('Page ' + to + ' does not exist — this PDF has only ' + pageCount + ' pages.');
        }
        for (var p = from; p <= to; p++) add(p);
      } else {
        throw ftError('"' + part + '" is not a valid page or range. Use something like "1-3,5,8-".');
      }
    }
    if (!indices.length) {
      throw ftError('Please enter the pages to extract, for example "1-3,5".');
    }
    return indices;
  }

  async function split(file, range) {
    var PDFLib = requireLib('pdf-lib', 'PDFLib');
    if (!file) throw ftError('Please choose a PDF file.');
    var src;
    try {
      src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
    } catch (e) {
      throw ftError('Could not read "' + (file.name || 'that file') + '". It may be damaged or password-protected.');
    }
    var indices = parseRange(range, src.getPageCount());
    var out = await PDFLib.PDFDocument.create();
    var pages = await out.copyPages(src, indices);
    pages.forEach(function (p) { out.addPage(p); });
    var bytes = await out.save();
    return new Blob([bytes], { type: 'application/pdf' });
  }

  /* ---------------- core: images to PDF ---------------- */

  function loadImageElement(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(ftError('Could not read the image "' + (file.name || '') + '".'));
      };
      img.src = url;
    });
  }

  // Convert any browser-decodable image (webp, gif, bmp, avif...) to JPEG bytes.
  async function imageFileToJpegBytes(file) {
    var source = null;
    var width = 0, height = 0;
    if (typeof createImageBitmap === 'function') {
      try {
        source = await createImageBitmap(file);
        width = source.width; height = source.height;
      } catch (e) { source = null; }
    }
    if (!source) {
      source = await loadImageElement(file);
      width = source.naturalWidth; height = source.naturalHeight;
    }
    if (!width || !height) {
      throw ftError('Could not read the image "' + (file.name || '') + '".');
    }
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0);
    if (source.close) source.close();
    var blob = await new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });
    if (!blob) throw ftError('Could not convert the image "' + (file.name || '') + '".');
    return new Uint8Array(await blob.arrayBuffer());
  }

  async function imagesToPdf(files) {
    var PDFLib = requireLib('pdf-lib', 'PDFLib');
    if (!files || !files.length) throw ftError('Please choose at least one image.');
    var A4_W = 595.28, A4_H = 841.89, MARGIN = 36;
    var doc = await PDFLib.PDFDocument.create();
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var bytes = new Uint8Array(await file.arrayBuffer());
      var isJpg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name || '');
      var isPng = file.type === 'image/png' || /\.png$/i.test(file.name || '');
      var image;
      try {
        if (isJpg) image = await doc.embedJpg(bytes);
        else if (isPng) image = await doc.embedPng(bytes);
        else image = await doc.embedJpg(await imageFileToJpegBytes(file));
      } catch (e) {
        if (e && e.__ftPlain) throw e;
        // A mislabelled jpg/png still gets one chance via canvas conversion.
        try {
          image = await doc.embedJpg(await imageFileToJpegBytes(file));
        } catch (e2) {
          if (e2 && e2.__ftPlain) throw e2;
          throw ftError('Could not read the image "' + (file.name || '') + '".');
        }
      }
      var maxW = A4_W - MARGIN * 2;
      var maxH = A4_H - MARGIN * 2;
      var scale = Math.min(maxW / image.width, maxH / image.height);
      var w = image.width * scale;
      var h = image.height * scale;
      var page = doc.addPage([A4_W, A4_H]);
      page.drawImage(image, {
        x: (A4_W - w) / 2,
        y: (A4_H - h) / 2,
        width: w,
        height: h
      });
    }
    var out = await doc.save();
    return new Blob([out], { type: 'application/pdf' });
  }

  /* ---------------- core: render PDF pages (pdf.js) ---------------- */

  // Returns [{ pageNum, blob, dataUrl, width, height, pageWidthPt, pageHeightPt }]
  async function renderPages(file, opts) {
    var pdfjsLib = requireLib('pdf.js', 'pdfjsLib');
    opts = opts || {};
    var scale = opts.scale || 2;
    var format = (opts.format === 'png') ? 'png' : 'jpg';
    var quality = (typeof opts.quality === 'number') ? opts.quality : 0.92;
    var mime = format === 'png' ? 'image/png' : 'image/jpeg';
    if (!file) throw ftError('Please choose a PDF file.');

    var data = new Uint8Array(await file.arrayBuffer());
    var pdf;
    try {
      pdf = await pdfjsLib.getDocument({ data: data }).promise;
    } catch (e) {
      throw ftError('Could not read "' + (file.name || 'that file') + '". It may be damaged or password-protected.');
    }
    var results = [];
    try {
      for (var n = 1; n <= pdf.numPages; n++) {
        if (opts.onProgress) opts.onProgress(n, pdf.numPages);
        var page = await pdf.getPage(n);
        var baseViewport = page.getViewport({ scale: 1 });
        var viewport = page.getViewport({ scale: scale });
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({
          canvasContext: ctx,
          viewport: viewport,
          background: 'white'
        }).promise;
        var blob = await new Promise(function (resolve) {
          canvas.toBlob(resolve, mime, quality);
        });
        if (!blob) throw ftError('Could not render page ' + n + '.');
        results.push({
          pageNum: n,
          blob: blob,
          dataUrl: canvas.toDataURL(mime, quality),
          width: canvas.width,
          height: canvas.height,
          pageWidthPt: baseViewport.width,
          pageHeightPt: baseViewport.height
        });
        page.cleanup();
      }
    } finally {
      try { await pdf.destroy(); } catch (e) {}
    }
    return results;
  }

  async function pdfToImages(file, format, scale) {
    // Also accept pdfToImages(file, { format, scale }).
    if (format && typeof format === 'object') {
      scale = format.scale;
      format = format.format;
    }
    format = (format === 'png') ? 'png' : 'jpg';
    scale = Number(scale) || 2;
    var JSZip = requireLib('JSZip', 'JSZip');
    var pages = await renderPages(file, { format: format, scale: scale });
    var zip = new JSZip();
    var base = baseName(file && file.name);
    pages.forEach(function (p) {
      zip.file(base + '-page-' + p.pageNum + '.' + format, p.blob);
    });
    return zip.generateAsync({ type: 'blob' });
  }

  /* ---------------- core: compress ---------------- */

  var COMPRESS_LEVELS = {
    light: { scale: 1.5, quality: 0.75 },
    strong: { scale: 1.1, quality: 0.55 }
  };

  async function compress(file, level) {
    var PDFLib = requireLib('pdf-lib', 'PDFLib');
    var cfg = COMPRESS_LEVELS[level] || COMPRESS_LEVELS.light;
    var pages = await renderPages(file, {
      format: 'jpg',
      scale: cfg.scale,
      quality: cfg.quality
    });
    var doc = await PDFLib.PDFDocument.create();
    for (var i = 0; i < pages.length; i++) {
      var p = pages[i];
      var img = await doc.embedJpg(new Uint8Array(await p.blob.arrayBuffer()));
      var page = doc.addPage([p.pageWidthPt, p.pageHeightPt]);
      page.drawImage(img, {
        x: 0, y: 0,
        width: p.pageWidthPt,
        height: p.pageHeightPt
      });
    }
    var bytes = await doc.save();
    return new Blob([bytes], { type: 'application/pdf' });
  }

  /* ---------------- core: PDF to PowerPoint ---------------- */

  async function pdfToPpt(file) {
    var PptxGenJS = requireLib('PptxGenJS', 'PptxGenJS');
    var pages = await renderPages(file, { format: 'jpg', scale: 2, quality: 0.9 });
    var pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9'; // 10 x 5.625 inches
    pages.forEach(function (p) {
      var slide = pptx.addSlide();
      slide.addImage({ data: p.dataUrl, x: 0, y: 0, w: 10, h: 5.625 });
    });
    if (typeof pptx.write === 'function') {
      var blob = await pptx.write({ outputType: 'blob' });
      if (blob instanceof Blob) return blob;
    }
    // Fallback for older builds: writeFile triggers its own download.
    await pptx.writeFile({ fileName: baseName(file && file.name) + '.pptx' });
    return new Blob([], {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    });
  }

  /* ---------------- test hooks ---------------- */

  window.__ftPdfTest = {
    merge: merge,
    split: split,
    imagesToPdf: imagesToPdf,
    compress: compress,
    pdfToImages: pdfToImages,
    pdfToPpt: pdfToPpt
  };

  /* ---------------- UI wiring ---------------- */

  function init() {
    var input = $('ft-file');
    var runBtn = $('ft-run');
    if (!input || !runBtn) return;

    var items = [];        // multi-file tools: [{ file, pages }]
    var singleFile = null; // single-file tools
    var thumbUrls = [];    // object URLs for pdf-to-images previews
    var multi = (TOOL === 'merge-pdf' || TOOL === 'images-to-pdf');

    hideDownload();

    function describeFiles(files) {
      if (!files.length) return '';
      if (files.length === 1) {
        return files[0].name + ' (' + fmtSize(files[0].size) + ') selected.';
      }
      var total = files.reduce(function (s, f) { return s + f.size; }, 0);
      return files.length + ' files selected (' + fmtSize(total) + ' total).';
    }

    /* ----- reorderable list (merge-pdf, images-to-pdf) ----- */

    function renderList() {
      var list = $('ft-list');
      if (!list) return;
      list.innerHTML = '';
      items.forEach(function (item, idx) {
        var li = document.createElement('li');

        var label = document.createElement('span');
        var meta = fmtSize(item.file.size);
        if (typeof item.pages === 'number') {
          meta += ', ' + item.pages + (item.pages === 1 ? ' page' : ' pages');
        }
        label.textContent = item.file.name + ' (' + meta + ')';
        li.appendChild(label);

        function makeBtn(text, aria, disabled, onClick) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = text;
          b.setAttribute('aria-label', aria);
          b.disabled = !!disabled;
          b.addEventListener('click', onClick);
          li.appendChild(b);
          return b;
        }

        makeBtn('↑', 'Move ' + item.file.name + ' up', idx === 0, function () {
          var t = items[idx - 1]; items[idx - 1] = items[idx]; items[idx] = t;
          renderList();
        });
        makeBtn('↓', 'Move ' + item.file.name + ' down', idx === items.length - 1, function () {
          var t = items[idx + 1]; items[idx + 1] = items[idx]; items[idx] = t;
          renderList();
        });
        makeBtn('Remove', 'Remove ' + item.file.name, false, function () {
          items.splice(idx, 1);
          renderList();
          setStatus(items.length
            ? describeFiles(items.map(function (i) { return i.file; }))
            : 'No files selected yet.');
          hideDownload();
        });

        list.appendChild(li);
      });
    }

    async function addFiles(fileArray) {
      var files = Array.prototype.slice.call(fileArray || []);
      if (!files.length) return;
      hideDownload();

      if (multi) {
        var accepted = [];
        var rejected = 0;
        files.forEach(function (f) {
          var ok = (TOOL === 'merge-pdf') ? isPdfFile(f) : isImageFile(f);
          if (ok) accepted.push(f); else rejected++;
        });
        if (!accepted.length) {
          setStatus(TOOL === 'merge-pdf'
            ? 'Those files are not PDFs. Please choose PDF files.'
            : 'Those files are not images. Please choose image files (JPG, PNG, WebP...).', true);
          return;
        }
        for (var i = 0; i < accepted.length; i++) {
          var item = { file: accepted[i], pages: null };
          items.push(item);
          if (TOOL === 'merge-pdf') {
            try {
              var PDFLib = requireLib('pdf-lib', 'PDFLib');
              var doc = await PDFLib.PDFDocument.load(await accepted[i].arrayBuffer());
              item.pages = doc.getPageCount();
            } catch (e) {
              item.pages = null; // merge() will report the real problem
            }
          }
        }
        renderList();
        var msg = describeFiles(items.map(function (it) { return it.file; }));
        if (rejected) msg += ' ' + rejected + ' non-matching file(s) were skipped.';
        if (TOOL === 'merge-pdf') msg += ' Use the arrows to set the order.';
        setStatus(msg);
      } else {
        var f = files[0];
        if (!isPdfFile(f)) {
          setStatus('"' + f.name + '" is not a PDF. Please choose a PDF file.', true);
          return;
        }
        singleFile = f;
        setStatus(describeFiles([f]));
        if (TOOL === 'split-pdf') showPageCountHint(f);
      }
    }

    async function showPageCountHint(file) {
      try {
        var PDFLib = requireLib('pdf-lib', 'PDFLib');
        var doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        if (singleFile === file) {
          setStatus(file.name + ' (' + fmtSize(file.size) + ') — ' +
            doc.getPageCount() + (doc.getPageCount() === 1 ? ' page' : ' pages') +
            '. Enter the pages to extract, for example "1-3,5,8-".');
        }
      } catch (e) { /* run() will surface the error */ }
    }

    input.addEventListener('change', function () {
      addFiles(input.files);
      input.value = ''; // allow re-selecting / adding more files
    });

    /* ----- drag and drop ----- */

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
          addFiles(e.dataTransfer.files);
        }
      });
    }

    /* ----- per-tool run actions ----- */

    function clearThumbs() {
      thumbUrls.forEach(function (u) { URL.revokeObjectURL(u); });
      thumbUrls = [];
      var results = $('ft-results');
      if (results) results.innerHTML = '';
    }

    async function runMerge() {
      if (items.length < 2) {
        throw ftError('Please add at least two PDF files to merge.');
      }
      setStatus('Merging ' + items.length + ' PDFs...');
      var blob = await merge(items.map(function (i) { return i.file; }));
      prepareDownload(blob, 'merged.pdf');
      setStatus('Done. Your merged PDF is ' + fmtSize(blob.size) + ' — click Download to save it.');
    }

    async function runSplit() {
      if (!singleFile) throw ftError('Please choose a PDF file first.');
      var rangeEl = $('ft-range');
      var range = rangeEl ? rangeEl.value : '';
      setStatus('Extracting pages...');
      var blob = await split(singleFile, range);
      var name = baseName(singleFile.name) + '-extracted.pdf';
      prepareDownload(blob, name);
      setStatus('Done. Extracted PDF is ' + fmtSize(blob.size) + ' — click Download to save it.');
    }

    async function runImagesToPdf() {
      if (!items.length) throw ftError('Please add at least one image.');
      setStatus('Building your PDF from ' + items.length + ' image(s)...');
      var blob = await imagesToPdf(items.map(function (i) { return i.file; }));
      prepareDownload(blob, 'images.pdf');
      setStatus('Done. Your PDF is ' + fmtSize(blob.size) + ' — click Download to save it.');
    }

    async function runPdfToImages() {
      if (!singleFile) throw ftError('Please choose a PDF file first.');
      var formatEl = $('ft-format');
      var scaleEl = $('ft-scale');
      var format = formatEl && formatEl.value === 'png' ? 'png' : 'jpg';
      var scale = scaleEl ? (Number(scaleEl.value) || 2) : 2;
      var JSZip = requireLib('JSZip', 'JSZip');

      clearThumbs();
      setStatus('Rendering pages...');
      var pages = await renderPages(singleFile, {
        format: format,
        scale: scale,
        onProgress: function (n, total) {
          setStatus('Rendering page ' + n + ' of ' + total + '...');
        }
      });

      var base = baseName(singleFile.name);
      var results = $('ft-results');
      var zip = new JSZip();

      if (results) {
        pages.forEach(function (p) {
          var filename = base + '-page-' + p.pageNum + '.' + format;
          zip.file(filename, p.blob);

          var fig = document.createElement('figure');
          var url = URL.createObjectURL(p.blob);
          thumbUrls.push(url);
          var img = document.createElement('img');
          img.src = url;
          img.alt = 'Page ' + p.pageNum;
          img.style.maxWidth = '100%';
          fig.appendChild(img);

          var cap = document.createElement('figcaption');
          var link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', filename);
          link.textContent = 'Download page ' + p.pageNum + ' (' + fmtSize(p.blob.size) + ')';
          link.addEventListener('click', function () { ga('file_tool_download'); });
          cap.appendChild(link);
          fig.appendChild(cap);
          results.appendChild(fig);
        });

        var allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = 'btn btn-primary';
        allBtn.textContent = 'Download all ' + pages.length + ' pages as ZIP';
        allBtn.addEventListener('click', async function () {
          allBtn.disabled = true;
          try {
            var zipBlob = await zip.generateAsync({ type: 'blob' });
            var zipUrl = URL.createObjectURL(zipBlob);
            ga('file_tool_download');
            triggerDownload(zipUrl, base + '-images.zip');
            setTimeout(function () { URL.revokeObjectURL(zipUrl); }, 4000);
          } catch (e) {
            setStatus('Could not build the ZIP file. You can still download pages one by one.', true);
          } finally {
            allBtn.disabled = false;
          }
        });
        results.appendChild(allBtn);
      } else {
        pages.forEach(function (p) {
          zip.file(base + '-page-' + p.pageNum + '.' + format, p.blob);
        });
      }

      // #ft-download (if the page has one) also offers the ZIP.
      var zipBlob2 = await zip.generateAsync({ type: 'blob' });
      if ($('ft-download')) {
        prepareDownload(zipBlob2, base + '-images.zip',
          'Download all pages as ZIP (' + fmtSize(zipBlob2.size) + ')');
      }
      setStatus('Done. ' + pages.length + (pages.length === 1 ? ' page' : ' pages') +
        ' rendered — download pages individually below, or all of them as a ZIP.');
    }

    async function runCompress() {
      if (!singleFile) throw ftError('Please choose a PDF file first.');
      var levelEl = $('ft-level');
      var level = levelEl && levelEl.value === 'strong' ? 'strong' : 'light';
      setStatus('Compressing... Note: pages are re-rendered as images, so text ' +
        'will no longer be selectable or searchable.');
      var blob = await compress(singleFile, level);
      var before = singleFile.size;
      var after = blob.size;
      if (after >= before) {
        prepareDownload(singleFile, singleFile.name,
          'Download original (' + fmtSize(before) + ')');
        setStatus('The compressed version came out bigger (' + fmtSize(after) +
          ' vs original ' + fmtSize(before) + '), so we are offering your ' +
          'original file instead. This usually means the PDF was already well compressed.', true);
      } else {
        var pct = Math.round((1 - after / before) * 100);
        prepareDownload(blob, baseName(singleFile.name) + '-compressed.pdf');
        setStatus('Done. ' + fmtSize(before) + ' → ' + fmtSize(after) +
          ' (' + pct + '% smaller). Note: text is now part of the page image, ' +
          'so it is no longer selectable or searchable.');
      }
    }

    async function runPdfToPpt() {
      if (!singleFile) throw ftError('Please choose a PDF file first.');
      setStatus('Converting pages to slides...');
      var blob = await pdfToPpt(singleFile);
      if (blob && blob.size > 0) {
        prepareDownload(blob, baseName(singleFile.name) + '.pptx');
        setStatus('Done. Your presentation is ' + fmtSize(blob.size) +
          ' — click Download to save it. Each slide is a full-page image of the PDF page.');
      } else {
        setStatus('Done. Your presentation download has started. ' +
          'Each slide is a full-page image of the PDF page.');
      }
    }

    var runners = {
      'merge-pdf': runMerge,
      'split-pdf': runSplit,
      'images-to-pdf': runImagesToPdf,
      'pdf-to-images': runPdfToImages,
      'compress-pdf': runCompress,
      'pdf-to-ppt': runPdfToPpt
    };

    runBtn.addEventListener('click', async function () {
      var runner = runners[TOOL];
      if (!runner) return;
      ga('file_tool_use');
      runBtn.disabled = true;
      hideDownload();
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
