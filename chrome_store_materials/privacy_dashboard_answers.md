# Chrome Web Store Privacy Tab Answers

## Single purpose

Underline helps users learn language while browsing by providing AI-powered word lookup, contextual bilingual explanations, and local vocabulary review.

## Permission justifications

- `activeTab`: Lets the extension access the current tab only after a user action, such as selecting text or opening the extension.
- `storage`: Stores the user's API key, model/Base URL settings, and vocabulary list locally in Chrome extension storage.
- `scripting`: Injects the content script when the user triggers lookup from the context menu and the page has not already loaded the content script.
- `contextMenus`: Adds a right-click lookup action for selected text.
- Content script matches `<all_urls>`: Enables selected-text lookup across websites where the user reads English content. The content script only detects selected text and displays lookup UI; it does not track browsing history.

## Data categories to disclose

Recommended disclosures:

- User-provided content: Yes. Users enter API credentials/settings and may save words to vocabulary.
- Website content: Yes. Selected webpage text is sent to the configured AI API endpoint when the user requests a lookup.
- Authentication information: Yes. The user-provided API key is stored locally and sent to the configured AI API endpoint.
- Web browsing activity: No. The extension does not log browsing history or track visited URLs.
- Personally identifiable information: No, unless the user voluntarily selects or enters such content for lookup.
- Financial and payment information: No.
- Health information: No, unless the user voluntarily selects such content for lookup.
- Personal communications: No, unless the user voluntarily selects such content for lookup.

## Data use

Data is used only for the extension's single purpose: language lookup and vocabulary management. The extension developer does not sell data, use data for advertising, or transfer data to an extension-operated remote server.

## Remote services

By default, lookup requests go to OpenAI's API. If the user configures a custom Base URL, requests go to that user-configured endpoint.
