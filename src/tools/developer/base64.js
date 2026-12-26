import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { encodeBase64, decodeBase64 } from '../../../lib/developer.js';

export function mount(container) {
  let mode = 'encode';
  const status = createAlertBox('b64-status');

  const input = el('textarea', {
    id: 'b64-input',
    className: 'textarea code',
    rows: '8',
    spellcheck: 'false',
    placeholder: 'Enter text to encode to Base64…',
  });
  const output = el('textarea', {
    id: 'b64-output',
    className: 'textarea code',
    rows: '8',
    readOnly: true,
    spellcheck: 'false',
    placeholder: 'Converted output appears here…',
  });
  const urlSafeCb = el('input', { id: 'b64-url-safe', type: 'checkbox' });

  const encodeBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'b64-mode-encode', 'aria-pressed': 'true' }, 'Encode');
  const decodeBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'b64-mode-decode', 'aria-pressed': 'false' }, 'Decode');

  function setMode(nextMode) {
    mode = nextMode;
    encodeBtn.setAttribute('aria-pressed', String(mode === 'encode'));
    decodeBtn.setAttribute('aria-pressed', String(mode === 'decode'));
    input.placeholder =
      mode === 'encode'
        ? 'Enter UTF-8 text to encode as Base64…'
        : 'Paste Base64 text to decode…';
    if (input.value) runConvert();
    else status.clear();
  }

  function runConvert() {
    const res =
      mode === 'encode'
        ? encodeBase64(input.value, { urlSafe: urlSafeCb.checked })
        : decodeBase64(input.value, { urlSafe: urlSafeCb.checked });
    if (!res.ok) {
      output.value = '';
      status.show(res.error, 'error');
      return;
    }
    output.value = res.output;
    status.show(mode === 'encode' ? 'Encoded to Base64.' : 'Decoded from Base64.', 'ok');
  }

  encodeBtn.addEventListener('click', () => setMode('encode'));
  decodeBtn.addEventListener('click', () => setMode('decode'));
  urlSafeCb.addEventListener('change', () => {
    if (input.value) runConvert();
  });

  const inputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('div', { className: 'segmented', role: 'group', 'aria-label': 'Conversion mode' }, encodeBtn, decodeBtn),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'b64-swap-btn',
          onClick: () => {
            if (!output.value) return;
            input.value = output.value;
            setMode(mode === 'encode' ? 'decode' : 'encode');
          },
        },
        createIcon('arrowLeftRight', 14),
        'Swap',
      ),
    ),
    el('label', { htmlFor: 'b64-input', className: 'field-label' }, 'Input'),
    input,
    el('label', { className: 'checkbox-row' }, urlSafeCb, 'URL-safe Base64 (- and _, no padding)'),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-primary', id: 'b64-convert-btn', onClick: runConvert }, 'Convert'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn',
          id: 'b64-clear-btn',
          onClick: () => {
            input.value = '';
            output.value = '';
            status.clear();
            input.focus();
          },
        },
        createIcon('trash', 14),
        'Clear',
      ),
    ),
  );

  const outputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { htmlFor: 'b64-output', className: 'panel-title' }, 'Output'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', id: 'b64-copy-btn', onClick: () => copyText(output.value, 'Base64 output') },
          createIcon('copy', 14),
          'Copy',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'b64-download-btn',
            onClick: () => downloadText(output.value, mode === 'encode' ? 'encoded-base64.txt' : 'decoded-text.txt'),
          },
          createIcon('download', 14),
          'Download .txt',
        ),
      ),
    ),
    status.element,
    output,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, inputPanel, outputPanel));
}
