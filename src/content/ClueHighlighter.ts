import { findVocabularyMatches, normalizeVocabularyTerm, vocabulary } from '../utils/wordMatching';
import { type VocabularyItem, migrateVocabularyData } from '../types/vocabulary';
import { getClueModeFromStorage, getVocabularyListFromStorage } from '../utils/storage';

const HIGHLIGHT_CLASS = 'underline-clue-highlight';
const HIGHLIGHT_ATTR = 'data-underline-highlighted';
const TOOLTIP_ID = 'underline-clue-tooltip';
const SCAN_BATCH_SIZE = 80;
const MAX_TEXT_NODES_PER_SCAN = 1500;
const SKIP_SELECTOR = [
    'script',
    'style',
    'noscript',
    'textarea',
    'input',
    'select',
    'option',
    'button',
    'a',
    'code',
    'pre',
    'kbd',
    'samp',
    'svg',
    'canvas',
    '[role="button"]',
    '[aria-hidden="true"]',
    '[contenteditable="true"]',
    '[contenteditable="plaintext-only"]',
    '#underline-ai-host',
    `.${HIGHLIGHT_CLASS}`,
    `[${HIGHLIGHT_ATTR}]`
].join(',');

type IdleDeadlineLike = {
    didTimeout: boolean;
    timeRemaining: () => number;
};

function requestIdle(callback: (deadline: IdleDeadlineLike) => void) {
    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(callback, { timeout: 1000 });
        return;
    }

    globalThis.setTimeout(() => {
        callback({
            didTimeout: true,
            timeRemaining: () => 0
        });
    }, 16);
}

export class ClueHighlighter {
    isActive: boolean = false;
    private observer: MutationObserver | null = null;
    private styleElement: HTMLStyleElement | null = null;
    private vocabularyMap: Map<string, VocabularyItem> = new Map();  // 原形 -> VocabularyItem
    private variantToLemmaMap: Map<string, string> = new Map();      // 变形 -> 原形
    private currentTooltip: HTMLElement | null = null;
    private pendingScanRoots: Set<Node> = new Set();

    constructor() {
        this.init();
    }

    private async init() {
        await this.loadVocabulary();
        this.injectStyles();
        this.initListener();
        this.setupClickHandler();
    }

    private async loadVocabulary(): Promise<void> {
        if (typeof chrome !== 'undefined' && chrome.storage) {
            const items = await getVocabularyListFromStorage();
            this.hydrateVocabulary(items);
        }
    }

    private hydrateVocabulary(items: VocabularyItem[]) {
        this.vocabularyMap.clear();
        this.variantToLemmaMap.clear();
        vocabulary.clear();

        items.forEach(item => {
            const lemma = normalizeVocabularyTerm(item.word);
            this.vocabularyMap.set(lemma, item);

            vocabulary.insert(lemma);
            this.variantToLemmaMap.set(lemma, lemma);

            item.variants?.forEach(variant => {
                const v = normalizeVocabularyTerm(variant);
                if (!v) return;
                vocabulary.insert(v);
                this.variantToLemmaMap.set(v, lemma);
            });
        });

        console.log(`Underline: Loaded ${items.length} words into vocabulary (${vocabulary.singleWords.size} single words, ${vocabulary.phrases.size} phrases)`);
    }

