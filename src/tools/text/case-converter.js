import { el, clearAndAppend } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { getAllCases } from '../../../lib/text.js';

export function mount(container) {
  const input = el('textarea', {
    id: 'cc-input',
    className: 'textarea',
    rows: '5',
    placeholder: 'Type or paste text to convert across all 12 casing styles…',
    onInput: update,
  });

  const grid = el('div', { className: 'case-grid', id: 'cc-outputs' });

  function getFullExport() {
    return getAllCases(input.value)
      .map((item) => `${item.label}:\n${item.value}`)
      .join('\n\n');
  }

  function update() {
    const items = getAllCases(input.value);
    clearAndAppend(
      grid,
      items.map((item) =>
        el(
          'div',
          { className: 'case-item', dataset: { caseId: item.id } },
          el(
            'div',
            { className: 'panel-header' },
            el('span', { className: 'kv-key' }, item.label),
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-sm',
                'aria-label': `Copy ${item.label}`,
                onClick: () => copyText(item.value, item.label),
              },
              createIcon('copy', 13),
              'Copy',
            ),
          ),
          el('div', { className: 'case-item-output' }, item.value || '—'),
        ),
      ),
    );
  }

  const inputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { htmlFor: 'cc-input', className: 'panel-title' }, 'Source text'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'cc-sample-btn',
            onClick: () => {
              input.value = 'web tools hub makes everyday_conversions simple';
              update();
              input.focus();
            },
          },
          'Load sample',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'cc-download-btn',
            onClick: () => downloadText(input.value ? getFullExport() : '', 'case-conversions.txt'),
          },
          createIcon('download', 14),
          'Download all',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'cc-clear-btn',
            onClick: () => {
              input.value = '';
              update();
              input.focus();
            },
          },
          createIcon('trash', 14),
          'Clear',
        ),
      ),
    ),
    input,
  );

  clearAndAppend(container, el('div', { className: 'panel-stack' }, inputPanel, grid));
  update();
}
