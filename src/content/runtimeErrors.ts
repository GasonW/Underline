const EXTENSION_CONTEXT_PATTERN = /extension context invalidated|context invalidated/i;

export const EXTENSION_RELOAD_REQUIRED_MESSAGE = 'Extension was updated or reloaded. Refresh this page to continue.';

export function isExtensionContextInvalidatedError(message: string): boolean {
    return EXTENSION_CONTEXT_PATTERN.test(message);
}

export function isExtensionReloadRequiredMessage(message: string): boolean {
    return message === EXTENSION_RELOAD_REQUIRED_MESSAGE || isExtensionContextInvalidatedError(message);
}

export function normalizeRuntimeError(error: unknown): string {
    const message = error instanceof Error
        ? error.message
        : typeof error === 'string'
            ? error
            : 'Translation failed';

    if (isExtensionContextInvalidatedError(message)) {
        return EXTENSION_RELOAD_REQUIRED_MESSAGE;
    }

    return message || 'Translation failed';
}
