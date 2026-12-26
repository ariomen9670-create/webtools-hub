import { el, clearAndAppend } from '../../core/dom.js';
import { createIcon } from '../../core/icons.js';
import { copyText, downloadText } from '../../core/clipboard.js';
import { analyzeText, formatDuration } from '../../../lib/text.js';

function buildReport(stats) {
  const topLines = stats.topKeywords.length
    ? stats.topKeywords.map((k) => `  - ${k.word}: ${k.count}`).join('\n')
    : '  (none)';
  return [
    'WebTools Hub — Word Counter Report',
    `Words: ${stats.words}`,
    `Characters (with spaces): ${stats.characters}`,
    `Characters (no spaces): ${stats.charactersNoSpaces}`,
    `Sentences: ${stats.sentences}`,
    `Paragraphs: ${stats.paragraphs}`,
    `Lines: ${stats.lines}`,
    `Reading time: ${formatDuration(stats.readingSeconds)}`,
    `Speaking time: ${formatDuration(stats.speakingSeconds)}`,
    'Top keywords:',
    topLines,
  ].join('\n');
}

export function mount(container) {
  let latestStats = analyzeText('');

  const input = el('textarea', {
    id: 'wc-input',
    className: 'textarea',
    rows: '10',
    placeholder: 'Type or paste text to count words, characters, sentences, and reading time…',
    onInput: update,
  });

  const metricNodes = {
    words: el('div', { className: 'stat-value', id: 'wc-words' }, '0'),
    characters: el('div', { className: 'stat-value', id: 'wc-chars' }, '0'),
    charactersNoSpaces: el('div', { className: 'stat-value', id: 'wc-chars-nospace' }, '0'),
    sentences: el('div', { className: 'stat-value', id: 'wc-sentences' }, '0'),
    paragraphs: el('div', { className: 'stat-value', id: 'wc-paragraphs' }, '0'),
    lines: el('div', { className: 'stat-value', id: 'wc-lines' }, '0'),
    reading: el('div', { className: 'stat-value', id: 'wc-reading' }, '0 sec'),
    speaking: el('div', { className: 'stat-value', id: 'wc-speaking' }, '0 sec'),
  };

  const keywordsWrap = el('div', { className: 'freq-list', id: 'wc-keywords' });
  const keywordsEmpty = el('p', { className: 'field-hint' }, 'Start typing to see your most frequent words (3+ letters, excluding common stopwords).');

  function update() {
    latestStats = analyzeText(input.value);
    metricNodes.words.textContent = latestStats.words.toLocaleString();
    metricNodes.characters.textContent = latestStats.characters.toLocaleString();
    metricNodes.charactersNoSpaces.textContent = latestStats.charactersNoSpaces.toLocaleString();
    metricNodes.sentences.textContent = latestStats.sentences.toLocaleString();
    metricNodes.paragraphs.textContent = latestStats.paragraphs.toLocaleString();
    metricNodes.lines.textContent = latestStats.lines.toLocaleString();
    metricNodes.reading.textContent = formatDuration(latestStats.readingSeconds);
    metricNodes.speaking.textContent = formatDuration(latestStats.speakingSeconds);

    if (latestStats.topKeywords.length > 0) {
      clearAndAppend(
        keywordsWrap,
        latestStats.topKeywords.map((item) =>
          el('span', { className: 'freq-chip' }, item.word, el('strong', {}, String(item.count))),
        ),
      );
      keywordsEmpty.hidden = true;
    } else {
      keywordsWrap.replaceChildren();
      keywordsEmpty.hidden = false;
    }
  }

  const statTile = (node, label) =>
    el('div', { className: 'stat-tile' }, node, el('div', { className: 'stat-label' }, label));

  const leftPanel = el(
    'section',
    { className: 'panel panel-stack', 'aria-labelledby': 'wc-input-label' },
    el(
      'div',
      { className: 'panel-header' },
      el('label', { id: 'wc-input-label', htmlFor: 'wc-input', className: 'panel-title' }, 'Input text'),
      el(
        'div',
        { className: 'btn-row' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm',
            id: 'wc-sample-btn',
            onClick: () => {
              input.value =
                'Clear writing saves time for every reader. Short sentences keep complex ideas easy to follow.\n\nWebTools Hub runs directly inside your browser so your drafts stay private on your device.';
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
            id: 'wc-clear-btn',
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
    el(
      'div',
      { className: 'btn-row' },
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          id: 'wc-copy-btn',
          onClick: () => copyText(buildReport(latestStats), 'Report'),
        },
        createIcon('copy', 14),
        'Copy report',
      ),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'wc-download-btn',
          onClick: () => downloadText(buildReport(latestStats), 'word-count-report.txt'),
        },
        createIcon('download', 14),
        'Download .txt',
      ),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-sm',
          id: 'wc-copy-text-btn',
          onClick: () => copyText(input.value, 'Text'),
        },
        createIcon('copy', 14),
        'Copy text',
      ),
    ),
  );

  const rightPanel = el(
    'section',
    { className: 'panel panel-stack', 'aria-labelledby': 'wc-stats-heading' },
    el('h2', { id: 'wc-stats-heading', className: 'panel-title' }, 'Live metrics'),
    el(
      'div',
      { className: 'stats-grid' },
      statTile(metricNodes.words, 'Words'),
      statTile(metricNodes.characters, 'Characters'),
      statTile(metricNodes.charactersNoSpaces, 'Without spaces'),
      statTile(metricNodes.sentences, 'Sentences'),
      statTile(metricNodes.paragraphs, 'Paragraphs'),
      statTile(metricNodes.lines, 'Lines'),
      statTile(metricNodes.reading, 'Reading (~220 wpm)'),
      statTile(metricNodes.speaking, 'Speaking (~135 wpm)'),
    ),
    el(
      'div',
      { className: 'field' },
      el('h3', { className: 'panel-title' }, 'Top keywords'),
      keywordsEmpty,
      keywordsWrap,
    ),
  );

  clearAndAppend(container, el('div', { className: 'workbench-grid aside-right' }, leftPanel, rightPanel));
}