    private injectStyles() {
        if (this.styleElement) return;

        this.styleElement = document.createElement('style');
        this.styleElement.id = 'underline-clue-styles';
        this.styleElement.textContent = `
            .${HIGHLIGHT_CLASS} {
                text-decoration: underline;
                text-decoration-color: #d4c4b0;
                text-decoration-thickness: 2px;
                text-underline-offset: 2px;
                background-color: rgba(248, 246, 244, 0.8);
                border-radius: 2px;
                cursor: pointer;
                transition: background-color 0.2s ease;
            }
            .${HIGHLIGHT_CLASS}:hover {
                background-color: #f8f6f4;
            }
            #${TOOLTIP_ID} {
                position: fixed;
                z-index: 2147483647;
                background: #f8f6f4;
                border-radius: 12px;
                border: 1px solid rgba(0, 0, 0, 0.1);
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1), 0 20px 50px -12px rgba(0, 0, 0, 0.15);
                padding: 20px;
                width: min(400px, calc(100vw - 20px));
                max-height: min(350px, calc(100vh - 20px));
                overflow: auto;
                font-family: "Public Sans", system-ui, sans-serif;
                font-size: 14px;
                line-height: 1.6;
                color: #181111;
                animation: underline-tooltip-fade-in 0.15s ease-out;
            }
            @keyframes underline-tooltip-fade-in {
                from { opacity: 0; transform: translateY(4px); }
                to { opacity: 1; transform: translateY(0); }
            }
            #${TOOLTIP_ID} .tooltip-header {
                display: flex;
                align-items: baseline;
                gap: 8px;
                margin-bottom: 12px;
            }
            #${TOOLTIP_ID} .tooltip-word {
                font-weight: 700;
                font-size: 20px;
                color: #181111;
                text-transform: capitalize;
            }
            #${TOOLTIP_ID} .tooltip-phonetic {
                font-size: 14px;
                color: rgba(24, 17, 17, 0.4);
                font-family: monospace;
            }
            #${TOOLTIP_ID} .tooltip-definition-en {
                font-size: 15px;
                color: #181111;
                line-height: 1.5;
            }
            #${TOOLTIP_ID} .tooltip-definition-zh {
                font-size: 15px;
                color: rgba(24, 17, 17, 0.5);
                line-height: 1.5;
                margin-top: 12px;
            }
            #${TOOLTIP_ID} .tooltip-example {
                background: rgba(255, 255, 255, 0.6);
                border: 1px solid rgba(0, 0, 0, 0.05);
                border-radius: 12px;
                padding: 12px;
                margin-top: 12px;
                font-size: 14px;
            }
            #${TOOLTIP_ID} .tooltip-example-label {
                font-size: 9px;
                font-weight: 600;
                color: rgba(24, 17, 17, 0.4);
                margin-bottom: 8px;
                text-transform: uppercase;
                letter-spacing: 0.15em;
            }
            #${TOOLTIP_ID} .tooltip-example-en {
                color: rgba(24, 17, 17, 0.7);
                line-height: 1.5;
            }
            #${TOOLTIP_ID} .tooltip-example-zh {
                color: rgba(24, 17, 17, 0.4);
                margin-top: 4px;
                line-height: 1.5;
            }
        `;
        document.head.appendChild(this.styleElement);
    }

