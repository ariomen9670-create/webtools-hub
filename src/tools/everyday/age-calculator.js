import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { calculateAge } from '../../../lib/everyday.js';

function todayIsoLocal() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function mount(container) {
  const alert = createAlertBox('age-error');
  let latestSummary = '';

  const birthInput = el('input', {
    id: 'age-birth',
    className: 'input',
    type: 'date',
    value: '2000-01-01',
  });
  const asOfInput = el('input', {
    id: 'age-as-of',
    className: 'input',
    type: 'date',
    value: todayIsoLocal(),
  });

  const statsWrap = el('div', { id: 'age-results', className: 'panel-stack' });

  function update() {
    alert.clear();
    const res = calculateAge(birthInput.value, asOfInput.value);
    if (!res.ok) {
      latestSummary = '';
      statsWrap.replaceChildren();
      alert.show(res.error, 'error');
      return;
    }

    latestSummary = [
      'WebTools Hub — Age Calculation',
      `Birth date: ${birthInput.value} (${res.weekdayBorn})`,
      `As of: ${asOfInput.value}`,
      `Exact age: ${res.years} years, ${res.months} months, ${res.days} days`,
      `Total months: ${res.totalMonths.toLocaleString()}`,
      `Total weeks: ${res.totalWeeks.toLocaleString()}`,
      `Total days: ${res.totalDays.toLocaleString()}`,
      `Total hours: ${res.totalHours.toLocaleString()}`,
      `Next birthday: ${res.nextBirthday.dateIso} (${res.nextBirthday.weekday}, in ${res.nextBirthday.daysUntil} days)`,
    ].join('\n');

    const tile = (val, label, id) =>
      el(
        'div',
        { className: 'stat-tile' },
        el('div', { className: 'stat-value', id }, String(val)),
        el('div', { className: 'stat-label' }, label),
      );

    clearAndAppend(
      statsWrap,
      el(
        'div',
        { className: 'stats-grid cols-3' },
        tile(res.years, 'Years', 'age-years'),
        tile(res.months, 'Months', 'age-months'),
        tile(res.days, 'Days', 'age-days'),
      ),
      el(
        'div',
        { className: 'kv-list' },
        el('div', { className: 'kv-row' }, el('span', { className: 'kv-key' }, 'Born on'), el('span', { className: 'kv-val' }, res.weekdayBorn)),
        el('div', { className: 'kv-row' }, el('span', { className: 'kv-key' }, 'Total months'), el('span', { className: 'kv-val tabular' }, res.totalMonths.toLocaleString())),
        el('div', { className: 'kv-row' }, el('span', { className: 'kv-key' }, 'Total weeks'), el('span', { className: 'kv-val tabular' }, res.totalWeeks.toLocaleString())),
        el('div', { className: 'kv-row' }, el('span', { className: 'kv-key' }, 'Total days'), el('span', { className: 'kv-val tabular' }, res.totalDays.toLocaleString())),
        el('div', { className: 'kv-row' }, el('span', { className: 'kv-key' }, 'Total hours'), el('span', { className: 'kv-val tabular' }, res.totalHours.toLocaleString())),
        el(
          'div',
          { className: 'kv-row' },
          el('span', { className: 'kv-key' }, 'Next birthday'),
          el(
            'span',
            { className: 'kv-val tabular', id: 'age-next-bday' },
            `${res.nextBirthday.dateIso} (${res.nextBirthday.weekday}) · ${res.nextBirthday.daysUntil === 0 ? 'Today' : `in ${res.nextBirthday.daysUntil} days`}`,
          ),
        ),
      ),
    );
  }

  birthInput.addEventListener('change', update);
  asOfInput.addEventListener('change', update);

  const controls = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Dates'),
    el('div', { className: 'field' }, el('label', { htmlFor: 'age-birth', className: 'field-label' }, 'Date of birth'), birthInput),
    el('div', { className: 'field' }, el('label', { htmlFor: 'age-as-of', className: 'field-label' }, 'Calculate age as of'), asOfInput),
    alert.element,
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-primary btn-sm', id: 'age-calc-btn', onClick: update }, 'Calculate'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          onClick: () => {
            asOfInput.value = todayIsoLocal();
            update();
          },
        },
        'Reset to today',
      ),
      el('button', { type: 'button', className: 'btn btn-sm', id: 'age-copy-btn', onClick: () => copyText(latestSummary, 'Age summary') }, createIcon('copy', 14), 'Copy'),
      el('button', { type: 'button', className: 'btn btn-sm', id: 'age-download-btn', onClick: () => downloadText(latestSummary, 'age-summary.txt') }, createIcon('download', 14), 'Download .txt'),
    ),
    el('p', { className: 'field-hint' }, 'Handles calendar month lengths and leap-year birthdays (Feb 29 celebrates on Feb 28 in non-leap years).'),
  );

  const output = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Breakdown'),
    statsWrap,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid aside-left' }, controls, output));
  update();
}
