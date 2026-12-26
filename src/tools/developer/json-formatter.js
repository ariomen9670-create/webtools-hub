import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { formatBytes } from '../../core/router.js';
import { formatJson, minifyJson, validateJson } from '../../../lib/developer.js';

export function mount(container) {
  const status = createAlertBox('json-status');
  const input = el('textarea', {
    id: 'json-input',
    className: 'textarea code',
    rows: '12',
    spellcheck: 'false',
    placeholder: '{\n  "name": "WebTools Hub",\n  "offline": true\n}',
  });
  const output = el('textarea', {
    id: 'json-output',
    className: 'textarea code',
    rows: '12',
    readOnly: true,
    spellcheck: 'false',
    placeholder: 'Formatted JSON output appears here…',
  });
  const indentSelect = el(
    'select',
    { id: 'json-indent', className: 'select' },
    el('option', { value: '2', selected: true }, '2 spaces'),
    el('option', { value: '4' }, '4 spaces'),
    el('option', { value: 'tab' }, 'Tab'),
  );
  const sortKeysCb = el('input', { id: 'json-sort-keys', type: 'checkbox' });
  const metaLine = el('span', { id: 'json-meta', className: 'field-hint tabular' }, 'No output yet');

  const fileInput = el('input', {
    id: 'json-file-input',
    type: 'file',
    accept: '.json,application/json,text/plain',
    className: 'sr-only',
    onChange: async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        status.show('JSON file exceeds 5 MB limit for fast browser editing.', 'error');
        return;
      }
      input.value = await file.text();
      runFormat();
    },
  });

  function showStats(stats, actionLabel) {
    metaLine.textContent = `${actionLabel} · ${stats.rootType} · ${stats.keys} keys · depth ${stats.depth} · ${formatBytes(stats.outputBytes ?? stats.bytes)}`;
  }

  function runFormat() {
    const res = formatJson(input.value, { indent: indentSelect.value, sortKeys: sortKeysCb.checked });
    if (!res.ok) {
      output.value = '';
      metaLine.textContent = 'Invalid JSON';
      status.show(res.error, 'error');
      return;
    }
    output.value = res.output;
    showStats(res.stats, 'Formatted');
    status.show('Valid JSON formatted successfully.', 'ok');
  }

  function runMinify() {
    const res = minifyJson(input.value, { sortKeys: sortKeysCb.checked });
    if (!res.ok) {
      output.value = '';
      metaLine.textContent = 'Invalid JSON';
      status.show(res.error, 'error');
      return;
    }
    output.value = res.output;
    showStats(res.stats, 'Minified');
    status.show('Valid JSON minified successfully.', 'ok');
  }

  function runValidate() {
    const res = validateJson(input.value);
    if (!res.ok) {
      status.show(res.error, 'error');
      metaLine.textContent = 'Validation failed';
      return;
    }
    showStats(res.stats, 'Valid');
    status.show(`Valid JSON (${res.stats.rootType}, ${res.stats.keys} keys, depth ${res.stats.depth}).`, 'ok');
  }

  const inputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { htmlFor: 'json-input', className: 'panel-title' }, 'JSON input'),
      el(
        'div',
        { className: 'btn-row' },
        el('label', { htmlFor: 'json-file-input', className: 'btn btn-sm' }, createIcon('upload', 14), 'Load file'),
        fileInput,
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'json-sample-btn',
            onClick: () => {
              input.value = JSON.stringify({ z: 'last', app: 'WebTools Hub', features: ['offline', 'fast'], counts: { tools: 15, categories: 5 } });
              runFormat();
            },
          },
          'Sample',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'json-clear-btn',
            onClick: () => {
              input.value = '';
              output.value = '';
              metaLine.textContent = 'No output yet';
              status.clear();
              input.focus();
            },
          },
          createIcon('trash', 14),
          'Clear',
        ),
      ),
    ),
    input,
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'json-indent', className: 'field-hint' }, 'Indentation'), indentSelect),
      el('div', { className: 'field', style: { alignSelf: 'end', paddingBottom: '8px' } }, el('label', { className: 'checkbox-row' }, sortKeysCb, 'Sort object keys')),
    ),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-primary', id: 'json-format-btn', onClick: runFormat }, 'Format'),
      el('button', { type: 'button', className: 'btn', id: 'json-minify-btn', onClick: runMinify }, 'Minify'),
      el('button', { type: 'button', className: 'btn', id: 'json-validate-btn', onClick: runValidate }, 'Validate'),
    ),
  );

  const outputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { htmlFor: 'json-output', className: 'panel-title' }, 'Output'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', id: 'json-copy-btn', onClick: () => copyText(output.value, 'JSON') },
          createIcon('copy', 14),
          'Copy',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'json-download-btn',
            onClick: () => downloadText(output.value, 'formatted.json', 'application/json;charset=utf-8'),
          },
          createIcon('download', 14),
          'Download .json',
        ),
      ),
    ),
    status.element,
    output,
    el('div', { className: 'output-meta-bar' }, metaLine),
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, inputPanel, outputPanel));
}
