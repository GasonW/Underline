import { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, ChevronLeft, Loader2, MessageSquare, Network, Save } from 'lucide-react';
import { normalizeBaseUrl, type APIConfig } from '../utils/gpt';
import {
    getAPIConfigFieldsFromStorage,
    getFloatingIconEnabledFromStorage,
    saveAPIConfigToStorage,
    saveFloatingIconEnabledToStorage
} from '../utils/storage';
import type { VerifyApiConfigResponse } from '../types/messages';

interface SettingsProps {
    onBack: () => void;
}

type Status = {
    type: 'success' | 'error' | 'loading' | '';
    msg: string;
    action?: 'save' | 'test';
};

export default function Settings({ onBack }: SettingsProps) {
    const [apiKey, setApiKey] = useState('');
    const [model, setModel] = useState('gpt-4o');
    const [baseUrl, setBaseUrl] = useState('');
    const [floatingIconEnabled, setFloatingIconEnabled] = useState(true);
    const [status, setStatus] = useState<Status>({ type: '', msg: '' });

    useEffect(() => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
            void Promise.all([
                getAPIConfigFieldsFromStorage(),
                getFloatingIconEnabledFromStorage()
            ]).then(([result, storedFloatingIconEnabled]) => {
                setApiKey(result.apiKey);
                setModel(result.model);
                setBaseUrl(result.baseUrl);
                setFloatingIconEnabled(storedFloatingIconEnabled);
            });
        }
    }, []);

    const buildConfig = (): APIConfig | null => {
        const trimmedKey = apiKey.trim();
        const trimmedModel = model.trim();
        if (!trimmedKey) {
            setStatus({ type: 'error', msg: 'API Key is required' });
            return null;
        }
        if (!trimmedModel) {
            setStatus({ type: 'error', msg: 'Model name is required' });
            return null;
        }

        return {
            apiKey: trimmedKey,
            baseUrl: normalizeBaseUrl(baseUrl),
            model: trimmedModel
        };
    };

    const verifyConfig = async (config: APIConfig): Promise<void> => {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage(
                { type: 'UNDERLINE_VERIFY_API_CONFIG', config },
                (response: VerifyApiConfigResponse | undefined) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                        return;
                    }
                    if (!response) {
                        reject(new Error('No response from background service.'));
                        return;
                    }
                    if (!response.ok) {
                        reject(new Error(response.error));
                        return;
                    }
                    resolve();
                }
            );
        });
    };

    const handleSave = async () => {
        const config = buildConfig();
        if (!config) return;

        setStatus({ type: 'loading', action: 'save', msg: 'Saving...' });
        await saveAPIConfigToStorage(config);
        setStatus({ type: 'success', msg: 'Saved. Use Test to check the connection.' });
    };

    const handleTest = async () => {
        const config = buildConfig();
        if (!config) return;

        setStatus({ type: 'loading', action: 'test', msg: 'Testing connection...' });
        try {
            await verifyConfig(config);
            setStatus({ type: 'success', msg: 'Model verified.' });
        } catch (err) {
            setStatus({
                type: 'error',
                msg: err instanceof Error ? err.message : 'Connection failed.'
            });
        }
    };

    const handleFloatingIconToggle = async () => {
        const nextEnabled = !floatingIconEnabled;
        setFloatingIconEnabled(nextEnabled);
        await saveFloatingIconEnabledToStorage(nextEnabled);
        setStatus({
            type: 'success',
            msg: nextEnabled ? 'Selection icon enabled.' : 'Selection icon disabled.'
        });
    };

    const isSaving = status.type === 'loading' && status.action === 'save';
    const isTesting = status.type === 'loading' && status.action === 'test';
    const isBusy = status.type === 'loading';

    return (
        <div className="h-full flex flex-col">
            <datalist id="underline-model-suggestions">
                <option value="gpt-4o" />
                <option value="gpt-4o-mini" />
                <option value="gpt-4.1" />
                <option value="gpt-4.1-mini" />
                <option value="gpt-3.5-turbo" />
            </datalist>
            <div className="flex items-center gap-3 mb-4">
                <button
                    onClick={onBack}
                    className="p-1.5 -ml-1.5 hover:bg-black/5 rounded-full transition-colors"
                >
                    <ChevronLeft size={20} className="text-ink/50" />
                </button>
                <h2 className="text-lg font-light tracking-[0.15em] uppercase text-ink">Settings</h2>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                <div>
                    <label className="block text-[9px] uppercase kerning-wide font-semibold text-ink/40 mb-1.5">API Token</label>
                    <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="sk-..."
                        className="w-full px-3 py-2.5 bg-paper-white border border-black/5 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all text-sm zen-shadow"
                    />
                </div>

                <div>
                    <label className="block text-[9px] uppercase kerning-wide font-semibold text-ink/40 mb-1.5">
                        Base URL <span className="text-ink/20 font-normal normal-case tracking-normal">(Optional)</span>
                    </label>
                    <input
                        type="text"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        placeholder="https://api.openai.com/v1"
                        className="w-full px-3 py-2.5 bg-paper-white border border-black/5 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all text-sm zen-shadow"
                    />
                </div>

                <div>
                    <label className="block text-[9px] uppercase kerning-wide font-semibold text-ink/40 mb-1.5">Model</label>
                    <input
                        list="underline-model-suggestions"
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        placeholder="gpt-4o or your provider's model name"
                        className="w-full px-3 py-2.5 bg-paper-white border border-black/5 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all text-sm zen-shadow"
                    />
                </div>

                <div className="bg-paper-white border border-black/5 rounded-xl zen-shadow px-3 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <MessageSquare size={15} className="text-primary" />
                        </div>
                        <div className="min-w-0">
                            <label
                                htmlFor="floating-icon-toggle"
                                className="block text-[9px] uppercase kerning-wide font-semibold text-ink/40 mb-0.5"
                            >
                                Selection Icon
                            </label>
                            <p className="text-xs text-ink/60 leading-snug">
                                Show the floating lookup button after text selection.
                            </p>
                        </div>
                    </div>
                    <button
                        id="floating-icon-toggle"
                        type="button"
                        role="switch"
                        aria-checked={floatingIconEnabled}
                        onClick={handleFloatingIconToggle}
                        disabled={isBusy}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${floatingIconEnabled ? 'bg-primary' : 'bg-ink/20'}`}
                    >
                        <span
                            className={`size-5 rounded-full bg-white shadow-sm transition-transform ${floatingIconEnabled ? 'translate-x-5' : 'translate-x-0.5'}`}
                        />
                    </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={handleSave}
                        disabled={isBusy}
                        className="w-full py-2.5 rounded-xl font-medium zen-shadow transition-all flex items-center justify-center gap-2 text-white active:scale-[0.98] hover:opacity-90 disabled:opacity-60"
                        style={{ backgroundColor: '#10b981' }}
                    >
                        {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                        <span className="text-sm">{isSaving ? 'Saving...' : 'Save'}</span>
                    </button>

                    <button
                        onClick={handleTest}
                        disabled={isBusy}
                        className="w-full py-2.5 rounded-xl font-medium zen-shadow transition-all flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-90 disabled:opacity-60"
                        style={{ backgroundColor: 'rgba(24, 17, 17, 0.06)', color: '#181111' }}
                    >
                        {isTesting ? <Loader2 className="animate-spin" size={16} /> : <Network size={16} />}
                        <span className="text-sm">{isTesting ? 'Testing...' : 'Test'}</span>
                    </button>
                </div>

                {status.msg && (
                    <div className={`text-center text-xs font-medium flex items-center justify-center gap-1.5 p-2 rounded-lg
                        ${status.type === 'success' ? 'bg-green-50 text-green-700' : ''}
                        ${status.type === 'error' ? 'bg-red-50 text-red-700' : ''}
                        ${status.type === 'loading' ? 'bg-green-50 text-green-700' : ''}
                    `}>
                        {status.type === 'success' && <CheckCircle size={14} />}
                        {status.type === 'error' && <AlertCircle size={14} />}
                        {status.type === 'loading' && <Loader2 className="animate-spin" size={14} />}
                        {status.msg}
                    </div>
                )}
            </div>
        </div>
    );
}
