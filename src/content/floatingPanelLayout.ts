export type PanelAnchorRect = {
    left: number;
    top: number;
    width: number;
    height: number;
};

export type FloatingPanelLayout = {
    left: number;
    top: number;
    maxHeight: number;
    overflowY: 'auto' | 'visible';
    placement: 'above' | 'below';
};

type LayoutOptions = {
    anchorRect: PanelAnchorRect;
    viewportWidth: number;
    viewportHeight: number;
    panelWidth: number;
    naturalHeight: number;
    margin?: number;
    gap?: number;
    maxHeightCap?: number;
    minHeight?: number;
};

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
}

export function computeFloatingPanelLayout({
    anchorRect,
    viewportWidth,
    viewportHeight,
    panelWidth,
    naturalHeight,
    margin = 10,
    gap = 8,
    maxHeightCap = 560,
    minHeight = 80
}: LayoutOptions): FloatingPanelLayout {
    const halfWidth = panelWidth / 2;
    const minLeft = halfWidth + margin;
    const maxLeft = viewportWidth - halfWidth - margin;
    const left = clamp(anchorRect.left + anchorRect.width / 2, minLeft, Math.max(minLeft, maxLeft));

    const spaceAbove = anchorRect.top - gap - margin;
    const spaceBelow = viewportHeight - anchorRect.top - anchorRect.height - gap - margin;
    const canFitAbove = spaceAbove >= naturalHeight;
    const canFitBelow = spaceBelow >= naturalHeight;
    const placement = canFitAbove || (!canFitBelow && spaceAbove >= spaceBelow) ? 'above' : 'below';
    const placementSpace = Math.max(minHeight, placement === 'above' ? spaceAbove : spaceBelow);
    const viewportSpace = Math.max(minHeight, viewportHeight - margin * 2);
    const maxHeight = Math.min(maxHeightCap, viewportSpace, placementSpace);
    const visibleHeight = Math.min(naturalHeight, maxHeight);

    const preferredTop = placement === 'above'
        ? anchorRect.top - visibleHeight - gap
        : anchorRect.top + anchorRect.height + gap;
    const top = clamp(preferredTop, margin, viewportHeight - visibleHeight - margin);

    return {
        left,
        top,
        maxHeight,
        overflowY: naturalHeight > maxHeight + 1 ? 'auto' : 'visible',
        placement
    };
}
