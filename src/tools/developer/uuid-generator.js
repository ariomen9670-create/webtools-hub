import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { generateUuids } from '../../../lib/developer.js';

export function mount(container) {
  const alert = createAlertBox('uuid-error');
  const countInput = el('input', { id: 'uuid-count', className: 'input tabular', type: 'number', min: '1', max: '100', value: '5' });
  const formatSelect = el(
    'select',
    { id: 'uuid-format', className: 'select' },
    el('option', { value: 'plain', selected: true }, 'Plain (standard)'),
    el('option', { value: 'braces' }, 'Braces ({uuid})'),
    el('option', { value: 'urn' }, 'URN (urn:uuid:…)'),
  );
  const uppercaseCb = el('input', { id: 'uuid-upper', type: 'checkbox' });
  const hyphensCb = el('input', { id: 'uuid-hyphens', type: 'checkbox', checked: true });
  const listWrap = el('div', { className: 'password-list', id: 'uuid-list' });
  let latestIds = [];

  function generate() {
    alert.clear();
    try {
      const ids = generateUuids({
        count: Number(countInput.value),
        uppercase: uppercaseCb.checked,
        hyphens: hyphensCb.checked,
        format: formatSelect.value,
      });
      latestIds = ids;
      clearAndAppend(
        listWrap,
        ids.map((id, idx) =>
          el(
            'div',
            { className: 'password-row' },
            el('span', { className: 'password-value' }, id),
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-sm',
                'aria-label': `Copy UUID ${idx + 1}`,
                onClick: () => copyText(id, `UUID #${idx + 1}`),
              },
              createIcon('copy', 13),
              'Copy',
            ),
          ),
        ),
      );
    } catch (error) {
      latestIds = [];
      listWrap.replaceChildren();
      alert.show(error.message, 'error');
    }
  }

  [formatSelect, uppercaseCb, hyphensCb].forEach((node) => node.addEventListener('change', generate));

  const controlsPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'UUID v4 options'),
    el('div', { className: 'field' }, el('label', { htmlFor: 'uuid-count', className: 'field-label' }, 'Quantity (1–100)'), countInput),
    el('div', { className: 'field' }, el('label', { htmlFor: 'uuid-format', className: 'field-label' }, 'Output format'), formatSelect),
    el('label', { className: 'checkbox-row' }, uppercaseCb, 'Uppercase hex digits'),
    el('label', { className: 'checkbox-row' }, hyphensCb, 'Include hyphens'),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-primary', id: 'uuid-generate-btn', onClick: generate }, createIcon('refresh', 15), 'Generate'),
    ),
    el('p', { className: 'field-hint' }, 'Uses crypto.randomUUID() with crypto.getRandomValues() fallback for RFC 4122 v4 identifiers.'),
  );

  const outputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'Generated UUIDs'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', id: 'uuid-copy-all-btn', onClick: () => copyText(latestIds.join('\n'), 'UUID list') },
          createIcon('copy', 14),
          'Copy all',
        ),
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', id: 'uuid-download-btn', onClick: () => downloadText(latestIds.join('\n'), 'uuids.txt') },
          createIcon('download', 14),
          'Download .txt',
        ),
      ),
    ),
    alert.element,
    listWrap,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid aside-left' }, controlsPanel, outputPanel));
  generate();
}
