import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import {
  buildCharset,
  calculateEntropy,
  getStrengthInfo,
  generatePasswords,
} from '../../../lib/security.js';

export function mount(container) {
  const alert = createAlertBox('pw-error');
  const lengthInput = el('input', {
    id: 'pw-length',
    className: 'range-input',
    type: 'range',
    min: '6',
    max: '64',
    value: '20',
  });
  const lengthNumber = el('input', {
    id: 'pw-length-num',
    className: 'input tabular',
    type: 'number',
    min: '6',
    max: '128',
    value: '20',
    'aria-label': 'Password length number',
  });
  const countInput = el('input', {
    id: 'pw-count',
    className: 'input tabular',
    type: 'number',
    min: '1',
    max: '20',
    value: '5',
  });

  const uppercaseCb = el('input', { id: 'pw-upper', type: 'checkbox', checked: true });
  const lowercaseCb = el('input', { id: 'pw-lower', type: 'checkbox', checked: true });
  const numbersCb = el('input', { id: 'pw-numbers', type: 'checkbox', checked: true });
  const symbolsCb = el('input', { id: 'pw-symbols', type: 'checkbox', checked: true });
  const ambiguousCb = el('input', { id: 'pw-ambiguous', type: 'checkbox', checked: false });

  const meterFill = el('div', { className: 'meter-fill', id: 'pw-meter-fill' });
  const strengthText = el('span', { id: 'pw-strength-label', className: 'field-hint tabular' }, '—');
  const listContainer = el('div', { className: 'password-list', id: 'pw-list' });
  let latestPasswords = [];

  function readOptions() {
    return {
      length: Number(lengthNumber.value),
      count: Number(countInput.value),
      uppercase: uppercaseCb.checked,
      lowercase: lowercaseCb.checked,
      numbers: numbersCb.checked,
      symbols: symbolsCb.checked,
      excludeAmbiguous: ambiguousCb.checked,
    };
  }

  function regenerate() {
    alert.clear();
    const opts = readOptions();
    try {
      const passwords = generatePasswords(opts);
      latestPasswords = passwords;
      const charsetSize = buildCharset(opts).length;
      const entropy = calculateEntropy(opts.length, charsetSize);
      const strength = getStrengthInfo(entropy);

      meterFill.className = `meter-fill strength-${strength.level}`;
      meterFill.style.width = `${strength.percent}%`;
      strengthText.textContent = `${strength.label} · ~${entropy} bits entropy (${charsetSize} char pool)`;

      clearAndAppend(
        listContainer,
        passwords.map((pwd, idx) =>
          el(
            'div',
            { className: 'password-row' },
            el('span', { className: 'password-value', dataset: { idx: String(idx) } }, pwd),
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-sm',
                'aria-label': `Copy password ${idx + 1}`,
                onClick: () => copyText(pwd, `Password #${idx + 1}`),
              },
              createIcon('copy', 13),
              'Copy',
            ),
          ),
        ),
      );
    } catch (error) {
      latestPasswords = [];
      listContainer.replaceChildren();
      meterFill.className = 'meter-fill';
      meterFill.style.width = '0%';
      strengthText.textContent = '—';
      alert.show(error.message, 'error');
    }
  }

  lengthInput.addEventListener('input', () => {
    lengthNumber.value = lengthInput.value;
    regenerate();
  });
  lengthNumber.addEventListener('input', () => {
    const val = Number(lengthNumber.value);
    if (val >= 6 && val <= 64) lengthInput.value = String(val);
    regenerate();
  });
  [countInput, uppercaseCb, lowercaseCb, numbersCb, symbolsCb, ambiguousCb].forEach((node) => {
    node.addEventListener('change', regenerate);
  });

  const controlsPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Generator options'),
    el(
      'div',
      { className: 'field' },
      el('label', { htmlFor: 'pw-length', className: 'field-label' }, 'Password length (6–128)'),
      lengthInput,
      el(
        'div',
        { className: 'form-grid-2' },
        el('div', { className: 'field' }, el('label', { htmlFor: 'pw-length-num', className: 'field-hint' }, 'Exact length'), lengthNumber),
        el('div', { className: 'field' }, el('label', { htmlFor: 'pw-count', className: 'field-hint' }, 'Quantity (1–20)'), countInput),
      ),
    ),
    el(
      'fieldset',
      { className: 'panel-stack', style: { border: '0', padding: '0', margin: '0' } },
      el('legend', { className: 'field-label' }, 'Character sets'),
      el('label', { className: 'checkbox-row' }, uppercaseCb, 'Uppercase (A–Z)'),
      el('label', { className: 'checkbox-row' }, lowercaseCb, 'Lowercase (a–z)'),
      el('label', { className: 'checkbox-row' }, numbersCb, 'Numbers (0–9)'),
      el('label', { className: 'checkbox-row' }, symbolsCb, 'Symbols (!@#$%^&*…)'),
      el('label', { className: 'checkbox-row' }, ambiguousCb, 'Exclude ambiguous (0, O, 1, l, I)'),
    ),
    el(
      'div',
      { className: 'btn-row' },
      el(
        'button',
        { type: 'button', className: 'btn btn-primary', id: 'pw-generate-btn', onClick: regenerate },
        createIcon('refresh', 15),
        'Regenerate',
      ),
    ),
    el(
      'p',
      { className: 'field-hint' },
      'Uses window.crypto.getRandomValues with rejection sampling to avoid modulo bias. Generated passwords are never stored or transmitted.',
    ),
  );

  const outputPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'Generated passwords'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'pw-copy-all-btn',
            onClick: () => copyText(latestPasswords.join('\n'), 'Passwords'),
          },
          createIcon('copy', 14),
          'Copy all',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'pw-download-btn',
            onClick: () => downloadText(latestPasswords.join('\n'), 'passwords.txt'),
          },
          createIcon('download', 14),
          'Download .txt',
        ),
      ),
    ),
    alert.element,
    el(
      'div',
      { className: 'field' },
      el('div', { className: 'output-meta-bar' }, el('span', {}, 'Estimated strength'), strengthText),
      el('div', { className: 'meter-track', role: 'presentation' }, meterFill),
    ),
    listContainer,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid aside-left' }, controlsPanel, outputPanel));
  regenerate();
}
