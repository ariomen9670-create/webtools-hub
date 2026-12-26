import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { downloadBlob, downloadText } from '../../core/clipboard.js';
import { generateQrMatrix, buildQrSvgString, getContrastRatio } from '../../../lib/everyday.js';

function renderSafeSvgElement(svgMarkup) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  const svgNode = doc.documentElement;
  if (!svgNode || svgNode.nodeName.toLowerCase() !== 'svg') {
    throw new Error('Could not build QR SVG graphic.');
  }
  return document.importNode(svgNode, true);
}

function drawQrToCanvas(matrix, { size, margin, darkColor, lightColor }) {
  const total = matrix.moduleCount + margin * 2;
  const scale = Math.max(2, Math.floor(size / total));
  const canvasPx = total * scale;
  const canvas = document.createElement('canvas');
  canvas.width = canvasPx;
  canvas.height = canvasPx;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, canvasPx, canvasPx);
  ctx.fillStyle = darkColor;
  for (let row = 0; row < matrix.moduleCount; row += 1) {
    for (let col = 0; col < matrix.moduleCount; col += 1) {
      if (matrix.modules[row][col]) {
        ctx.fillRect((col + margin) * scale, (row + margin) * scale, scale, scale);
      }
    }
  }
  return canvas;
}

export function mount(container) {
  const status = createAlertBox('qr-status');
  const contrastWarn = createAlertBox('qr-contrast-warn');
  let latestMatrix = null;
  let latestSvg = '';

  const textInput = el('textarea', {
    id: 'qr-input',
    className: 'textarea',
    rows: '5',
    value: 'https://github.com/ariomen9670-create/webtools-hub',
    placeholder: 'Enter a URL, plain text, email (mailto:...), or Wi-Fi string…',
  });
  const ecSelect = el(
    'select',
    { id: 'qr-ec', className: 'select' },
    el('option', { value: 'L' }, 'L — Low (7%)'),
    el('option', { value: 'M', selected: true }, 'M — Medium (15%)'),
    el('option', { value: 'Q' }, 'Q — Quartile (25%)'),
    el('option', { value: 'H' }, 'H — High (30%)'),
  );
  const sizeInput = el('input', { id: 'qr-size', className: 'input tabular', type: 'number', min: '128', max: '1024', step: '32', value: '288' });
  const marginInput = el('input', { id: 'qr-margin', className: 'input tabular', type: 'number', min: '0', max: '12', value: '4' });
  const fgColor = el('input', { id: 'qr-fg', className: 'color-picker-native', type: 'color', value: '#111827', 'aria-label': 'Foreground color' });
  const bgColor = el('input', { id: 'qr-bg', className: 'color-picker-native', type: 'color', value: '#FFFFFF', 'aria-label': 'Background color' });

  const stage = el('div', { className: 'qr-stage', id: 'qr-stage' });
  const svgBtn = el('button', { type: 'button', className: 'btn btn-primary btn-sm', id: 'qr-dl-svg-btn' }, createIcon('download', 14), 'Download SVG');
  const pngBtn = el('button', { type: 'button', className: 'btn btn-sm', id: 'qr-dl-png-btn' }, createIcon('download', 14), 'Download PNG');

  function getOpts() {
    return {
      size: Math.max(128, Math.min(1024, Number(sizeInput.value) || 288)),
      margin: Math.max(0, Math.min(12, Number(marginInput.value) || 0)),
      darkColor: fgColor.value,
      lightColor: bgColor.value,
    };
  }

  function renderQr() {
    status.clear();
    contrastWarn.clear();
    try {
      const opts = getOpts();
      const matrix = generateQrMatrix(textInput.value, ecSelect.value);
      const svg = buildQrSvgString(matrix, opts);
      latestMatrix = matrix;
      latestSvg = svg;

      const svgEl = renderSafeSvgElement(svg);
      clearAndAppend(stage, svgEl);
      svgBtn.disabled = false;
      pngBtn.disabled = false;

      const ratio = getContrastRatio(opts.darkColor, opts.lightColor);
      if (ratio < 3) {
        contrastWarn.show(`Low contrast (${ratio.toFixed(2)}:1). Scanners read dark modules on a light background best.`, 'warn');
      }
      status.show(`Generated ${matrix.moduleCount}×${matrix.moduleCount} QR matrix (level ${matrix.errorCorrection}).`, 'ok');
    } catch (error) {
      latestMatrix = null;
      latestSvg = '';
      svgBtn.disabled = true;
      pngBtn.disabled = true;
      clearAndAppend(stage, el('span', { className: 'field-hint' }, 'No QR code generated yet.'));
      status.show(error.message, 'error');
    }
  }

  svgBtn.addEventListener('click', () => {
    downloadText(latestSvg, 'qrcode.svg', 'image/svg+xml;charset=utf-8');
  });

  pngBtn.addEventListener('click', () => {
    if (!latestMatrix) return;
    const canvas = drawQrToCanvas(latestMatrix, getOpts());
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'qrcode.png');
    }, 'image/png');
  });

  [textInput, ecSelect, sizeInput, marginInput, fgColor, bgColor].forEach((node) => {
    node.addEventListener('input', renderQr);
    node.addEventListener('change', renderQr);
  });

  const leftPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { htmlFor: 'qr-input', className: 'panel-title' }, 'Content'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'qr-clear-btn',
          onClick: () => {
            textInput.value = '';
            renderQr();
            textInput.focus();
          },
        },
        createIcon('trash', 14),
        'Clear',
      ),
    ),
    textInput,
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'qr-ec', className: 'field-hint' }, 'Error correction'), ecSelect),
      el('div', { className: 'field' }, el('label', { htmlFor: 'qr-size', className: 'field-hint' }, 'Export size (px)'), sizeInput),
      el('div', { className: 'field' }, el('label', { htmlFor: 'qr-margin', className: 'field-hint' }, 'Quiet zone (modules)'), marginInput),
      el(
        'div',
        { className: 'field' },
        el('span', { className: 'field-hint' }, 'Colors (FG / BG)'),
        el('div', { className: 'inline-group' }, fgColor, bgColor),
      ),
    ),
    el('p', { className: 'field-hint' }, 'Powered locally by vendored qrcode-generator (MIT). Zero network requests.'),
  );

  const rightPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'Preview'),
      el('div', { className: 'btn-row' }, svgBtn, pngBtn),
    ),
    status.element,
    contrastWarn.element,
    stage,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, leftPanel, rightPanel));
  renderQr();
}
