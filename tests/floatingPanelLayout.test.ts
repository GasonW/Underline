import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFloatingPanelLayout } from '../src/content/floatingPanelLayout';

test('floating panel grows naturally below the selection without default scroll', () => {
    const layout = computeFloatingPanelLayout({
        anchorRect: { left: 390, top: 60, width: 80, height: 22 },
        viewportWidth: 1000,
        viewportHeight: 900,
        panelWidth: 360,
        naturalHeight: 430
    });

    assert.equal(layout.placement, 'below');
    assert.equal(layout.overflowY, 'visible');
    assert.equal(layout.maxHeight, 560);
    assert.equal(layout.top, 90);
});

test('floating panel still prefers above when the full content fits there', () => {
    const layout = computeFloatingPanelLayout({
        anchorRect: { left: 390, top: 520, width: 80, height: 22 },
        viewportWidth: 1000,
        viewportHeight: 900,
        panelWidth: 360,
        naturalHeight: 260
    });

    assert.equal(layout.placement, 'above');
    assert.equal(layout.overflowY, 'visible');
    assert.equal(layout.top, 252);
});

test('floating panel scrolls only after content exceeds the chosen side space', () => {
    const layout = computeFloatingPanelLayout({
        anchorRect: { left: 390, top: 400, width: 80, height: 22 },
        viewportWidth: 1000,
        viewportHeight: 600,
        panelWidth: 360,
        naturalHeight: 700
    });

    assert.equal(layout.placement, 'above');
    assert.equal(layout.overflowY, 'auto');
    assert.equal(layout.maxHeight, 382);
    assert.equal(layout.top, 10);
});
