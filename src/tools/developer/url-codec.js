import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { encodeUrl, decodeUrl, parseQueryParams } from '../../../lib/developer.js';

export function mount(container) {
  let mode = 'encode';
  const status = createAlertBox('url-status');

  const input = el('textarea', {
    id: 'url-input',
    className: 'textarea code',
    rows: '6',
    spellcheck: 'false',
    placeholder: 'Paste text or a URL (e.g. https://example.com/search?q=web tools&page=1)…',
  });
  const output = el('textarea', {
    id: 'url-output',
    className: 'textarea code',
    rows: '6',
    readOnly: true,
    spellcheck: 'false',
    placeholder: 'Result appears here…',
  });

  const scopeSelect = el(
    'select',
    { id: 'url-scope', className: 'select' },
    el('option', { value: 'component', selected: true }, 'Component (encodeURIComponent)'),
    el('option', { value: 'uri' }, 'Full URL (encodeURI)'),
  );
  const plusAsSpaceCb = el('input', { id: 'url-plus-space', type: 'checkbox', checked: true });

  const encodeBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'url-mode-encode', 'aria-pressed': 'true' }, 'Encode');
  const decodeBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'url-mode-decode', 'aria-pressed': 'false' }, 'Decode');

  const paramsContainer = el('div', { id: 'url-params-wrap' });

  function renderParams(raw) {
    const params = parseQueryParams(raw);
    if (params.length === 0) {
      paramsContainer.replaceChildren(el('p', { className: 'field-hint' }, 'Include a URL or query string (e.g. ?key=value&page=2) to inspect decoded parameters.'));
      return;
    }
    const table = el(
      'table',
      { className: 'data-table' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Key'), el('th', {}, 'Value'))),
      el(
        'tbody',
        {},
        params.map((p) =>
          el('tr', {}, el('td', { className: 'mono' }, p.key), el('td', { className: 'mono' }, p.value)),
        ),
      ),
    );
    paramsContainer.replaceChildren(el('div', { className: 'table-wrap' }, table));
  }

  function setMode(nextMode) {
    mode = nextMode;
    encodeBtn.setAttribute('aria-pressed', String(mode === 'encode'));
    decodeBtn.setAttribute('aria-pressed', String(mode === 'decode'));
    if (input.value) runConvert();
    else status.clear();
  }

  function runConvert() {
    const res =
      mode === 'encode'
        ? encodeUrl(input.value, { mode: scopeSelect.value })
        : decodeUrl(input.value, { mode: scopeSelect.value, plusAsSpace: plusAsSpaceCb.checked });
    if (!res.ok) {
      output.value = '';
      status.show(res.error, 'error');
      return;
    }
    output.value = res.output;
    status.show(mode === 'encode' ? 'URL encoded successfully.' : 'URL decoded successfully.', 'ok');
    renderParams(mode === 'decode' ? res.output : input.value);
  }

  encodeBtn.addEventListener('click', () => setMode('encode'));
  decodeBtn.addEventListener('click', () => setMode('decode'));
  scopeSelect.addEventListener('change', () => input.value && runConvert());
  plusAsSpaceCb.addEventListener('change', () => input.value && mode === 'decode' && runConvert());

  const inputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('div', { className: 'segmented', role: 'group', 'aria-label': 'URL mode' }, encodeBtn, decodeBtn),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'url-swap-btn',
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
    el('label', { htmlFor: 'url-input', className: 'field-label' }, 'Input'),
    input,
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'url-scope', className: 'field-hint' }, 'Scope'), scopeSelect),
      el('div', { className: 'field', style: { alignSelf: 'end', paddingBottom: '8px' } }, el('label', { className: 'checkbox-row' }, plusAsSpaceCb, 'Decode + as space')),
    ),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-primary', id: 'url-convert-btn', onClick: runConvert }, 'Convert'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn',
          id: 'url-clear-btn',
          onClick: () => {
            input.value = '';
            output.value = '';
            status.clear();
            renderParams('');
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
      el('label', { htmlFor: 'url-output', className: 'panel-title' }, 'Output'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', id: 'url-copy-btn', onClick: () => copyText(output.value, 'URL output') },
          createIcon('copy', 14),
          'Copy',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'url-download-btn',
            onClick: () => downloadText(output.value, 'url-output.txt'),
          },
          createIcon('download', 14),
          'Download .txt',
        ),
      ),
    ),
    status.element,
    output,
  );

  const paramsPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Parsed query parameters'),
    paramsContainer,
  );

  clearAndAppend(container, el('div', { className: 'panel-stack' }, el('div', { className: 'workbench-grid split' }, inputPanel, outputPanel), paramsPanel));
  renderParams('');
}
