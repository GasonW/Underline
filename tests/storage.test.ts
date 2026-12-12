import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    addTranslationToVocabulary,
    getFloatingIconEnabledFromStorage,
    getVocabularyListFromStorage,
    isVocabularyItemSaved,
    removeVocabularyItemFromStorage,
    saveFloatingIconEnabledToStorage
} from '../src/utils/storage';

type Store = Record<string, unknown>;

function installChromeStorageMock(initial: Store = {}) {
    const store: Store = { ...initial };

    Object.defineProperty(globalThis, 'chrome', {
        configurable: true,
        value: {
            storage: {
                local: {
                    get(keys: string[], callback: (result: Store) => void) {
                        const result: Store = {};
                        keys.forEach((key) => {
                            result[key] = store[key];
                        });
                        callback(result);
                    },
                    set(items: Store, callback?: () => void) {
                        Object.assign(store, items);
                        callback?.();
                    }
                }
            }
        }
    });

    return store;
}

test('migrates legacy vocabulary storage into vocabularyList', async () => {
    const store = installChromeStorageMock({ vocabulary: ['Running'] });
    const items = await getVocabularyListFromStorage();

    assert.equal(items.length, 1);
    assert.equal(items[0].word, 'running');
    assert.ok(Array.isArray(store.vocabularyList));
});

test('adds, deduplicates, checks, and removes vocabulary items', async () => {
    const store = installChromeStorageMock({ vocabularyList: [] });
    const translation = {
        word: 'Running',
        lemma: 'run',
        phonetic: '/rʌn/',
        definition_en: 'move fast',
        definition_zh: '跑',
        example_sentences: [{ en: 'I run daily.', zh: '我每天跑步。' }],
        variants: ['run', 'runs', 'running']
    };

    await addTranslationToVocabulary(translation);
    await addTranslationToVocabulary(translation);

    assert.equal((store.vocabularyList as unknown[]).length, 1);
    assert.equal(await isVocabularyItemSaved('running'), true);
    assert.equal(await isVocabularyItemSaved('walk'), false);

    const remaining = await removeVocabularyItemFromStorage('run');
    assert.equal(remaining.length, 0);
    assert.deepEqual(store.vocabularyList, []);
});

test('defaults floating icon setting to enabled and persists changes', async () => {
    const store = installChromeStorageMock();

    assert.equal(await getFloatingIconEnabledFromStorage(), true);

    await saveFloatingIconEnabledToStorage(false);
    assert.equal(store.floatingIconEnabled, false);
    assert.equal(await getFloatingIconEnabledFromStorage(), false);

    await saveFloatingIconEnabledToStorage(true);
    assert.equal(store.floatingIconEnabled, true);
    assert.equal(await getFloatingIconEnabledFromStorage(), true);
});
