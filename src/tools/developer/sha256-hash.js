import { el, clearAndAppend, createAlertBox } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { formatBytes } from '../../core/router.js';
import { computeSha256 } from '../../../lib/developer.js';

export function mount(container) {
  let mode = 'text';
  let latestDigest = null;
  let selectedFile = null;
  const alert = createAlertBox('sha-status');
  const compareStatus = createAlertBox('sha-compare-status');

  const textBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'sha-mode-text', 'aria-pressed': 'true' }, 'Text');
  const fileBtn = el('button', { type: 'button', className: 'segmented-btn', id: 'sha-mode-file', 'aria-pressed': 'false' }, 'File');

  const input = el('textarea', {
    id: 'sha-input',
    className: 'textarea code',
    rows: '6',
    placeholder: 'Type or paste text to hash with SHA-256…',
    onInput: () => {
      if (mode === 'text') runHash();
    },
  });

  const fileInput = el('input', {
    id: 'sha-file-input',
    type: 'file',
    'aria-label': 'Choose a local file to hash',
    onChange: () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      selectedFile = file;
      fileLabel.textContent = `${file.name} (${formatBytes(file.size)})`;
      runHash();
    },
  });
  const fileLabel = el('span', { className: 'field-hint' }, 'Drop any local file here or click to select. Processed locally via Web Crypto.');
  const filePanel = el(
    'div',
    { className: 'dropzone hidden', id: 'sha-dropzone' },
    createIcon('upload', 24),
    el('strong', {}, 'Select a file to checksum'),
    fileLabel,
    fileInput,
  );
  filePanel.addEventListener('dragover', (event) => {
    event.preventDefault();
    filePanel.classList.add('is-dragover');
  });
  filePanel.addEventListener('dragleave', () => filePanel.classList.remove('is-dragover'));
  filePanel.addEventListener('drop', (event) => {
    event.preventDefault();
    filePanel.classList.remove('is-dragover');
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      selectedFile = file;
      fileLabel.textContent = `${file.name} (${formatBytes(file.size)})`;
      runHash();
    }
  });

  const hexOut = el('input', { id: 'sha-hex', className: 'input mono', type: 'text', readOnly: true, 'aria-label': 'SHA-256 lowercase hex digest' });
  const upperOut = el('input', { id: 'sha-hex-upper', className: 'input mono', type: 'text', readOnly: true, 'aria-label': 'SHA-256 uppercase hex digest' });
  const b64Out = el('input', { id: 'sha-b64', className: 'input mono', type: 'text', readOnly: true, 'aria-label': 'SHA-256 Base64 digest' });
  const metaLine = el('span', { id: 'sha-meta', className: 'field-hint tabular' }, 'Empty input produces the standard SHA-256 empty digest.');

  const compareInput = el('input', {
    id: 'sha-compare',
    className: 'input mono',
    type: 'text',
    spellcheck: 'false',
    placeholder: 'Optional: paste an expected SHA-256 hex digest to verify…',
    onInput: updateCompare,
  });

  function updateCompare() {
    const expected = compareInput.value.trim().toLowerCase();
    if (!expected || !latestDigest) {
      compareStatus.clear();
      return;
    }
    if (expected === latestDigest.hex) {
      compareStatus.show('Exact match — checksum verified.', 'ok');
    } else {
      compareStatus.show('Mismatch — digest does not match the expected value.', 'error');
    }
  }

  async function runHash() {
    alert.clear();
    try {
      let data;
      if (mode === 'text') {
        data = input.value;
      } else {
        if (!selectedFile) {
          latestDigest = null;
          hexOut.value = '';
          upperOut.value = '';
          b64Out.value = '';
          metaLine.textContent = 'Select a local file to compute its SHA-256 checksum.';
          updateCompare();
          return;
        }
        if (selectedFile.size > 200 * 1024 * 1024) {
          alert.show('File exceeds the 200 MB browser hashing limit.', 'error');
          return;
        }
        data = await selectedFile.arrayBuffer();
      }
      const digest = await computeSha256(data);
      latestDigest = digest;
      hexOut.value = digest.hex;
      upperOut.value = digest.hexUpper;
      b64Out.value = digest.base64;
      metaLine.textContent = `Input size: ${formatBytes(digest.byteLength)} · 256-bit digest`;
      updateCompare();
    } catch (error) {
      latestDigest = null;
      alert.show(error.message, 'error');
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    textBtn.setAttribute('aria-pressed', String(mode === 'text'));
    fileBtn.setAttribute('aria-pressed', String(mode === 'file'));
    input.classList.toggle('hidden', mode !== 'text');
    filePanel.classList.toggle('hidden', mode !== 'file');
    runHash();
  }

  textBtn.addEventListener('click', () => setMode('text'));
  fileBtn.addEventListener('click', () => setMode('file'));

  const outputRow = (label, fieldNode, copyLabel) =>
    el(
      'div',
      { className: 'field' },
      el('label', { htmlFor: fieldNode.id, className: 'kv-key' }, label),
      el(
        'div',
        { className: 'inline-group' },
        el('div', { style: { flex: '1 1 220px', minWidth: '0' } }, fieldNode),
        el(
          'button',
          { type: 'button', className: 'btn btn-sm', onClick: () => copyText(fieldNode.value, copyLabel) },
          createIcon('copy', 13),
          'Copy',
        ),
      ),
    );

  const leftPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('div', { className: 'segmented', role: 'group', 'aria-label': 'Input source' }, textBtn, fileBtn),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'sha-clear-btn',
          onClick: () => {
            input.value = '';
            selectedFile = null;
            fileInput.value = '';
            fileLabel.textContent = 'Drop any local file here or click to select. Processed locally via Web Crypto.';
            compareInput.value = '';
            runHash();
          },
        },
        createIcon('trash', 14),
        'Clear',
      ),
    ),
    el('label', { htmlFor: 'sha-input', className: 'sr-only' }, 'Text to hash'),
    input,
    filePanel,
    alert.element,
    el(
      'div',
      { className: 'field' },
      el('label', { htmlFor: 'sha-compare', className: 'field-label' }, 'Verify checksum (optional)'),
      compareInput,
      compareStatus.element,
    ),
  );

  const rightPanel = el(
    'section',
    { className: 'panel panel-stack' },
    el(
      'div',
      { className: 'panel-header' },
      el('h2', { className: 'panel-title' }, 'SHA-256 digest'),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'sha-download-btn',
          onClick: () => {
            if (!latestDigest) return;
            const label = mode === 'file' && selectedFile ? selectedFile.name : 'text-input';
            downloadText(`${latestDigest.hex}  ${label}\n`, 'sha256-checksum.txt');
          },
        },
        createIcon('download', 14),
        'Download .txt',
      ),
    ),
    outputRow('Hex (lowercase)', hexOut, 'SHA-256 hex'),
    outputRow('Hex (uppercase)', upperOut, 'SHA-256 uppercase hex'),
    outputRow('Base64', b64Out, 'SHA-256 Base64'),
    metaLine,
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid split' }, leftPanel, rightPanel));
  runHash();
}
