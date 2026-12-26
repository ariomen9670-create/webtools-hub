import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { UNIT_CATEGORIES, convertUnit, formatConvertedNumber } from '../../../lib/everyday.js';

export function mount(container) {
  const alert = createAlertBox('unit-error');
  let activeCatId = UNIT_CATEGORIES[0].id;
  let latestSummary = '';

  const categorySelect = el(
    'select',
    { id: 'unit-category', className: 'select' },
    UNIT_CATEGORIES.map((cat) => el('option', { value: cat.id }, cat.label)),
  );
  const valueInput = el('input', {
    id: 'unit-value',
    className: 'input tabular',
    type: 'number',
    step: 'any',
    value: '1',
    placeholder: 'Enter a numeric value',
  });
  const fromSelect = el('select', { id: 'unit-from', className: 'select' });
  const toSelect = el('select', { id: 'unit-to', className: 'select' });
  const outputVal = el('input', { id: 'unit-output', className: 'input mono tabular', type: 'text', readOnly: true, 'aria-label': 'Converted result' });
  const precisionSelect = el(
    'select',
    { id: 'unit-precision', className: 'select' },
    el('option', { value: '2' }, '2 decimals'),
    el('option', { value: '4' }, '4 decimals'),
    el('option', { value: '6', selected: true }, '6 decimals'),
    el('option', { value: '9' }, '9 decimals'),
  );
  const allUnitsWrap = el('div', { id: 'unit-all-table' });

  function getActiveCategory() {
    return UNIT_CATEGORIES.find((c) => c.id === activeCatId) || UNIT_CATEGORIES[0];
  }

  function populateUnits() {
    const cat = getActiveCategory();
    clearAndAppend(
      fromSelect,
      cat.units.map((u) => el('option', { value: u.id }, u.label)),
    );
    clearAndAppend(
      toSelect,
      cat.units.map((u) => el('option', { value: u.id }, u.label)),
    );
    fromSelect.selectedIndex = Math.min(2, cat.units.length - 1);
    toSelect.selectedIndex = Math.min(3, cat.units.length - 1);
    if (cat.id === 'temperature') {
      fromSelect.value = 'c';
      toSelect.value = 'f';
    }
  }

  function update() {
    alert.clear();
    const raw = valueInput.value.trim();
    if (!raw) {
      outputVal.value = '';
      latestSummary = '';
      allUnitsWrap.replaceChildren(el('p', { className: 'field-hint' }, 'Enter a number above to see conversions.'));
      return;
    }

    const num = Number(raw);
    const precision = Number(precisionSelect.value);
    const cat = getActiveCategory();

    try {
      const converted = convertUnit(num, cat.id, fromSelect.value, toSelect.value);
      const formatted = formatConvertedNumber(converted, precision);
      outputVal.value = formatted;

      const allRows = cat.units.map((unit) => {
        const res = convertUnit(num, cat.id, fromSelect.value, unit.id);
        return { unit, formatted: formatConvertedNumber(res, precision) };
      });
      latestSummary = allRows.map((r) => `${r.formatted} ${r.unit.id} (${r.unit.label})`).join('\n');

      const table = el(
        'table',
        { className: 'data-table' },
        el('thead', {}, el('tr', {}, el('th', {}, 'Unit'), el('th', {}, 'Converted value'))),
        el(
          'tbody',
          {},
          allRows.map((row) =>
            el(
              'tr',
              {},
              el('td', {}, row.unit.label),
              el('td', { className: 'mono tabular' }, row.formatted),
            ),
          ),
        ),
      );
      clearAndAppend(allUnitsWrap, el('div', { className: 'table-wrap' }, table));
    } catch (error) {
      outputVal.value = '';
      latestSummary = '';
      allUnitsWrap.replaceChildren();
      alert.show(error.message, 'error');
    }
  }

  categorySelect.addEventListener('change', () => {
    activeCatId = categorySelect.value;
    populateUnits();
    update();
  });
  [valueInput, fromSelect, toSelect, precisionSelect].forEach((node) => {
    node.addEventListener('input', update);
    node.addEventListener('change', update);
  });

  const swapBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-sm',
      id: 'unit-swap-btn',
      onClick: () => {
        const temp = fromSelect.value;
        fromSelect.value = toSelect.value;
        toSelect.value = temp;
        update();
      },
    },
    createIcon('arrowLeftRight', 14),
    'Swap units',
  );

  const controls = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-category', className: 'field-label' }, 'Category'), categorySelect),
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-precision', className: 'field-label' }, 'Precision'), precisionSelect),
    ),
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-value', className: 'field-label' }, 'Input value'), valueInput),
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-from', className: 'field-label' }, 'From unit'), fromSelect),
    ),
    el(
      'div',
      { className: 'form-grid-2' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-output', className: 'field-label' }, 'Result'), outputVal),
      el('div', { className: 'field' }, el('label', { htmlFor: 'unit-to', className: 'field-label' }, 'To unit'), toSelect),
    ),
    alert.element,
    el(
      'div',
      { className: 'btn-row' },
      swapBtn,
      el('button', { type: 'button', className: 'btn btn-primary btn-sm', id: 'unit-copy-btn', onClick: () => copyText(outputVal.value, 'Converted value') }, createIcon('copy', 14), 'Copy result'),
      el('button', { type: 'button', className: 'btn btn-sm', id: 'unit-download-btn', onClick: () => downloadText(latestSummary, `unit-conversion-${activeCatId}.txt`) }, createIcon('download', 14), 'Download table'),
    ),
  );

  const tablePanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'All units reference'),
    allUnitsWrap,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, controls, tablePanel));
  populateUnits();
  update();
}
