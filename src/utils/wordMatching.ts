/**
 * Vocabulary Manager for high-performance word matching.
 * Uses a Set for O(1) exact lookups and a Trie for potential prefix matching optimizations.
 * Supports both single words and phrases.
 */

class TrieNode {
    children: Map<string, TrieNode>;
    isEndOfWord: boolean;

    constructor() {
        this.children = new Map();
        this.isEndOfWord = false;
    }
}

const HYPHEN_LIKE_PATTERN = /[\u2010\u2011\u2012\u2013\u2014\u2212]/g;
const HYPHEN_CLASS = '\\-\\u2010\\u2011\\u2012\\u2013\\u2014\\u2212';
const WORD_TOKEN_REGEX = new RegExp(`[A-Za-z0-9]+(?:[${HYPHEN_CLASS}][A-Za-z0-9]+)*`, 'g');
const WORD_BOUNDARY_CHAR_PATTERN = /[A-Za-z0-9]/;

export type VocabularyTextMatch = {
    text: string;
    index: number;
    key: string;
};

export function normalizeVocabularyTerm(term: string): string {
    return term
        .toLowerCase()
        .trim()
        .replace(HYPHEN_LIKE_PATTERN, '-')
        .replace(/\s+/g, ' ');
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTermPattern(term: string): string {
    return escapeRegExp(normalizeVocabularyTerm(term))
        .replace(/-/g, `[${HYPHEN_CLASS}]`)
        .replace(/ /g, '\\s+');
}

function hasTermBoundary(text: string, start: number, end: number): boolean {
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    return (!before || !WORD_BOUNDARY_CHAR_PATTERN.test(before))
        && (!after || !WORD_BOUNDARY_CHAR_PATTERN.test(after));
}

export class VocabularyTrie {
    root: TrieNode;
    wordSet: Set<string>;
    // Separate sets for single words and phrases for efficient matching
    singleWords: Set<string>;
    phrases: Set<string>;

    constructor() {
        this.root = new TrieNode();
        this.wordSet = new Set();
        this.singleWords = new Set();
        this.phrases = new Set();
    }

    insert(word: string) {
        const normalized = normalizeVocabularyTerm(word);
        if (!normalized) return;
        if (this.wordSet.has(normalized)) return;

        this.wordSet.add(normalized);

        // Check if it's a phrase (contains space) or single word
        if (normalized.includes(' ')) {
            this.phrases.add(normalized);
        } else {
            this.singleWords.add(normalized);
        }

        let current = this.root;
        for (const char of normalized) {
            if (!current.children.has(char)) {
                current.children.set(char, new TrieNode());
            }
            current = current.children.get(char)!;
        }
        current.isEndOfWord = true;
    }

    has(word: string): boolean {
        return this.wordSet.has(normalizeVocabularyTerm(word));
    }

    hasSingleWord(word: string): boolean {
        return this.singleWords.has(normalizeVocabularyTerm(word));
    }

    hasPhrase(phrase: string): boolean {
        return this.phrases.has(normalizeVocabularyTerm(phrase));
    }

    getPhrases(): string[] {
        return Array.from(this.phrases);
    }

    /**
     * Returns true if the prefix exists in the trie.
     */
    startsWith(prefix: string): boolean {
        let current = this.root;
        for (const char of normalizeVocabularyTerm(prefix)) {
            if (!current.children.has(char)) return false;
            current = current.children.get(char)!;
        }
        return true;
    }

    clear() {
        this.root = new TrieNode();
        this.wordSet.clear();
        this.singleWords.clear();
        this.phrases.clear();
    }
}

export function findVocabularyMatches(text: string, trie: VocabularyTrie): VocabularyTextMatch[] {
    const matches: VocabularyTextMatch[] = [];

    for (const phrase of trie.getPhrases()) {
        const phraseRegex = new RegExp(buildTermPattern(phrase), 'gi');
        let match;

        while ((match = phraseRegex.exec(text)) !== null) {
            if (!hasTermBoundary(text, match.index, match.index + match[0].length)) continue;
            matches.push({
                text: match[0],
                index: match.index,
                key: phrase
            });
        }
    }

    let match;
    while ((match = WORD_TOKEN_REGEX.exec(text)) !== null) {
        const normalizedWord = normalizeVocabularyTerm(match[0]);
        if (!trie.hasSingleWord(normalizedWord)) continue;

        const wordStart = match.index;
        const wordEnd = match.index + match[0].length;
        const isPartOfPhrase = matches.some(item =>
            wordStart >= item.index && wordEnd <= item.index + item.text.length
        );

        if (!isPartOfPhrase) {
            matches.push({
                text: match[0],
                index: match.index,
                key: normalizedWord
            });
        }
    }

    matches.sort((a, b) => (a.index - b.index) || (b.text.length - a.text.length));

    const filteredMatches: VocabularyTextMatch[] = [];
    for (const matchItem of matches) {
        const lastMatch = filteredMatches[filteredMatches.length - 1];
        if (!lastMatch || matchItem.index >= lastMatch.index + lastMatch.text.length) {
            filteredMatches.push(matchItem);
        }
    }

    return filteredMatches;
}

// Singleton instance for the application
export const vocabulary = new VocabularyTrie();
