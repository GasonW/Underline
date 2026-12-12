import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    normalizeBaseUrl,
    parseTranslationContent,
    translateWordWithConfig,
    verifyAPIConfig
} from '../src/utils/gpt';

test('normalizes OpenAI-compatible base URLs', () => {
    assert.equal(normalizeBaseUrl(''), 'https://api.openai.com/v1');
    assert.equal(normalizeBaseUrl('https://proxy.example.com'), 'https://proxy.example.com/v1');
    assert.equal(normalizeBaseUrl('https://proxy.example.com/v1/'), 'https://proxy.example.com/v1');
});

test('parses raw and fenced translation JSON responses', () => {
    const raw = parseTranslationContent(
        '{"word":"running","lemma":"run","phonetic":"/rʌn/","definition_en":"move fast","definition_zh":"跑","variants":["run","runs","running"]}',
        'running'
    );

    assert.equal(raw.lemma, 'run');
    assert.deepEqual(raw.variants, ['run', 'runs', 'running']);

    const fenced = parseTranslationContent('```json\n{"word":"better","lemma":"good"}\n```', 'better');
    assert.equal(fenced.lemma, 'good');
    assert.deepEqual(fenced.example_sentences, []);
    assert.deepEqual(fenced.variants, ['good']);
});

test('sends translation requests through the configured endpoint', async () => {
    const fetchImpl: typeof fetch = async (url, init) => {
        assert.equal(url, 'https://proxy.example.com/v1/chat/completions');
        assert.equal(init?.method, 'POST');

        const headers = init?.headers as Record<string, string>;
        assert.equal(headers.Authorization, 'Bearer test-key');

        const body = JSON.parse(init?.body as string);
        assert.equal(body.model, 'gpt-test');
        assert.match(body.messages[1].content, /example/);

        return new Response(JSON.stringify({
            choices: [{
                message: {
                    content: JSON.stringify({
                        word: 'example',
                        lemma: 'example',
                        phonetic: '/ɪɡˈzæmpəl/',
                        definition_en: 'a thing used to explain',
                        definition_zh: '例子',
                        example_sentences: [{ en: 'This is an example.', zh: '这是一个例子。' }],
                        variants: ['example', 'examples']
                    })
                }
            }]
        }), { status: 200 });
    };

    const result = await translateWordWithConfig('example', {
        apiKey: 'test-key',
        baseUrl: 'https://proxy.example.com',
        model: 'gpt-test'
    }, fetchImpl);

    assert.equal(result.definition_zh, '例子');
});

test('verifies API config with a chat completion using the selected model', async () => {
    const fetchImpl: typeof fetch = async (url, init) => {
        assert.equal(url, 'https://proxy.example.com/v1/chat/completions');
        assert.equal(init?.method, 'POST');
        const headers = init?.headers as Record<string, string>;
        assert.equal(headers.Authorization, 'Bearer test-key');
        const body = JSON.parse(init?.body as string);
        assert.equal(body.model, 'gpt-test');
        assert.equal(body.max_tokens, 3);
        return new Response('{}', { status: 200 });
    };

    await verifyAPIConfig({
        apiKey: 'test-key',
        baseUrl: 'https://proxy.example.com',
        model: 'gpt-test'
    }, fetchImpl);
});

test('verification fails when the selected model is rejected', async () => {
    const fetchImpl: typeof fetch = async () => {
        return new Response(JSON.stringify({ error: 'Model not found' }), { status: 404 });
    };

    await assert.rejects(
        () => verifyAPIConfig({
            apiKey: 'test-key',
            baseUrl: 'https://proxy.example.com',
            model: 'missing-model'
        }, fetchImpl),
        /Model not found/
    );
});
