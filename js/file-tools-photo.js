/* Resize a photo to a target size in KB. Vanilla JS, no external requests. */
(() => {
  'use strict';

  const FORMATS = {
    jpg: { mime: 'image/jpeg', ext: 'jpg' },
    jpeg: { mime: 'image/jpeg', ext: 'jpg' },
    webp: { mime: 'image/webp', ext: 'webp' },
    png: { mime: 'image/png', ext: 'png' },
  };
  const MIN_QUALITY = 0.05;
  const MAX_QUALITY = 0.95;
  const SHRINK_STEP = 0.85;

  const formatKey = (value) => {
    const key = String(value || '').toLowerCase().replace('image/', '');
    return FORMATS[key] ? (key === 'jpeg' ? 'jpg' : key) : null;
  };
  const kbText = (bytes) => `${(bytes / 1024).toFixed(2).replace(/\.?0+$/, '')} KB`;
  const positiveInt = (value) => {
    const n = Math.floor(Number(value));
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  // Decode honouring EXIF orientation, so phone photos are not sideways.
  async function loadImage(blob) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
        return { source: bitmap, width: bitmap.width, height: bitmap.height,
                 close: () => bitmap.close && bitmap.close() };
      } catch (err) { /* fall through to the Image path */ }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('decode failed'));
        el.src = url;
      });
      return { source: img, width: img.naturalWidth, height: img.naturalHeight,
               close: () => URL.revokeObjectURL(url) };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw new Error('That file could not be read as an image. Please choose a JPG, PNG or WebP photo.');
    }
  }

  function encode(source, width, height, format, quality) {
    const { mime } = FORMATS[format];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.reject(new Error('Your browser could not process this photo.'));
    if (format === 'jpg') { // JPEG has no transparency: flatten onto white.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(source, 0, 0, width, height);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error(`Your browser could not create a ${format.toUpperCase()} file. Try JPG instead.`));
        else if (blob.type && blob.type !== mime) {
          reject(new Error(`Your browser cannot save ${format.toUpperCase()} images. Try JPG instead.`));
        } else resolve(blob);
      }, mime, quality);
    });
  }

  // Best blob at or under targetBytes for one size, or null if even the
  // lowest quality is too big (the caller then shrinks the dimensions).
  async function encodeAtSize(source, width, height, format, targetBytes) {
    if (format === 'png') { // Lossless: quality does nothing, size only.
      const blob = await encode(source, width, height, format);
      return blob.size <= targetBytes ? blob : null;
    }
    const lowest = await encode(source, width, height, format, MIN_QUALITY);
    if (lowest.size > targetBytes) return null;
    const highest = await encode(source, width, height, format, MAX_QUALITY);
    if (highest.size <= targetBytes) return highest;

    let best = lowest;
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    for (let i = 0; i < 8; i += 1) {
      const mid = (lo + hi) / 2;
      const blob = await encode(source, width, height, format, mid);
      if (blob.size <= targetBytes) { best = blob; lo = mid; } else { hi = mid; }
    }
    return best;
  }

  async function resizeToTarget(fileOrBlob, targetKB, opts = {}) {
    if (!fileOrBlob || !fileOrBlob.size) throw new Error('Please choose a photo first.');
    const target = Number(targetKB);
    if (!Number.isFinite(target) || target <= 0) throw new Error('Enter a target size above 0 KB.');
    const targetBytes = Math.floor(target * 1024);
    const format = formatKey(opts.format || opts.type) || formatKey(fileOrBlob.type) || 'jpg';
    const maxW = positiveInt(opts.maxW != null ? opts.maxW : opts.maxWidth);
    const maxH = positiveInt(opts.maxH != null ? opts.maxH : opts.maxHeight);

    const image = await loadImage(fileOrBlob);
    try {
      if (!image.width || !image.height) {
        throw new Error('That file could not be read as an image. Please choose another photo.');
      }
      const scale = Math.min(1, maxW ? maxW / image.width : 1, maxH ? maxH / image.height : 1);
      let width = Math.max(1, Math.round(image.width * scale));
      let height = Math.max(1, Math.round(image.height * scale));

      // Already small enough and already the right format: keep the original
      // bytes rather than re-encoding and losing quality for nothing.
      if (scale === 1 && fileOrBlob.size <= targetBytes && formatKey(fileOrBlob.type) === format) {
        return { blob: fileOrBlob, width, height };
      }

      for (;;) {
        const blob = await encodeAtSize(image.source, width, height, format, targetBytes);
        if (blob) return { blob, width, height };
        if (width === 1 && height === 1) break;
        width = Math.max(1, Math.floor(width * SHRINK_STEP));
        height = Math.max(1, Math.floor(height * SHRINK_STEP));
      }
      throw new Error(`This photo could not be made as small as ${target} KB. Try a larger target size.`);
    } finally {
      image.close();
    }
  }

  window.__ftPhotoTest = { resizeToTarget };

  function init() {
    const $ = (id) => document.getElementById(id);
    const drop = $('ft-drop'), fileInput = $('ft-file'), runBtn = $('ft-run');
    const status = $('ft-status'), download = $('ft-download');
    if (!drop || !fileInput || !runBtn || !status || !download) return;
    const before = $('ft-before'), beforeImg = $('ft-before-img'), beforeInfo = $('ft-before-info');
    const after = $('ft-after'), afterImg = $('ft-after-img'), afterInfo = $('ft-after-info');
    const targetInput = $('ft-target-kb'), maxWInput = $('ft-max-w');
    const maxHInput = $('ft-max-h'), formatSelect = $('ft-format');

    let currentFile = null;
    let beforeUrl = null;
    let afterUrl = null;
    const setStatus = (msg) => { status.textContent = msg; };
    const track = (name) => {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, { tool: 'resize-photo-to-kb' });
      }
    };

    async function setFile(file) {
      if (!file) return;
      if (file.type && !file.type.startsWith('image/')) {
        setStatus('That is not an image file. Please choose a photo.');
        return;
      }
      currentFile = file;
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      beforeUrl = URL.createObjectURL(file);
      if (beforeImg) beforeImg.src = beforeUrl;
      if (before) before.hidden = false;
      setStatus('');
      try {
        const image = await loadImage(file);
        if (beforeInfo) {
          beforeInfo.textContent =
            `${file.name || 'Photo'} — ${kbText(file.size)}, ${image.width} × ${image.height}px`;
        }
        image.close();
      } catch (err) {
        currentFile = null;
        if (beforeInfo) beforeInfo.textContent = '';
        setStatus(err.message);
      }
    }

    fileInput.addEventListener('change', () => setFile(fileInput.files[0]));
    drop.addEventListener('click', (e) => {
      if (!e.target.closest('input, button, a, label')) fileInput.click();
    });
    ['dragenter', 'dragover'].forEach((name) => drop.addEventListener(name, (e) => {
      e.preventDefault();
      drop.classList.add('ft-dragover');
    }));
    ['dragleave', 'drop'].forEach((name) => drop.addEventListener(name, (e) => {
      e.preventDefault();
      drop.classList.remove('ft-dragover');
    }));
    drop.addEventListener('drop', (e) => setFile(e.dataTransfer.files[0]));

    document.querySelectorAll('.ft-preset[data-kb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (targetInput) targetInput.value = btn.dataset.kb;
        document.querySelectorAll('.ft-preset[data-kb]').forEach((b) => {
          b.classList.toggle('ft-preset-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
      });
    });

    download.addEventListener('click', () => { if (afterUrl) track('file_tool_download'); });

    runBtn.addEventListener('click', async () => {
      if (!currentFile) { setStatus('Please choose a photo first.'); return; }
      const targetKB = Number(targetInput && targetInput.value);
      if (!Number.isFinite(targetKB) || targetKB <= 0) {
        setStatus('Enter a target size above 0 KB.');
        return;
      }
      const format = formatKey(formatSelect && formatSelect.value) || 'jpg';
      track('file_tool_use');
      runBtn.disabled = true;
      setStatus('Resizing your photo…');
      try {
        const { blob, width, height } = await resizeToTarget(currentFile, targetKB, {
          format,
          maxW: maxWInput && maxWInput.value,
          maxH: maxHInput && maxHInput.value,
        });
        if (afterUrl) URL.revokeObjectURL(afterUrl);
        afterUrl = URL.createObjectURL(blob);
        if (afterImg) afterImg.src = afterUrl;
        if (afterInfo) {
          afterInfo.textContent = `${kbText(blob.size)}, ${width} × ${height}px (${format.toUpperCase()})`;
        }
        if (after) after.hidden = false;
        const base = (currentFile.name || 'photo').replace(/\.[^.]+$/, '')
          .replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'photo';
        download.href = afterUrl;
        download.download = `${base}-${targetKB}kb.${FORMATS[format].ext}`;
        download.hidden = false;
        setStatus(`Done. Your photo is ${kbText(blob.size)}, at or under the ${targetKB} KB target.`);
      } catch (err) {
        setStatus(err && err.message ? err.message : 'Something went wrong. Please try another photo.');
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
