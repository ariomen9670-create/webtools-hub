import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { downloadBlob } from '../../core/clipboard.js';
import { formatBytes } from '../../core/router.js';
import {
  validateImageFileMeta,
  calculateAspectDimensions,
  validateResizeDimensions,
  buildOutputFilename,
} from '../../../lib/image.js';

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode this image file.'));
    img.src = url;
  });
}

function toBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to export resized image.'))),
      mime,
      quality,
    );
  });
}

const PRESETS = [
  { label: '25%', scale: 0.25 },
  { label: '50%', scale: 0.5 },
  { label: '75%', scale: 0.75 },
  { label: '1920×1080', width: 1920, height: 1080 },
  { label: '1200×630 (OG)', width: 1200, height: 630 },
  { label: '512×512', width: 512, height: 512 },
];

export function mount(container) {
  const status = createAlertBox('imgr-status');
  let sourceFile = null;
  let sourceImg = null;
  let sourceUrl = null;
  let outputBlob = null;
  let outputUrl = null;

  const fileInput = el('input', {
    id: 'imgr-file-input',
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp',
    'aria-label': 'Upload an image to resize',
  });
  const dropzone = el(
    'div',
    { className: 'dropzone', id: 'imgr-dropzone' },
    createIcon('upload', 26),
    el('strong', {}, 'Drop an image here to resize'),
    el('span', { className: 'field-hint' }, 'PNG, JPEG, or WebP. Resizing happens locally via HTML5 Canvas.'),
    fileInput,
  );

  const widthInput = el('input', { id: 'imgr-width', className: 'input tabular', type: 'number', min: '1', max: '10000', placeholder: 'Width (px)' });
  const heightInput = el('input', { id: 'imgr-height', className: 'input tabular', type: 'number', min: '1', max: '10000', placeholder: 'Height (px)' });
  const lockCb = el('input', { id: 'imgr-lock', type: 'checkbox', checked: true });
  const formatSelect = el(
    'select',
    { id: 'imgr-format', className: 'select' },
    el('option', { value: 'image/png', selected: true }, 'PNG'),
    el('option', { value: 'image/jpeg' }, 'JPEG'),
    el('option', { value: 'image/webp' }, 'WebP'),
  );
  const previewFrame = el('div', { className: 'image-preview-frame', id: 'imgr-preview' }, el('span', { className: 'field-hint' }, 'Upload an image to preview resized output'));
  const infoLine = el('span', { id: 'imgr-info', className: 'field-hint tabular' }, 'No image loaded');

  const downloadBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-primary',
      id: 'imgr-download-btn',
      disabled: true,
      onClick: () => {
        if (!outputBlob || !sourceFile) return;
        downloadBlob(outputBlob, buildOutputFilename(sourceFile.name, formatSelect.value, `${widthInput.value}x${heightInput.value}`));
      },
    },
    createIcon('download', 15),
    'Download resized image',
  );

  function revoke(url) {
    if (url) URL.revokeObjectURL(url);
  }

  async function renderResized() {
    if (!sourceImg) return;
    const w = Number(widthInput.value);
    const h = Number(heightInput.value);
    const dimCheck = validateResizeDimensions(w, h);
    if (!dimCheck.ok) {
      downloadBtn.disabled = true;
      status.show(dimCheck.error, 'error');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (formatSelect.value === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(sourceImg, 0, 0, w, h);

    try {
      const blob = await toBlob(canvas, formatSelect.value, formatSelect.value === 'image/png' ? undefined : 0.9);
      revoke(outputUrl);
      outputBlob = blob;
      outputUrl = URL.createObjectURL(blob);
      clearAndAppend(previewFrame, el('img', { src: outputUrl, alt: 'Resized image preview', width: String(w), height: String(h) }));
      infoLine.textContent = `Original: ${sourceImg.naturalWidth}×${sourceImg.naturalHeight} px → Resized: ${w}×${h} px (${formatBytes(blob.size)})`;
      downloadBtn.disabled = false;
      status.show(`Ready: ${w}×${h} px (${formatBytes(blob.size)}).`, 'ok');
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
    revoke(sourceUrl);
    revoke(outputUrl);
    sourceFile = file;
    sourceUrl = URL.createObjectURL(file);
    try {
      sourceImg = await loadImage(sourceUrl);
      widthInput.value = String(sourceImg.naturalWidth);
      heightInput.value = String(sourceImg.naturalHeight);
      await renderResized();
    } catch (error) {
      revoke(sourceUrl);
      sourceFile = null;
      sourceImg = null;
      downloadBtn.disabled = true;
      status.show(error.message, 'error');
    }
  }

  widthInput.addEventListener('input', () => {
    if (!sourceImg || !lockCb.checked) return;
    const dims = calculateAspectDimensions(sourceImg.naturalWidth, sourceImg.naturalHeight, {
      width: Number(widthInput.value),
      lockAspect: true,
    });
    if (Number(widthInput.value) > 0) heightInput.value = String(dims.height);
  });
  heightInput.addEventListener('input', () => {
    if (!sourceImg || !lockCb.checked) return;
    const dims = calculateAspectDimensions(sourceImg.naturalWidth, sourceImg.naturalHeight, {
      height: Number(heightInput.value),
      lockAspect: true,
    });
    if (Number(heightInput.value) > 0) widthInput.value = String(dims.width);
  });
  [widthInput, heightInput, formatSelect].forEach((node) => node.addEventListener('change', renderResized));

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

  const presetRow = el(
    'div',
    { className: 'preset-row' },
    PRESETS.map((preset) =>
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          onClick: () => {
            if (!sourceImg) {
              status.show('Upload an image first to apply a resize preset.', 'warn');
              return;
            }
            if (preset.scale) {
              widthInput.value = String(Math.max(1, Math.round(sourceImg.naturalWidth * preset.scale)));
              heightInput.value = String(Math.max(1, Math.round(sourceImg.naturalHeight * preset.scale)));
            } else {
              widthInput.value = String(preset.width);
              heightInput.value = String(preset.height);
            }
            renderResized();
          },
        },
        preset.label,
      ),
    ),
  );

  const controls = el(
    'section',
    { className: 'panel panel-stack' },
    dropzone,
    status.element,
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'imgr-width', className: 'field-label' }, 'Width (px)'), widthInput),
      el('div', { className: 'field' }, el('label', { htmlFor: 'imgr-height', className: 'field-label' }, 'Height (px)'), heightInput),
    ),
    el('label', { className: 'checkbox-row' }, lockCb, 'Lock aspect ratio'),
    el('div', { className: 'field' }, el('span', { className: 'field-hint' }, 'Quick presets'), presetRow),
    el('div', { className: 'field' }, el('label', { htmlFor: 'imgr-format', className: 'field-label' }, 'Output format'), formatSelect),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn', id: 'imgr-apply-btn', onClick: renderResized }, 'Apply resize'),
      downloadBtn,
    ),
  );

  const previewPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Resized preview'),
    previewFrame,
    infoLine,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, controls, previewPanel));

  return () => {
    revoke(sourceUrl);
    revoke(outputUrl);
  };
}
