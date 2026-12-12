import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { AlertCircle, Check, Loader2, Pin, PinOff, Plus, X } from 'lucide-react';
import { vocabulary } from '../utils/wordMatching';
import { type TranslationResponse } from '../utils/gpt';
import { addTranslationToVocabulary, isVocabularyItemSaved } from '../utils/storage';
import type { TranslateTextResponse } from '../types/messages';
import { computeFloatingPanelLayout, type PanelAnchorRect } from './floatingPanelLayout';
import { isExtensionReloadRequiredMessage, normalizeRuntimeError } from './runtimeErrors';

interface Props {
    text: string;
    onClose: () => void;
    onPinnedChange?: (isPinned: boolean) => void;
    anchorRect: PanelAnchorRect;
}

function requestTranslation(text: string): Promise<TranslationResponse> {
    return new Promise((resolve, reject) => {
        try {
            chrome.runtime.sendMessage(
                { type: 'UNDERLINE_TRANSLATE_TEXT', text },
                (response: TranslateTextResponse | undefined) => {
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

                    resolve(response.data);
                }
            );
        } catch (error) {
            reject(error);
        }
    });
}

export default function TranslationModal({ text, onClose, onPinnedChange, anchorRect }: Props) {
    const [isPinned, setIsPinned] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<TranslationResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isAdded, setIsAdded] = useState(false);
    const [panelHeight, setPanelHeight] = useState(0);
    const panelRef = useRef<HTMLDivElement>(null);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const modalWidth = Math.min(360, Math.max(280, viewportWidth - 20));
    const estimatedHeight = isLoading ? 112 : error ? 150 : 260;

    useEffect(() => {
        let isMounted = true;

        const fetchTranslation = async () => {
            try {
                setIsLoading(true);
                setError(null);
                setIsAdded(false);
                const result = await requestTranslation(text);
                if (!isMounted) return;
                setData(result);
                const exists = await isVocabularyItemSaved(result.lemma);
                if (!isMounted) return;
                setIsAdded(exists);
            } catch (err) {
                if (!isMounted) return;
                setError(normalizeRuntimeError(err));
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        fetchTranslation();
        return () => {
            isMounted = false;
        };
    }, [text]);

    useEffect(() => {
        onPinnedChange?.(isPinned);
    }, [isPinned, onPinnedChange]);

    useLayoutEffect(() => {
        const node = panelRef.current;
        const height = Math.ceil(node?.scrollHeight || node?.getBoundingClientRect().height || 0);
        setPanelHeight(current => Math.abs(current - height) > 1 ? height : current);
    }, [data, error, isAdded, isLoading, modalWidth, text]);

    const handleAddToVocabulary = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isAdded || !data) return;

        try {
            const item = await addTranslationToVocabulary(data);
            vocabulary.insert(item.word);
            item.variants.forEach(variant => vocabulary.insert(variant));
            setIsAdded(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save vocabulary.');
        }
    };

    const naturalPanelHeight = panelHeight || estimatedHeight;
    const layout = computeFloatingPanelLayout({
        anchorRect,
        viewportWidth,
        viewportHeight,
        panelWidth: modalWidth,
        naturalHeight: naturalPanelHeight
    });
    const isPhrase = text.trim().split(/\s+/).length > 1;
    const title = data?.lemma || text;
    const shouldShowRefreshAction = error ? isExtensionReloadRequiredMessage(error) : false;

    return (
        <div
            ref={panelRef}
            className="fixed z-[100000] pointer-events-auto rounded-xl p-3 text-sm font-sans"
            style={{
                left: layout.left,
                top: layout.top,
                width: modalWidth,
                maxHeight: layout.maxHeight,
                overflowY: layout.overflowY,
                overscrollBehavior: layout.overflowY === 'auto' ? 'contain' : 'auto',
                transform: 'translateX(-50%)',
                boxShadow: '0 12px 34px rgba(24, 17, 17, 0.16), 0 2px 8px rgba(24, 17, 17, 0.08)',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                background: '#f8f6f4',
                color: '#181111',
                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            }}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Header: 单词 + 音标 + 操作按钮 */}
            <div className="flex justify-between items-start gap-2 mb-2">
                <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
                    <h3
                        className="font-bold text-lg leading-snug"
                        style={{
                            color: '#181111',
                            maxWidth: modalWidth - 88,
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            wordBreak: 'break-word'
                        }}
                        title={title}
                    >
                        {title}
                    </h3>
                    {!isPhrase && data?.phonetic && (
                        <span className="font-mono text-sm" style={{ color: 'rgba(24, 17, 17, 0.4)' }}>{data.phonetic}</span>
                    )}
                    {!isPhrase && data && data.lemma.toLowerCase() !== text.toLowerCase() && (
                        <span className="text-sm" style={{ color: 'rgba(24, 17, 17, 0.4)' }}>← {text}</span>
                    )}
                </div>
                <div className="flex gap-1">
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsPinned(!isPinned); }}
                        className="p-1.5 rounded-lg transition-colors hover:bg-black/5"
                        style={{ color: isPinned ? '#181111' : 'rgba(24, 17, 17, 0.3)' }}
                        title={isPinned ? 'Unpin' : 'Pin'}
                    >
                        {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        className="p-1.5 rounded-lg transition-colors hover:bg-black/5"
                        style={{ color: 'rgba(24, 17, 17, 0.3)' }}
                        title="Close"
                    >
                        <X size={14} />
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-4" style={{ color: 'rgba(24, 17, 17, 0.4)' }}>
                    <Loader2 className="animate-spin" size={24} />
                </div>
            ) : error ? (
                <div className="py-4">
                    <div className="flex items-center gap-2 mb-2" style={{ color: '#b91c1c' }}>
                        <AlertCircle size={16} />
                        <span className="font-medium">Error</span>
                    </div>
                    <p className="text-xs" style={{ color: 'rgba(24, 17, 17, 0.5)' }}>{error}</p>
                    {error.includes('API not configured') && (
                        <p className="text-xs mt-2" style={{ color: '#b91c1c' }}>
                            Click the extension icon → Settings to configure your API key.
                        </p>
                    )}
                    {shouldShowRefreshAction && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                window.location.reload();
                            }}
                            className="mt-3 w-full py-2 rounded-lg font-medium text-xs transition-all active:scale-[0.98]"
                            style={{
                                background: '#ea2a33',
                                color: 'white'
                            }}
                        >
                            Refresh Page
                        </button>
                    )}
                </div>
            ) : data ? (
                <div className="space-y-2.5">
                    {/* 英文释义 - 优先展示 */}
                    {data.definition_en && (
                        <p className="text-[15px] leading-relaxed" style={{ color: '#181111' }}>{data.definition_en}</p>
                    )}

                    {/* 中文释义 - 灰色非强调 */}
                    {data.definition_zh && (
                        <p className="text-[15px] leading-relaxed" style={{ color: 'rgba(24, 17, 17, 0.5)' }}>{data.definition_zh}</p>
                    )}

                    {/* 例句 */}
                    {data.example_sentences && data.example_sentences.length > 0 && (
                        <div className="p-2.5 rounded-lg text-sm" style={{ background: 'rgba(255, 255, 255, 0.6)', border: '1px solid rgba(0, 0, 0, 0.05)' }}>
                            <p className="font-semibold mb-2" style={{ color: 'rgba(24, 17, 17, 0.4)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.15em' }}>Example</p>
                            <p className="leading-relaxed" style={{ color: 'rgba(24, 17, 17, 0.7)' }}>{data.example_sentences[0].en}</p>
                            <p className="mt-1 leading-relaxed" style={{ color: 'rgba(24, 17, 17, 0.4)' }}>{data.example_sentences[0].zh}</p>
                        </div>
                    )}

                    {/* 添加到生词本按钮 */}
                    <button
                        onClick={handleAddToVocabulary}
                        disabled={isAdded}
                        className="w-full py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                        style={{
                            background: isAdded ? 'rgba(16, 185, 129, 0.1)' : '#ea2a33',
                            color: isAdded ? '#059669' : 'white',
                            cursor: isAdded ? 'default' : 'pointer',
                            boxShadow: isAdded ? 'none' : '0 1px 2px rgba(234, 42, 51, 0.18)'
                        }}
                    >
                        {isAdded ? (
                            <>
                                <Check size={16} />
                                Added to Vocabulary
                            </>
                        ) : (
                            <>
                                <Plus size={16} />
                                Add to Vocabulary
                            </>
                        )}
                    </button>
                </div>
            ) : null}
        </div>
    );
}
