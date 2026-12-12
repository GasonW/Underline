import test from 'node:test';
import assert from 'node:assert/strict';
import {
    EXTENSION_RELOAD_REQUIRED_MESSAGE,
    isExtensionReloadRequiredMessage,
    normalizeRuntimeError
} from '../src/content/runtimeErrors';

test('normalizes invalidated extension context errors into refresh guidance', () => {
    assert.equal(
        normalizeRuntimeError(new Error('Extension context invalidated.')),
        EXTENSION_RELOAD_REQUIRED_MESSAGE
    );
    assert.equal(isExtensionReloadRequiredMessage(EXTENSION_RELOAD_REQUIRED_MESSAGE), true);
});

test('keeps regular runtime errors intact', () => {
    assert.equal(normalizeRuntimeError(new Error('API not configured.')), 'API not configured.');
    assert.equal(isExtensionReloadRequiredMessage('API not configured.'), false);
});
