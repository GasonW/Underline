import { useEffect, useState, useRef } from 'react';
import { MessageSquare } from 'lucide-react';
import TranslationModal from './TranslationModal';
import { isTriggerTranslationMessage } from '../types/messages';
import { getFloatingIconEnabledFromStorage } from '../utils/storage';

type SelectionRect = {
    left: number;
    top: number;
    width: number;
    height: number;
};

type SelectionState = {
    text: string;
    rects: SelectionRect[];
    anchor: SelectionRect;
};

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
}

function getSelectionRects(range: Range): SelectionRect[] {
    const rects = Array.from(range.getClientRects())
        .filter(rect => rect.width > 0 && rect.height > 0)
        .map(rect => ({
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height
        }));

    if (rects.length > 0) return rects;

    const rect = range.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        return [{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height
        }];
    }

    return [];
}

function getCurrentSelectionRange(): Range | null {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;

    const range = sel.getRangeAt(0);
    if (!range.toString().trim()) return null;

    return range.cloneRange();
}

function getSelectionSnapshot(textOverride?: string, rangeOverride?: Range | null): SelectionState | null {
    const activeRange = rangeOverride === undefined ? getCurrentSelectionRange() : rangeOverride;
    const text = textOverride?.trim() || activeRange?.toString().trim() || '';
    if (!text) return null;

    if (activeRange) {
        const rects = getSelectionRects(activeRange);
        if (rects.length > 0) {
            const anchor = rects[rects.length - 1];
            return { text, rects, anchor };
        }
        return null;
    }

    const fallback: SelectionRect = {
        left: window.innerWidth / 2 - 1,
        top: 96,
        width: 2,
        height: 20
    };
    return { text, rects: [], anchor: fallback };
}

