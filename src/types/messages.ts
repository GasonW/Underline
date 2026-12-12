import type { APIConfig, TranslationResponse } from '../utils/gpt';

export interface TriggerTranslationMessage {
    type: 'TRIGGER_TRANSLATION';
    selectionText: string;
}

export interface TranslateTextRequest {
    type: 'UNDERLINE_TRANSLATE_TEXT';
    text: string;
}

export interface VerifyApiConfigRequest {
    type: 'UNDERLINE_VERIFY_API_CONFIG';
    config: APIConfig;
}

export type UnderlineRuntimeMessage =
    | TriggerTranslationMessage
    | TranslateTextRequest
    | VerifyApiConfigRequest;

export type RuntimeResponse<T> =
    | { ok: true; data: T }
    | { ok: false; error: string };

export type TranslateTextResponse = RuntimeResponse<TranslationResponse>;
export type VerifyApiConfigResponse = RuntimeResponse<{ reachable: true }>;

export function isTriggerTranslationMessage(message: unknown): message is TriggerTranslationMessage {
    if (typeof message !== 'object' || message === null) return false;
    const candidate = message as Record<string, unknown>;
    return candidate.type === 'TRIGGER_TRANSLATION' && typeof candidate.selectionText === 'string';
}

export function isTranslateTextRequest(message: unknown): message is TranslateTextRequest {
    if (typeof message !== 'object' || message === null) return false;
    const candidate = message as Record<string, unknown>;
    return candidate.type === 'UNDERLINE_TRANSLATE_TEXT' && typeof candidate.text === 'string';
}

export function isVerifyApiConfigRequest(message: unknown): message is VerifyApiConfigRequest {
    if (typeof message !== 'object' || message === null) return false;
    const candidate = message as Record<string, unknown>;
    const config = candidate.config as Record<string, unknown> | undefined;
    return candidate.type === 'UNDERLINE_VERIFY_API_CONFIG'
        && typeof config?.apiKey === 'string'
        && typeof config.baseUrl === 'string'
        && typeof config.model === 'string';
}
