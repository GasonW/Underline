import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrateVocabularyData, type VocabularyItem } from '../src/types/vocabulary';
import { findVocabularyMatches, normalizeVocabularyTerm, VocabularyTrie } from '../src/utils/wordMatching';

test('migrates legacy string vocabulary into structured items', () => {
    const migrated = migrateVocabularyData(['Running']);

    assert.equal(migrated.length, 1);
    assert.equal(migrated[0].word, 'running');
    assert.deepEqual(migrated[0].variants, ['running']);
    assert.equal(migrated[0].definition_en, '');
});

test('fills missing variants on existing vocabulary items', () => {
    const item = {
        word: 'example',
        phonetic: '',
        definition_en: '',
        definition_zh: '',
        example_sentences: [],
        addedAt: 1
    } as VocabularyItem;

    const migrated = migrateVocabularyData([item]);
    assert.deepEqual(migrated[0].variants, ['example']);
});

test('indexes single words and phrases separately', () => {
    const trie = new VocabularyTrie();
    trie.insert('run');
    trie.insert('break down');

    assert.equal(trie.hasSingleWord('RUN'), true);
    assert.equal(trie.hasPhrase('break down'), true);
    assert.deepEqual(trie.getPhrases(), ['break down']);
});

test('normalizes hyphen-like characters in vocabulary terms', () => {
    assert.equal(normalizeVocabularyTerm('Fact‑Seeking'), 'fact-seeking');
    assert.equal(normalizeVocabularyTerm('fact–seeking'), 'fact-seeking');
});

test('matches hyphenated compound words as one vocabulary item', () => {
    const trie = new VocabularyTrie();
    trie.insert('fact-seeking');

    const matches = findVocabularyMatches('short, fact-seeking queries', trie);

    assert.equal(matches.length, 1);
    assert.equal(matches[0].text, 'fact-seeking');
    assert.equal(matches[0].key, 'fact-seeking');
});

test('matches unicode hyphen variants against stored hyphenated words', () => {
    const trie = new VocabularyTrie();
    trie.insert('fact-seeking');

    const matches = findVocabularyMatches('short, fact‑seeking queries', trie);

    assert.equal(matches.length, 1);
    assert.equal(matches[0].text, 'fact‑seeking');
    assert.equal(matches[0].key, 'fact-seeking');
});

test('matches hyphenated phrases with unicode hyphen variants', () => {
    const trie = new VocabularyTrie();
    trie.insert('state-of-the-art model');

    const matches = findVocabularyMatches('a state‑of‑the‑art model benchmark', trie);

    assert.equal(matches.length, 1);
    assert.equal(matches[0].text, 'state‑of‑the‑art model');
    assert.equal(matches[0].key, 'state-of-the-art model');
});
