import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { parseTimestamp, formatDateOutputs } from '../../../lib/developer.js';

function toLocalDatetimeInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function mount(container) {
  let paused = false;
  let latestSummary = '';
  const alert = createAlertBox('ts-status');

  const clockVal = el('span', { className: 'clock-value', id: 'ts-live-clock' }, String(Math.floor(Date.now() / 1000)));
  const pauseBtn = el('button', { type: 'button', className: 'btn btn-sm', id: 'ts-pause-btn' }, 'Pause');

  const tick = () => {
    if (!paused) clockVal.textContent = String(Math.floor(Date.now() / 1000));
  };
  const intervalId = setInterval(tick, 1000);
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  });

  const tsInput = el('input', {
    id: 'ts-input',
    className: 'input mono',
    type: 'text',
    value: String(Math.floor(Date.now() / 1000)),
    placeholder: 'e.g. 1700000000 or 1700000000000',
  });
  const unitSelect = el(
    'select',
    { id: 'ts-unit', className: 'select' },
    el('option', { value: 'auto', selected: true }, 'Auto-detect (s / ms)'),
    el('option', { value: 'seconds' }, 'Seconds'),
    el('option', { value: 'milliseconds' }, 'Milliseconds'),
  );
  const dateInput = el('input', {
    id: 'ts-date-input',
    className: 'input',
    type: 'datetime-local',
    step: '1',
    value: toLocalDatetimeInputValue(new Date()),
  });
  const resultsWrap = el('div', { className: 'kv-list', id: 'ts-results' });

  function renderOutputs(date, note = '') {
    const out = formatDateOutputs(date);
    const rows = [
      ['Unix seconds', String(out.unixSeconds)],
      ['Unix milliseconds', String(out.unixMilliseconds)],
      ['ISO 8601 (UTC)', out.iso8601],
      ['RFC / UTC', out.utcString],
      ['Local time', out.localString],
      ['Relative', out.relative],
    ];
    latestSummary = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
    clearAndAppend(
      resultsWrap,
      rows.map(([key, val]) =>
        el(
          'div',
          { className: 'kv-row' },
          el('div', {}, el('div', { className: 'kv-key' }, key), el('div', { className: 'kv-val' }, val)),
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-sm',
              'aria-label': `Copy ${key}`,
              onClick: () => copyText(val, key),
            },
            createIcon('copy', 13),
            'Copy',
          ),
        ),
      ),
    );
    if (note) alert.show(note, 'ok');
  }

  function convertFromUnix() {
    const res = parseTimestamp(tsInput.value, unitSelect.value);
    if (!res.ok) {
      latestSummary = '';
      resultsWrap.replaceChildren();
      alert.show(res.error, 'error');
      return;
    }
    dateInput.value = toLocalDatetimeInputValue(res.date);
    renderOutputs(res.date, `Parsed as ${res.detectedUnit}.`);
  }

  function convertFromDate() {
    if (!dateInput.value) {
      alert.show('Choose a valid date and time.', 'error');
      return;
    }
    const parsed = new Date(dateInput.value);
    if (Number.isNaN(parsed.getTime())) {
      alert.show('Invalid date/time value.', 'error');
      return;
    }
    tsInput.value = String(Math.floor(parsed.getTime() / 1000));
    renderOutputs(parsed, 'Converted local date to Unix timestamp.');
  }

  const clockBanner = el(
    'div',
    { className: 'clock-banner' },
    el('div', {}, el('div', { className: 'kv-key' }, 'Current Unix time (seconds)'), clockVal),
    el(
      'div',
      { className: 'btn-row' },
      el('button', { type: 'button', className: 'btn btn-sm', onClick: () => copyText(clockVal.textContent, 'Current timestamp') }, createIcon('copy', 13), 'Copy'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'ts-use-now-btn',
          onClick: () => {
            tsInput.value = String(Math.floor(Date.now() / 1000));
            convertFromUnix();
          },
        },
        'Use now',
      ),
      pauseBtn,
    ),
  );

  const leftPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Unix timestamp to date'),
    el('div', { className: 'field' }, el('label', { htmlFor: 'ts-input', className: 'field-label' }, 'Unix timestamp'), tsInput),
    el('div', { className: 'field' }, el('label', { htmlFor: 'ts-unit', className: 'field-label' }, 'Unit'), unitSelect),
    el('button', { type: 'button', className: 'btn btn-primary', id: 'ts-from-unix-btn', onClick: convertFromUnix }, 'Convert timestamp'),
    el('hr', { style: { border: '0', borderTop: '1px solid var(--border)', width: '100%' } }),
    el('h2', { className: 'panel-title' }, 'Date to Unix timestamp'),
    el('div', { className: 'field' }, el('label', { htmlFor: 'ts-date-input', className: 'field-label' }, 'Local date & time'), dateInput),
    el('button', { type: 'button', className: 'btn', id: 'ts-from-date-btn', onClick: convertFromDate }, 'Convert date'),
  );

  const rightPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'Converted values'),
      el(
        'button',
        { type: 'button', className: 'btn btn-sm', id: 'ts-download-btn', onClick: () => downloadText(latestSummary, 'timestamp-conversion.txt') },
        createIcon('download', 14),
        'Download .txt',
      ),
    ),
    alert.element,
    resultsWrap,
  );

  clearAndAppend(container, el('div', { className: 'panel-stack' }, clockBanner, el('div', { className: 'workbench-grid aside-left' }, leftPanel, rightPanel)));
  convertFromUnix();

  return () => clearInterval(intervalId);
}
