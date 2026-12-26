import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { convertColor } from '../../../lib/everyday.js';

function contrastBadge(info) {
  if (info.aaa) return el('span', { className: 'badge badge-ok' }, `AAA · ${info.ratio}:1`);
  if (info.aa) return el('span', { className: 'badge badge-ok' }, `AA · ${info.ratio}:1`);
  if (info.aaLarge) return el('span', { className: 'badge badge-warn' }, `AA Large · ${info.ratio}:1`);
  return el('span', { className: 'badge badge-error' }, `Fail · ${info.ratio}:1`);
}

export function mount(container) {
  const alert = createAlertBox('color-error');
  let latestConverted = null;

  const picker = el('input', {
    id: 'color-picker',
    className: 'color-picker-native',
    type: 'color',
    value: '#1d4ed8',
    'aria-label': 'Pick a color visually',
  });
  const textInput = el('input', {
    id: 'color-input',
    className: 'input mono',
    type: 'text',
    value: '#1D4ED8',
    spellcheck: 'false',
    placeholder: '#1D4ED8, rgb(29, 78, 216), hsl(224, 76%, 48%), or cmyk(87%, 64%, 0%, 15%)',
  });
  const swatch = el('div', { className: 'swatch-hero', id: 'color-swatch', role: 'img', 'aria-label': 'Selected color preview' });
  const formatsWrap = el('div', { className: 'kv-list', id: 'color-formats' });
  const contrastWrap = el('div', { className: 'panel-stack', id: 'color-contrast' });

  function exportCss() {
    if (!latestConverted) return '';
    return [
      ':root {',
      `  --color-selected-hex: ${latestConverted.hex};`,
      `  --color-selected-rgb: ${latestConverted.rgb};`,
      `  --color-selected-hsl: ${latestConverted.hsl};`,
      '}',
      '',
    ].join('\n');
  }

  function applyColor(rawInput, syncPicker = true) {
    alert.clear();
    const res = convertColor(rawInput);
    if (!res) {
      latestConverted = null;
      formatsWrap.replaceChildren();
      contrastWrap.replaceChildren();
      alert.show('Enter a valid HEX (#RRGGBB), RGB, HSL, or CMYK color string.', 'error');
      return;
    }

    latestConverted = res;
    swatch.style.backgroundColor = res.hex;
    swatch.setAttribute('aria-label', `Color preview for ${res.hex}`);
    if (syncPicker) picker.value = res.hex.toLowerCase();

    const rows = [
      ['HEX', res.hex],
      ['RGB', res.rgb],
      ['HSL', res.hsl],
      ['HSV', res.hsv],
      ['CMYK', res.cmyk],
    ];
    clearAndAppend(
      formatsWrap,
      rows.map(([label, val]) =>
        el(
          'div',
          { className: 'kv-row' },
          el('div', {}, el('div', { className: 'kv-key' }, label), el('div', { className: 'kv-val' }, val)),
          el(
            'button',
            { type: 'button', className: 'btn btn-sm', 'aria-label': `Copy ${label}`, onClick: () => copyText(val, label) },
            createIcon('copy', 13),
            'Copy',
          ),
        ),
      ),
    );

    const whitePreview = el(
      'div',
      { className: 'contrast-box on-white' },
      el('span', { style: { color: res.hex } }, 'Text on #FFFFFF'),
      contrastBadge(res.contrastWhite),
    );
    const darkPreview = el(
      'div',
      { className: 'contrast-box on-dark' },
      el('span', { style: { color: res.hex } }, 'Text on #0F172A'),
      contrastBadge(res.contrastDark),
    );
    clearAndAppend(contrastWrap, whitePreview, darkPreview);
  }

  picker.addEventListener('input', () => {
    const hex = picker.value.toUpperCase();
    textInput.value = hex;
    applyColor(hex, false);
  });
  textInput.addEventListener('input', () => applyColor(textInput.value, true));

  const leftPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el('h2', { className: 'panel-title' }, 'Select color'),
    el(
      'div',
      { className: 'field' },
      el('label', { htmlFor: 'color-input', className: 'field-label' }, 'Color value (HEX, RGB, HSL, CMYK)'),
      el(
        'div',
        { className: 'inline-group' },
        picker,
        el('div', { style: { flex: '1 1 200px', minWidth: '0' } }, textInput),
      ),
    ),
    alert.element,
    swatch,
    el(
      'div',
      { className: 'field' },
      el('h3', { className: 'panel-title' }, 'WCAG 2.1 contrast check'),
      contrastWrap,
    ),
  );

  const rightPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'Converted formats'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'color-download-btn',
          onClick: () => downloadText(exportCss(), 'color-tokens.css', 'text/css;charset=utf-8'),
        },
        createIcon('download', 14),
        'Download .css',
      ),
    ),
    formatsWrap,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, leftPanel, rightPanel));
  applyColor('#1D4ED8', true);
}