    private setupClickHandler() {
        document.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;

            // Check if clicked on a highlighted word/phrase
            if (target.classList.contains(HIGHLIGHT_CLASS)) {
                e.preventDefault();
                e.stopPropagation();
                // Use the data attribute for vocabulary key, fallback to text content
                const key = target.getAttribute('data-vocabulary-key') || target.textContent?.toLowerCase() || '';
                this.showTooltip(key, target);
                return;
            }

            // Close tooltip if clicked outside
            if (this.currentTooltip && !this.currentTooltip.contains(target)) {
                this.hideTooltip();
            }
        }, true);

        // Close tooltip on scroll
        document.addEventListener('scroll', () => {
            this.hideTooltip();
        }, true);

        // Close tooltip on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideTooltip();
            }
        });
    }

    // Check if the content is a sentence/phrase (more than 4 words or contains punctuation)
    private isSentence(text: string): boolean {
        const words = text.trim().split(/\s+/);
        const hasPunctuation = /[.!?,;:]/.test(text);
        return words.length > 4 || hasPunctuation;
    }

    private showTooltip(key: string, target: HTMLElement) {
        this.hideTooltip();

        // 先通过变形找到原形
        const normalizedKey = normalizeVocabularyTerm(key);
        const lemma = this.variantToLemmaMap.get(normalizedKey);
        const item = lemma ? this.vocabularyMap.get(lemma) : this.vocabularyMap.get(normalizedKey);

        if (!item) {
            console.log(`Underline: No definition found for "${key}"`);
            return;
        }

        const tooltip = document.createElement('div');
        tooltip.id = TOOLTIP_ID;

        const isSentence = this.isSentence(item.word);
        const header = document.createElement('div');
        header.className = 'tooltip-header';

        const word = document.createElement('span');
        word.className = 'tooltip-word';
        word.textContent = item.word;
        if (isSentence) {
            word.style.fontSize = '16px';
            word.style.textTransform = 'none';
        }
        header.appendChild(word);

        if (!isSentence && item.phonetic) {
            const phonetic = document.createElement('span');
            phonetic.className = 'tooltip-phonetic';
            phonetic.textContent = item.phonetic;
            header.appendChild(phonetic);
        }

        tooltip.appendChild(header);

        if (isSentence) {
            // For sentences, only show translation
            if (item.definition_zh) {
                const translation = document.createElement('div');
                translation.className = 'tooltip-definition-zh';
                translation.style.fontSize = '15px';
                translation.style.color = '#374151';
                translation.textContent = item.definition_zh;
                tooltip.appendChild(translation);
            }
        } else {
            // For words and phrases, show full details
            // 英文释义优先展示
            if (item.definition_en) {
                const definitionEn = document.createElement('div');
                definitionEn.className = 'tooltip-definition-en';
                definitionEn.textContent = item.definition_en;
                tooltip.appendChild(definitionEn);
            }

            // 中文释义用灰色
            if (item.definition_zh) {
                const definitionZh = document.createElement('div');
                definitionZh.className = 'tooltip-definition-zh';
                definitionZh.textContent = item.definition_zh;
                tooltip.appendChild(definitionZh);
            }

            if (item.example_sentences && item.example_sentences.length > 0) {
                const example = item.example_sentences[0];
                const exampleContainer = document.createElement('div');
                exampleContainer.className = 'tooltip-example';

                const label = document.createElement('div');
                label.className = 'tooltip-example-label';
                label.textContent = 'Example';

                const exampleEn = document.createElement('div');
                exampleEn.className = 'tooltip-example-en';
                exampleEn.textContent = example.en;

                const exampleZh = document.createElement('div');
                exampleZh.className = 'tooltip-example-zh';
                exampleZh.textContent = example.zh;

                exampleContainer.append(label, exampleEn, exampleZh);
                tooltip.appendChild(exampleContainer);
            }
        }

        document.body.appendChild(tooltip);
        this.currentTooltip = tooltip;

        // Position the tooltip
        const targetRect = target.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();

        let left = targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2);
        let top = targetRect.bottom + 8;

        // Keep within viewport
        const margin = 10;
        if (left < margin) left = margin;
        if (left + tooltipRect.width > window.innerWidth - margin) {
            left = window.innerWidth - tooltipRect.width - margin;
        }

        // If not enough space below, show above
        if (top + tooltipRect.height > window.innerHeight - margin) {
            top = targetRect.top - tooltipRect.height - 8;
        }

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    private hideTooltip() {
        if (this.currentTooltip) {
            this.currentTooltip.remove();
            this.currentTooltip = null;
        }
    }

    initListener() {
        if (typeof chrome !== 'undefined' && chrome.storage) {
            // Listen for storage changes (vocabulary updates and clueMode toggle)
            chrome.storage.onChanged.addListener((changes, area) => {
                if (area === 'local') {
                    if (changes.clueMode) {
                        this.toggle(changes.clueMode.newValue as boolean);
                    }
                    if (changes.vocabularyList) {
                        // Reload vocabulary when it changes
                        const newValue = changes.vocabularyList.newValue as string[] | VocabularyItem[] | undefined;
                        const newItems = migrateVocabularyData(newValue || []);
                        this.hydrateVocabulary(newItems);

                        // Re-highlight if active
                        if (this.isActive) {
                            this.removeHighlights();
                            this.scanAndHighlight();
                        }
                    }
                }
            });

            // Initialize state from storage
            void getClueModeFromStorage().then((clueMode) => {
                if (clueMode) {
                    this.toggle(true);
                }
            });
        }
    }

    toggle(active: boolean) {
        this.isActive = active;
        if (active) {
            this.scanAndHighlight();
            this.startObserver();
        } else {
            this.stopObserver();
            this.removeHighlights();
            this.hideTooltip();
        }
    }

    private startObserver() {
        if (this.observer) return;

        this.observer = new MutationObserver((mutations) => {
            const rootsToScan: Node[] = [];
            for (const mutation of mutations) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.TEXT_NODE && node.parentElement && !this.shouldSkipTextParent(node.parentElement)) {
                            rootsToScan.push(node.parentElement);
                            continue;
                        }

                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const element = node as Element;
                            // Skip our own highlights and extension elements
                            if (!element.classList?.contains(HIGHLIGHT_CLASS) && !element.id?.includes('underline')) {
                                rootsToScan.push(element);
                            }
                        }
                    }
                }
            }

            if (rootsToScan.length > 0 && this.isActive) {
                rootsToScan.forEach(root => this.pendingScanRoots.add(root));
                this.debouncedScan();
            }
        });

        this.observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    private stopObserver() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        this.pendingScanRoots.clear();
    }

    private scanTimeout: number | null = null;
    private debouncedScan() {
        if (this.scanTimeout) {
            clearTimeout(this.scanTimeout);
        }
        this.scanTimeout = window.setTimeout(() => {
            const roots = Array.from(this.pendingScanRoots);
            this.pendingScanRoots.clear();
            if (roots.length === 0) {
                this.scanAndHighlight();
            } else {
                roots.forEach(root => this.scanAndHighlight(root));
            }
            this.scanTimeout = null;
        }, 300);
    }

    scanAndHighlight(root: Node = document.body) {
        if (!this.isActive) return;

        // Check if vocabulary is empty
        if (vocabulary.wordSet.size === 0) {
            console.log('Underline: No vocabulary words to highlight');
            return;
        }

        requestIdle(() => {
            this.processNode(root);
        });
    }

    private shouldSkipTextParent(parent: HTMLElement): boolean {
        if (parent.classList.contains(HIGHLIGHT_CLASS)) return true;
        if (parent.hasAttribute(HIGHLIGHT_ATTR) || parent.closest(`[${HIGHLIGHT_ATTR}]`)) return true;
        if (parent.isContentEditable) return true;
        if (parent.id?.includes('underline') || parent.closest('#underline-ai-host')) return true;
        return Boolean(parent.closest(SKIP_SELECTOR));
    }

    private processNode(root: Node) {
        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: (node) => {
                    if (!node.parentElement) return NodeFilter.FILTER_REJECT;

                    if (this.shouldSkipTextParent(node.parentElement)) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        const textNodes: Text[] = [];
        let currentNode = walker.nextNode();
        while (currentNode && textNodes.length < MAX_TEXT_NODES_PER_SCAN) {
            textNodes.push(currentNode as Text);
            currentNode = walker.nextNode();
        }

        if (currentNode) {
            console.warn(`Underline: scan limited to ${MAX_TEXT_NODES_PER_SCAN} text nodes for performance`);
        }

        this.processTextNodesInBatches(textNodes);
    }

    private processTextNodesInBatches(textNodes: Text[]) {
        let index = 0;

        const processBatch = () => {
            const end = Math.min(index + SCAN_BATCH_SIZE, textNodes.length);
            for (; index < end; index++) {
                const textNode = textNodes[index];
                if (textNode.isConnected && textNode.parentElement && !this.shouldSkipTextParent(textNode.parentElement)) {
                    this.highlightTextNode(textNode);
                }
            }

            if (index < textNodes.length && this.isActive) {
                requestIdle(processBatch);
            }
        };

        processBatch();
    }

    private highlightTextNode(textNode: Text) {
        const text = textNode.textContent || '';
        if (!text.trim()) return;

        const matches = findVocabularyMatches(text, vocabulary);
        if (matches.length === 0) return;

        // Create a document fragment with highlighted words/phrases
        const fragment = document.createDocumentFragment();
        let lastIndex = 0;

        for (const { text: matchText, index, key } of matches) {
            // Add text before the match
            if (index > lastIndex) {
                fragment.appendChild(document.createTextNode(text.slice(lastIndex, index)));
            }

            // Create highlight span
            const span = document.createElement('span');
            span.className = HIGHLIGHT_CLASS;
            span.setAttribute(HIGHLIGHT_ATTR, 'true');
            span.setAttribute('data-vocabulary-key', key);
            span.textContent = matchText;
            fragment.appendChild(span);

            lastIndex = index + matchText.length;
        }

        // Add remaining text
        if (lastIndex < text.length) {
            fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
        }

        // Replace the text node with the fragment
        const parent = textNode.parentNode;
        if (parent) {
            parent.replaceChild(fragment, textNode);
        }
    }

    removeHighlights() {
        // Find all highlighted elements
        const highlights = document.querySelectorAll(`.${HIGHLIGHT_CLASS}`);

        highlights.forEach(span => {
            const parent = span.parentNode;
            if (parent) {
                // Replace span with its text content
                const textNode = document.createTextNode(span.textContent || '');
                parent.replaceChild(textNode, span);

                // Normalize to merge adjacent text nodes
                parent.normalize();
            }
        });

        console.log(`Underline: Removed ${highlights.length} highlights`);
    }
}

let clueHighlighter: ClueHighlighter | null = null;

export function getClueHighlighter(): ClueHighlighter {
    clueHighlighter ??= new ClueHighlighter();
    return clueHighlighter;
}
