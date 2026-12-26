import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText, convertCase, getAllCases } from '../../lib/text.js';

describe('analyzeText', () => {
  it('handles empty and whitespace-only input', () => {
    const empty = analyzeText('');
    assert.equal(empty.words, 0);
    assert.equal(empty.characters, 0);
    assert.equal(empty.charactersNoSpaces, 0);
    assert.equal(empty.sentences, 0);
    assert.equal(empty.paragraphs, 0);
    assert.equal(empty.lines, 0);
    assert.deepEqual(empty.topKeywords, []);

    const blank = analyzeText('   \n\t  ');
    assert.equal(blank.words, 0);
    assert.equal(blank.paragraphs, 0);
  });

  it('counts words, sentences, paragraphs, lines, and reading time accurately', () => {
    const sample = 'Hello world. This is a test!\n\nAnother paragraph here? Yes.';
    const stats = analyzeText(sample);
    assert.equal(stats.words, 10);
    assert.equal(stats.sentences, 4);
    assert.equal(stats.paragraphs, 2);
    assert.equal(stats.lines, 3);
    assert.ok(stats.readingSeconds > 0);
    assert.ok(stats.speakingSeconds >= stats.readingSeconds);
  });

  it('extracts top keyword frequencies ignoring stopwords', () => {
    const stats = analyzeText('Browser tools make browser workflows fast and browser testing simple.');
    assert.equal(stats.topKeywords[0].word, 'browser');
    assert.equal(stats.topKeywords[0].count, 3);
  });
});

describe('convertCase', () => {
  it('returns empty string for empty input', () => {
    assert.equal(convertCase('', 'upper'), '');
    assert.equal(convertCase('', 'camel'), '');
  });

  it('converts across all supported case formats', () => {
    const input = 'hello world from webTools hub';
    assert.equal(convertCase(input, 'upper'), 'HELLO WORLD FROM WEBTOOLS HUB');
    assert.equal(convertCase(input, 'lower'), 'hello world from webtools hub');
    assert.equal(convertCase(input, 'title'), 'Hello World From WebTools Hub');
    assert.equal(convertCase('hello world. second sentence!', 'sentence'), 'Hello world. Second sentence!');
    assert.equal(convertCase('hello_world-example test', 'camel'), 'helloWorldExampleTest');
    assert.equal(convertCase('hello_world-example test', 'pascal'), 'HelloWorldExampleTest');
    assert.equal(convertCase('helloWorld Example-test', 'snake'), 'hello_world_example_test');
    assert.equal(convertCase('helloWorld Example_test', 'kebab'), 'hello-world-example-test');
    assert.equal(convertCase('helloWorld test', 'constant'), 'HELLO_WORLD_TEST');
    assert.equal(convertCase('helloWorld test', 'dot'), 'hello.world.test');
    assert.equal(convertCase('AbCd', 'inverse'), 'aBcD');
    assert.equal(convertCase('hello', 'alternating'), 'hElLo');
  });

  it('returns all cases map from getAllCases', () => {
    const all = getAllCases('web tools hub');
    assert.equal(all.length, 12);
    assert.ok(all.some((item) => item.id === 'camel' && item.value === 'webToolsHub'));
  });
});
