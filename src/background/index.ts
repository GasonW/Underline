import { translateWordWithConfig, verifyAPIConfig, type TranslationResponse } from '../utils/gpt';
import { getAPIConfigFromStorage } from '../utils/storage';
import {
    isTranslateTextRequest,
    isVerifyApiConfigRequest,
    type TranslateTextResponse,
    type TriggerTranslationMessage,
    type VerifyApiConfigResponse
} from '../types/messages';

const TRANSLATION_CACHE_TTL_MS = 10 * 60 * 1000;
const translationCache = new Map<string, { data: TranslationResponse; expiresAt: number }>();

console.log('Underline Background Service Worker Running');

chrome.runtime.onInstalled.addListener(() => {
    console.log('Underline Installed');

    chrome.contextMenus.removeAll(() => {
        chrome.contextMenus.create({
            id: "underline-translate",
            title: "Translate with Underline",
            contexts: ["selection"]
        });
    });
});

// 发送消息并支持重试
async function sendMessageWithRetry(tabId: number, message: TriggerTranslationMessage, retries = 3): Promise<void> {
    for (let i = 0; i < retries; i++) {
        try {
            await chrome.tabs.sendMessage(tabId, message);
            return;
        } catch {
            if (i < retries - 1) {
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        }
    }
    throw new Error('Failed to send message after retries');
}

function getCacheKey(text: string): string {
    return text.toLowerCase().trim();
}

async function handleTranslateText(text: string): Promise<TranslateTextResponse> {
    const normalizedText = text.trim();
    if (!normalizedText) {
        return { ok: false, error: 'No text selected.' };
    }

    const cacheKey = getCacheKey(normalizedText);
    const cached = translationCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        return { ok: true, data: cached.data };
    }

    const config = await getAPIConfigFromStorage();
    if (!config) {
        return { ok: false, error: 'API not configured. Please set your API key in Settings.' };
    }

    try {
        const data = await translateWordWithConfig(normalizedText, config);
        translationCache.set(cacheKey, {
            data,
            expiresAt: Date.now() + TRANSLATION_CACHE_TTL_MS
        });
        return { ok: true, data };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : 'Translation failed.'
        };
    }
}

async function handleVerifyApiConfig(config: {
    apiKey: string;
    baseUrl: string;
    model: string;
}): Promise<VerifyApiConfigResponse> {
    try {
        await verifyAPIConfig(config);
        return { ok: true, data: { reachable: true } };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : 'Connection failed.'
        };
    }
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (isTranslateTextRequest(message)) {
        void handleTranslateText(message.text).then(sendResponse);
        return true;
    }

    if (isVerifyApiConfigRequest(message)) {
        void handleVerifyApiConfig(message.config).then(sendResponse);
        return true;
    }

    return false;
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === "underline-translate" && info.selectionText && tab?.id) {
        const tabId = tab.id;
        const message: TriggerTranslationMessage = {
            type: 'TRIGGER_TRANSLATION',
            selectionText: info.selectionText.trim()
        };

        try {
            // 尝试发送消息
            await chrome.tabs.sendMessage(tabId, message);
        } catch {
            // Content script 未加载，先注入再发送消息
            console.log('Injecting content script...');
            try {
                await chrome.scripting.executeScript({
                    target: { tabId },
                    files: ['assets/content.js']
                });
                // 等待 content script 初始化并重试发送消息
                await new Promise(resolve => setTimeout(resolve, 500));
                await sendMessageWithRetry(tabId, message);
            } catch (e) {
                console.error('Failed to inject content script:', e);
            }
        }
    }
});
