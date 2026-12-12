import type { APIConfig, TranslationResponse } from './gpt';
import { normalizeBaseUrl } from './gpt';
import { normalizeVocabularyTerm } from './wordMatching';
import { type VocabularyItem, migrateVocabularyData } from '../types/vocabulary';

type StoredVocabulary = string[] | VocabularyItem[];

interface StoredSettings {
    openaiApiKey?: string;
    openaiModel?: string;
    openaiBaseUrl?: string;
    clueMode?: boolean;
    floatingIconEnabled?: boolean;
    vocabularyList?: StoredVocabulary;
    vocabulary?: string[];
}

function getLocal<T extends keyof StoredSettings>(keys: T[]): Promise<Pick<StoredSettings, T>> {
    return new Promise((resolve) => {
        chrome.storage.local.get(keys, (result) => {
            resolve(result as Pick<StoredSettings, T>);
        });
    });
}

function setLocal(items: Partial<StoredSettings>): Promise<void> {
    return new Promise((resolve) => {
        chrome.storage.local.set(items, () => resolve());
    });
}

function normalizeVocabularyItem(item: VocabularyItem): VocabularyItem {
    const word = normalizeVocabularyTerm(item.word);
    const variants = (item.variants?.length ? item.variants : [word])
        .map(normalizeVocabularyTerm)
        .filter(Boolean);
    const uniqueVariants = Array.from(new Set(variants.includes(word) ? variants : [word, ...variants]));

    return {
        ...item,
        word,
        variants: uniqueVariants,
        example_sentences: item.example_sentences || [],
        addedAt: item.addedAt || Date.now()
    };
}

export async function getAPIConfigFromStorage(): Promise<APIConfig | null> {
    const result = await getLocal(['openaiApiKey', 'openaiModel', 'openaiBaseUrl']);
    const apiKey = result.openaiApiKey?.trim();
    if (!apiKey) return null;

    return {
        apiKey,
        baseUrl: normalizeBaseUrl(result.openaiBaseUrl),
        model: result.openaiModel || 'gpt-4o'
    };
}

export async function getAPIConfigFieldsFromStorage(): Promise<{
    apiKey: string;
    model: string;
    baseUrl: string;
}> {
    const result = await getLocal(['openaiApiKey', 'openaiModel', 'openaiBaseUrl']);
    return {
        apiKey: result.openaiApiKey || '',
        model: result.openaiModel || 'gpt-4o',
        baseUrl: result.openaiBaseUrl || ''
    };
}

export async function saveAPIConfigToStorage(config: APIConfig): Promise<void> {
    await setLocal({
        openaiApiKey: config.apiKey.trim(),
        openaiModel: config.model.trim(),
        openaiBaseUrl: config.baseUrl.trim()
    });
}

export async function getClueModeFromStorage(): Promise<boolean> {
    const result = await getLocal(['clueMode']);
    return Boolean(result.clueMode);
}

export async function saveClueModeToStorage(clueMode: boolean): Promise<void> {
    await setLocal({ clueMode });
}

export async function getFloatingIconEnabledFromStorage(): Promise<boolean> {
    const result = await getLocal(['floatingIconEnabled']);
    return result.floatingIconEnabled !== false;
}

export async function saveFloatingIconEnabledToStorage(floatingIconEnabled: boolean): Promise<void> {
    await setLocal({ floatingIconEnabled });
}

export async function getVocabularyListFromStorage(): Promise<VocabularyItem[]> {
    const result = await getLocal(['vocabularyList', 'vocabulary']);
    const source = result.vocabularyList?.length ? result.vocabularyList : result.vocabulary;
    const items = migrateVocabularyData(source || []).map(normalizeVocabularyItem);

    if (!result.vocabularyList?.length && result.vocabulary?.length) {
        await saveVocabularyListToStorage(items);
    }

    return items;
}

export async function saveVocabularyListToStorage(items: VocabularyItem[]): Promise<void> {
    await setLocal({ vocabularyList: items.map(normalizeVocabularyItem) });
}

export async function isVocabularyItemSaved(word: string): Promise<boolean> {
    const normalized = normalizeVocabularyTerm(word);
    const items = await getVocabularyListFromStorage();
    return items.some(item => item.word === normalized || item.variants.includes(normalized));
}

export async function addTranslationToVocabulary(data: TranslationResponse): Promise<VocabularyItem> {
    const lemma = normalizeVocabularyTerm(data.lemma || data.word);
    const variants = Array.from(new Set([
        lemma,
        ...(data.variants || []).map(normalizeVocabularyTerm)
    ].filter(Boolean)));
    const items = await getVocabularyListFromStorage();
    const existing = items.find(item => item.word === lemma);

    if (existing) return existing;

    const item: VocabularyItem = {
        word: lemma,
        phonetic: data.phonetic,
        definition_en: data.definition_en,
        definition_zh: data.definition_zh,
        example_sentences: data.example_sentences,
        variants,
        addedAt: Date.now()
    };

    await saveVocabularyListToStorage([...items, item]);
    return item;
}

export async function removeVocabularyItemFromStorage(word: string): Promise<VocabularyItem[]> {
    const normalized = normalizeVocabularyTerm(word);
    const items = await getVocabularyListFromStorage();
    const nextItems = items.filter(item => item.word !== normalized);
    await saveVocabularyListToStorage(nextItems);
    return nextItems;
}
