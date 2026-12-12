# Privacy Policy for Underline

**Last Updated: May 25, 2026**

## Introduction

Underline ("we", "our", or "the extension") is a Chrome browser extension designed to help users learn languages through AI-powered word lookups and vocabulary management. This Privacy Policy explains how we collect, use, and protect your information.

## Information We Collect

### 1. User-Provided Information
- **API Keys**: Your OpenAI-compatible API key is stored locally in your browser using Chrome's storage API. When you request a lookup, the key is sent only to the AI API endpoint you configure in the extension settings. By default, that endpoint is OpenAI's official API. If you configure a custom Base URL, your key and lookup requests are sent to that custom endpoint.
- **Vocabulary Data**: Words you save to your vocabulary list are stored locally in your browser.
- **Settings**: Your preferences, such as custom Base URL and model selection, are stored locally.

### 2. Automatically Collected Information
- **Selected Text**: When you use the lookup feature, the selected text is sent to your configured AI API endpoint for translation and definition. This data is not stored on any servers operated by the extension developer.

## How We Use Your Information

- To provide AI-powered word definitions and translations via the AI API endpoint you configure
- To maintain your personal vocabulary list locally
- To remember your settings and preferences

## Data Storage

All user data is stored **locally** in your browser using Chrome's storage API. We do not operate any external servers to collect or store your data.

## Third-Party Services

This extension uses an **OpenAI-compatible API endpoint** to provide AI-powered translations and definitions. By default, this is OpenAI's API. When you use the lookup feature:
- Your selected text is sent to the configured AI API endpoint
- Your API key is sent to that endpoint as an authorization credential
- If you use OpenAI's API, OpenAI's privacy policy applies: https://openai.com/privacy
- If you configure a custom Base URL, the privacy policy of that custom provider applies

## Data Security

- Your API key and vocabulary data are stored locally by Chrome's extension storage system
- We do not have access to your stored data
- Communications with AI providers should use HTTPS. If you configure a custom Base URL, you are responsible for choosing a trusted HTTPS endpoint.

## Your Rights

You can:
- Delete all stored data by removing the extension
- View your stored vocabulary through the extension interface
- Modify or delete individual vocabulary entries at any time

## Children's Privacy

This extension is not directed at children under 13. We do not knowingly collect personal information from children.

## Changes to This Policy

We may update this Privacy Policy from time to time. We will notify users of any significant changes through the extension update notes.

## Contact Us

If you have questions about this Privacy Policy, please create an issue on our GitHub repository.

---

**Summary**: Underline stores extension settings and vocabulary locally in your browser. For translation, it sends selected text and your API credential only to the AI API endpoint you configure. The extension developer does not collect, store, sell, or share your personal information on external servers.
The use of information received from Chrome APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.
