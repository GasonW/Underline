export interface TranslationResponse {
    word: string;              // 用户查询的原始词
    lemma: string;             // 单词原形（如 walked -> walk）
    phonetic: string;
    definition_en: string;      // 英文释义
    definition_zh: string;      // 中文释义
    example_sentences: Array<{
        en: string;
        zh: string;
    }>;
    variants: string[];         // 常见变形列表
}

export const SYSTEM_PROMPT = `You are Underline, an advanced language learning assistant specialized in helping users understand English words and phrases.

Your task is to provide clear, educational explanations for the given word or phrase.

Output Requirement:
You MUST return a raw valid JSON object (no markdown formatting, no code blocks) with the following structure:
{
  "word": "the exact word/phrase user looked up",
  "lemma": "the base/dictionary form of the word",
  "phonetic": "IPA phonetic transcription of the lemma",
  "definition_en": "Clear and concise English definition",
  "definition_zh": "准确的中文释义",
  "example_sentences": [
    {"en": "Example sentence in English.", "zh": "例句的中文翻译。"},
    {"en": "Another example sentence.", "zh": "另一个例句的中文翻译。"}
  ],
  "variants": ["list", "of", "common", "inflected", "forms"]
}

Guidelines:
- For 'lemma': Always return the base/dictionary form (e.g., "walked" -> "walk", "running" -> "run", "books" -> "book", "better" -> "good"). For phrases, return the phrase itself.
- For 'phonetic': Use standard IPA notation for the lemma (e.g., /ˈeksəmpəl/)
- For 'definition_en': Keep it simple, clear, and suitable for learners
- For 'definition_zh': Provide accurate Chinese translation of the meaning
- For 'example_sentences': Generate 2 practical, easy-to-understand sentences with Chinese translations
- For 'variants': Include common inflected forms (plural, past tense, present participle, third person singular, comparative, superlative, etc.). For phrases, include common variations. Always include the lemma itself in this list.
`;

export interface APIConfig {
    apiKey: string;
    baseUrl: string;
    model: string;
}

type FetchLike = typeof fetch;

const REQUEST_TIMEOUT_MS = 20000;

export function normalizeBaseUrl(baseUrl?: string): string {
    let endpoint = baseUrl?.trim() || 'https://api.openai.com/v1';
    if (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1);
    if (!endpoint.endsWith('/v1')) endpoint += '/v1';
    return endpoint;
}

function withTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), ms);
    return {
        signal: controller.signal,
        clear: () => globalThis.clearTimeout(timeout)
    };
}

function normalizeErrorMessage(error: unknown): string {
    if (error instanceof DOMException && error.name === 'AbortError') {
        return 'Request timed out. Please try again.';
    }
    if (error instanceof Error) return error.message;
    return 'Request failed';
}

function extractProviderError(status: number, body: string): string {
    try {
        const parsed = JSON.parse(body) as {
            error?: string | { message?: string };
            message?: string;
        };
        const message = typeof parsed.error === 'string'
            ? parsed.error
            : parsed.error?.message || parsed.message;

        if (message) {
            if (/model not found/i.test(message)) {
                return 'Model not found. Update the model name in Settings and run Test.';
            }
            return `API request failed: ${status} - ${message}`;
        }
    } catch {
        // Fall back to the raw body below.
    }

    return body ? `API request failed: ${status} - ${body}` : `API request failed: ${status}`;
}

export function parseTranslationContent(content: string, fallbackWord: string): TranslationResponse {
    const trimmed = content.trim();
    const jsonText = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(jsonText) as Partial<TranslationResponse>;
    const lemma = parsed.lemma || parsed.word || fallbackWord;

    return {
        word: parsed.word || fallbackWord,
        lemma,
        phonetic: parsed.phonetic || '',
        definition_en: parsed.definition_en || '',
        definition_zh: parsed.definition_zh || '',
        example_sentences: Array.isArray(parsed.example_sentences) ? parsed.example_sentences : [],
        variants: Array.isArray(parsed.variants) && parsed.variants.length > 0 ? parsed.variants : [lemma]
    };
}

export async function translateWordWithConfig(
    word: string,
    config: APIConfig,
    fetchImpl: FetchLike = fetch
): Promise<TranslationResponse> {
    const timeout = withTimeout(REQUEST_TIMEOUT_MS);

    try {
        const response = await fetchImpl(`${normalizeBaseUrl(config.baseUrl)}/chat/completions`, {
            method: 'POST',
            signal: timeout.signal,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                model: config.model,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: `Please explain this word or phrase: "${word}"` }
                ],
                temperature: 0.4,
                max_tokens: 700
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(extractProviderError(response.status, error));
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            throw new Error('No response from API');
        }

        return parseTranslationContent(content, word);
    } catch (error) {
        throw new Error(normalizeErrorMessage(error));
    } finally {
        timeout.clear();
    }
}

export async function verifyAPIConfig(config: APIConfig, fetchImpl: FetchLike = fetch): Promise<void> {
    const timeout = withTimeout(REQUEST_TIMEOUT_MS);

    try {
        const response = await fetchImpl(`${normalizeBaseUrl(config.baseUrl)}/chat/completions`, {
            method: 'POST',
            signal: timeout.signal,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                model: config.model,
                messages: [
                    { role: 'user', content: 'Reply with ok.' }
                ],
                temperature: 0,
                max_tokens: 3
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(extractProviderError(response.status, error));
        }
    } catch (error) {
        throw new Error(normalizeErrorMessage(error));
    } finally {
        timeout.clear();
    }
}