export default function ContentApp() {
    const [selection, setSelection] = useState<SelectionState | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [isPinned, setIsPinned] = useState(false);
    const [floatingIconEnabled, setFloatingIconEnabled] = useState<boolean | null>(() => (
        typeof chrome === 'undefined' || !chrome.storage ? true : null
    ));
    const modalRef = useRef<HTMLDivElement>(null);
    const rangeRef = useRef<Range | null>(null);
    const selectedText = selection?.text;

    useEffect(() => {
        let mounted = true;

        if (typeof chrome === 'undefined' || !chrome.storage) {
            return;
        }

        void getFloatingIconEnabledFromStorage().then((enabled) => {
            if (!mounted) return;
            setFloatingIconEnabled(enabled);
            if (!enabled && !showModal) {
                setSelection(null);
                rangeRef.current = null;
            }
        });

        const handleStorageChange = (
            changes: Record<string, chrome.storage.StorageChange>,
            areaName: string
        ) => {
            if (areaName !== 'local' || !changes.floatingIconEnabled) return;
            const nextEnabled = changes.floatingIconEnabled.newValue !== false;
            setFloatingIconEnabled(nextEnabled);
            if (!nextEnabled && !showModal) {
                setSelection(null);
                rangeRef.current = null;
            }
        };

        chrome.storage.onChanged.addListener(handleStorageChange);
        return () => {
            mounted = false;
            chrome.storage.onChanged.removeListener(handleStorageChange);
        };
    }, [showModal]);

    useEffect(() => {
        const handleSelection = () => {
            if (showModal) return;
            if (floatingIconEnabled !== true) {
                setSelection(null);
                rangeRef.current = null;
                return;
            }

            const range = getCurrentSelectionRange();
            const snapshot = getSelectionSnapshot(undefined, range);
            if (!snapshot || snapshot.rects.length === 0) {
                if (!showModal) setSelection(null);
                rangeRef.current = null;
                return;
            }

            rangeRef.current = range;
            setSelection(snapshot);
        };

        const handleMessage = (message: unknown) => {
            if (isTriggerTranslationMessage(message) && message.selectionText) {
                const range = getCurrentSelectionRange();
                const snapshot = getSelectionSnapshot(message.selectionText, range);
                rangeRef.current = range;
                setIsPinned(false);
                if (snapshot) {
                    setSelection(snapshot);
                    setShowModal(true);
                } else {
                    setSelection(null);
                    setShowModal(false);
                }
            }
        };

        chrome.runtime.onMessage.addListener(handleMessage);
        document.addEventListener('mouseup', handleSelection, true);
        return () => {
            document.removeEventListener('mouseup', handleSelection, true);
            chrome.runtime.onMessage.removeListener(handleMessage);
        };
    }, [showModal, floatingIconEnabled]);

    useEffect(() => {
        if (!selectedText || !rangeRef.current) return;

        let frameId = 0;
        const refreshSelectionPosition = () => {
            if (frameId) window.cancelAnimationFrame(frameId);
            frameId = window.requestAnimationFrame(() => {
                const snapshot = getSelectionSnapshot(selectedText, rangeRef.current);
                if (snapshot) setSelection(snapshot);
            });
        };

        window.addEventListener('scroll', refreshSelectionPosition, true);
        window.addEventListener('resize', refreshSelectionPosition);

        return () => {
            if (frameId) window.cancelAnimationFrame(frameId);
            window.removeEventListener('scroll', refreshSelectionPosition, true);
            window.removeEventListener('resize', refreshSelectionPosition);
        };
    }, [selectedText]);

    // 点击外部关闭浮层
    useEffect(() => {
        if (!showModal || isPinned) return;

        const handleClickOutside = (e: MouseEvent) => {
            // 使用 composedPath 获取完整的事件路径（包括 Shadow DOM 内部）
            const path = e.composedPath();
            const isInsideModal = modalRef.current && path.includes(modalRef.current);

            if (!isInsideModal) {
                setShowModal(false);
                setSelection(null);
                rangeRef.current = null;
            }
        };

        // 使用 setTimeout 确保不会立即触发关闭
        const timer = setTimeout(() => {
            document.addEventListener('mousedown', handleClickOutside, true);
        }, 150);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('mousedown', handleClickOutside, true);
        };
    }, [showModal, isPinned]);

    if (!selection) return null;

    const buttonLeft = clamp(selection.anchor.left + selection.anchor.width + 6, 10, window.innerWidth - 34);
    const buttonTop = clamp(selection.anchor.top + selection.anchor.height - 12, 10, window.innerHeight - 34);

    return (
        <>
            {showModal && selection.rects.map((rect, index) => (
                <div
                    key={`${rect.left}-${rect.top}-${index}`}
                    className="fixed z-[99998] pointer-events-none rounded-[3px]"
                    style={{
                        left: rect.left,
                        top: rect.top,
                        width: rect.width,
                        height: rect.height,
                        background: 'rgba(234, 42, 51, 0.08)',
                        borderBottom: '2px solid rgba(234, 42, 51, 0.75)'
                    }}
                />
            ))}

            {!showModal && floatingIconEnabled === true && (
                <div
                    className="fixed z-[99999] pointer-events-auto"
                    style={{
                        left: buttonLeft,
                        top: buttonTop
                    }}
                >
                    <button
                        className="flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                        style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: '#f8f6f4',
                            border: '1px solid rgba(0, 0, 0, 0.08)',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                        }}
                        onClick={() => {
                            setIsPinned(false);
                            setShowModal(true);
                        }}
                    >
                        <MessageSquare size={12} color="#181111" strokeWidth={2.5} />
                    </button>
                </div>
            )}

            {showModal && (
                <div ref={modalRef}>
                    <TranslationModal
                        text={selection.text}
                        anchorRect={selection.anchor}
                        onPinnedChange={setIsPinned}
                        onClose={() => {
                            setIsPinned(false);
                            setShowModal(false);
                            setSelection(null);
                            rangeRef.current = null;
                        }}
                    />
                </div>
            )}
        </>
    );
}
