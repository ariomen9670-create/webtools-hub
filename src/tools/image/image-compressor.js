import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { downloadBlob } from '../../core/clipboard.js';
import { formatBytes } from '../../core/router.js';
import {
  validateImageFileMeta,
  formatSavings,
  buildOutputFilename,
} from '../../../lib/image.js';

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode this image file. It may be corrupted or unsupported.'));
    img.src = url;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Browser could not encode the image in this format.'));
        else resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

export function mount(container) {
  const status = createAlertBox('imgc-status');
  let sourceFile = null;
  let sourceImg = null;
  let sourceUrl = null;
  let outputBlob = null;
  let outputUrl = null;

  const fileInput = el('input', {
    id: 'imgc-file-input',
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp',
    'aria-label': 'Upload an image to compress',
  });
  const dropzone = el(
    'div',
    { className: 'dropzone', id: 'imgc-dropzone' },
    createIcon('upload', 26),
    el('strong', {}, 'Drop a PNG, JPEG, or WebP image here'),
    el('span', { className: 'field-hint' }, 'Or click to choose a file. Compression runs locally on HTML5 Canvas.'),
    fileInput,
  );

  const formatSelect = el(
    'select',
    { id: 'imgc-format', className: 'select' },
    el('option', { value: 'image/webp', selected: true }, 'WebP (smallest)'),
    el('option', { value: 'image/jpeg' }, 'JPEG'),
    el('option', { value: 'image/png' }, 'PNG (lossless)'),
  );
  const qualityInput = el('input', {
    id: 'imgc-quality',
    className: 'range-input',
    type: 'range',
    min: '0.1',
    max: '1',
    step: '0.05',
    value: '0.75',
  });
  const qualityLabel = el('span', { id: 'imgc-quality-label', className: 'tabular' }, '75%');
  const maxWidthInput = el('input', {
    id: 'imgc-max-width',
    className: 'input tabular',
    type: 'number',
    min: '0',
    max: '10000',
    value: '0',
    placeholder: '0 = original width',
  });

  const downloadBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-primary',
      id: 'imgc-download-btn',
      disabled: true,
      onClick: () => {
        if (!outputBlob || !sourceFile) return;
        downloadBlob(outputBlob, buildOutputFilename(sourceFile.name, formatSelect.value, 'compressed'));
      },
    },
    createIcon('download', 15),
    'Download compressed image',
  );

  const origPreview = el('div', { className: 'image-preview-frame', id: 'imgc-orig-preview' }, el('span', { className: 'field-hint' }, 'No image loaded'));
  const outPreview = el('div', { className: 'image-preview-frame', id: 'imgc-out-preview' }, el('span', { className: 'field-hint' }, 'Compressed output appears here'));
  const origMeta = el('div', { className: 'stat-value', id: 'imgc-orig-size' }, '—');
  const outMeta = el('div', { className: 'stat-value', id: 'imgc-out-size' }, '—');
  const savingsMeta = el('div', { className: 'stat-value', id: 'imgc-savings' }, '—');

  function revokeOutput() {
    if (outputUrl) {
      URL.revokeObjectURL(outputUrl);
      outputUrl = null;
    }
  }

  function revokeSource() {
    if (sourceUrl) {
      URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
    }
  }

  async function processCompression() {
    if (!sourceImg || !sourceFile) return;
    const targetMime = formatSelect.value;
    const quality = Number(qualityInput.value);
    const maxW = Number(maxWidthInput.value) || 0;

    let targetW = sourceImg.naturalWidth;
    let targetH = sourceImg.naturalHeight;
    if (maxW > 0 && targetW > maxW) {
      const ratio = targetW / targetH;
      targetW = Math.min(10000, Math.round(maxW));
      targetH = Math.max(1, Math.round(targetW / ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (targetMime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(sourceImg, 0, 0, targetW, targetH);

    try {
      const blob = await canvasToBlob(canvas, targetMime, targetMime === 'image/png' ? undefined : quality);
      revokeOutput();
      outputBlob = blob;
      outputUrl = URL.createObjectURL(blob);
      const previewImg = el('img', { src: outputUrl, alt: 'Compressed image preview', width: String(targetW), height: String(targetH) });
      clearAndAppend(outPreview, previewImg);
      outMeta.textContent = formatBytes(blob.size);
      const savings = formatSavings(sourceFile.size, blob.size);
      savingsMeta.textContent = savings.percent >= 0 ? `-${savings.percent}%` : `+${Math.abs(savings.percent)}%`;
      downloadBtn.disabled = false;
      status.show(
        savings.percent >= 0
          ? `Compressed to ${targetW}×${targetH} px (${formatBytes(blob.size)}, saved ${savings.percent}%).`
          : `Encoded at ${targetW}×${targetH} px (${formatBytes(blob.size)}). Try WebP/JPEG or lower quality for a smaller file.`,
        savings.percent >= 0 ? 'ok' : 'warn',
      );
    } catch (error) {
      downloadBtn.disabled = true;
      status.show(error.message, 'error');
    }
  }

  async function handleFile(file) {
    status.clear();
    const check = validateImageFileMeta(file);
    if (!check.ok) {
      status.show(check.error, 'error');
      return;
    }
    revokeSource();
    revokeOutput();
    sourceFile = file;
    sourceUrl = URL.createObjectURL(file);
    try {
      sourceImg = await loadImageFromUrl(sourceUrl);
      const imgEl = el('img', {
        src: sourceUrl,
        alt: 'Original image preview',
        width: String(sourceImg.naturalWidth),
        height: String(sourceImg.naturalHeight),
      });
      clearAndAppend(origPreview, imgEl);
      origMeta.textContent = formatBytes(file.size);
      await processCompression();
    } catch (error) {
      revokeSource();
      sourceFile = null;
      sourceImg = null;
      downloadBtn.disabled = true;
      status.show(error.message, 'error');
    }
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) handleFile(file);
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  qualityInput.addEventListener('input', () => {
    qualityLabel.textContent = `${Math.round(Number(qualityInput.value) * 100)}%`;
  });
  qualityInput.addEventListener('change', processCompression);
  formatSelect.addEventListener('change', () => {
    qualityInput.disabled = formatSelect.value === 'image/png';
    processCompression();
  });
  maxWidthInput.addEventListener('change', processCompression);

  const controls = el(
    'section',
    { className: 'panel panel-stack' },
    dropzone,
    status.element,
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'imgc-format', className: 'field-label' }, 'Output format'), formatSelect),
      el('div', { className: 'field' }, el('label', { htmlFor: 'imgc-max-width', className: 'field-label' }, 'Max width (px, 0 = keep)'), maxWidthInput),
    ),
    el(
      'div',
      { className: 'field' },
      el('div', { className: 'output-meta-bar' }, el('label', { htmlFor: 'imgc-quality', className: 'field-label' }, 'Quality'), qualityLabel),
      qualityInput,
      el('p', { className: 'field-hint' }, 'Quality slider applies to WebP and JPEG. PNG is lossless.'),
    ),
    el('div', { className: 'btn-row' }, downloadBtn),
  );

  const stats = el(
    'div',
    { className: 'stats-grid cols-3' },
    el('div', { className: 'stat-tile' }, origMeta, el('div', { className: 'stat-label' }, 'Original size')),
    el('div', { className: 'stat-tile' }, outMeta, el('div', { className: 'stat-label' }, 'Compressed size')),
    el('div', { className: 'stat-tile' }, savingsMeta, el('div', { className: 'stat-label' }, 'Change')),
  );

  const previews = el(
    'div',
    { className: 'workbench-grid split' },
    el('section', { className: 'panel panel-stack' }, el('h2', { className: 'panel-title' }, 'Original'), origPreview),
    el('section', { className: 'panel panel-stack' }, el('h2', { className: 'panel-title' }, 'Compressed'), outPreview),
  );

  clearAndAppend(container, el('div', { className: 'panel-stack' }, controls, stats, previews));

  return () => {
    revokeSource();
    revokeOutput();
  };
}
