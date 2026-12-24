/**
 * Spw Brace Pivots
 *
 * Makes the objective (left) and subjective (right) brace walls interactive.
 * Clicking a wall cycles a dimension of experience:
 *
 *   Objective wall (left, { side) → cycles semantic density
 *     minimal → normal → rich → minimal
 *
 *   Subjective wall (right, } side) → cycles operator saturation
 *     muted → normal → vibrant → muted
 *
 * This turns the side walls — which already carry structural meaning
 * (objective = shared structure, subjective = situated meaning) — into
 * first-class customization affordances.
 *
 * Settings are persisted via the site settings bus so they survive navigation.
 *
 * Agent note (external):
 *   This file is standalone and imports only bus.js and instrumentation.js.
 *   To add a new pivot dimension, add an entry to PIVOT_SEQUENCES and wire a wall
 *   element via data-spw-pivot="<key>".
 */

import { bus } from '/public/js/kernel/bus.js';
import { markLayoutTrope } from '/public/js/kernel/instrumentation.js';

const PIVOT_SEQUENCES = {
    semanticDensity:    ['minimal', 'normal', 'rich'],
    operatorSaturation: ['muted', 'normal', 'vibrant'],
};

const PIVOT_LABELS = {
    semanticDensity: {
        minimal: '{ sparse',
        normal:  '{ balanced',
        rich:    '{ dense',
    },
    operatorSaturation: {
        muted:   'muted }',
        normal:  'vibrant }',
        vibrant: 'saturated }',
    },
};

function cycleValue(sequence, current) {
    const idx = sequence.indexOf(current);
    return sequence[(idx + 1) % sequence.length];
}

function datasetKeyFor(settingKey) {
    return `spw${settingKey.charAt(0).toUpperCase()}${settingKey.slice(1)}`;
}

function getCurrentSetting(key) {
    const datasetValue = document.documentElement?.dataset?.[datasetKeyFor(key)];
    if (datasetValue) return datasetValue;
    return globalThis.window?.spwSettings?.getValue?.(key) ?? null;
}

function setSetting(key, value) {
    const html = document.documentElement;
    if (html?.dataset) html.dataset[datasetKeyFor(key)] = value;
    bus.emit('spw:settings-request', { patch: { [key]: value }, source: 'brace-pivots' });
    const saved = globalThis.window?.spwSettings?.get?.() ?? { [key]: value };
    bus.emit('brace:pivoted', { key, value, settings: saved });

    // Enhance brace behavior as expressive topology/phase change.
    // Pivoting a brace wall (objective/subjective axis) is now a first-class
    // "brace-pivot" layout trope. This makes the structural gesture (shared vs
    // situated meaning) observable, instrumentable, and tunable — directly
    // supporting enhanced brace/operator topology for game-dev fidget imagination
    // and author manuscript layering (different audiences experience different
    // density/saturation "faces" of the same content).
    try {
        const wall = key === 'semanticDensity'
            ? document.querySelector('.spw-objective-wall, .spw-boon-wall, [data-spw-pivot="semanticDensity"], [data-spw-pivot="objective"]')
            : document.querySelector('.spw-subjective-wall, .spw-bane-wall, [data-spw-pivot="operatorSaturation"], [data-spw-pivot="subjective"]');
        if (wall) {
            markLayoutTrope(wall, 'brace-pivot', {
                reason: 'LAYOUT',
                scope: 'brace-topology',
                source: 'brace-pivots',
                tuning: { pivotKey: key, pivotValue: value },
            });
        }
    } catch (_) { /* instrumentation must never break pivots */ }

    return saved;
}

function installPivotAffordance(wall, settingKey, labelMap) {
    if (!wall) return;

    wall.setAttribute('role', 'button');
    wall.setAttribute('tabindex', '0');
    wall.setAttribute('aria-label', `Cycle ${settingKey}`);
    wall.style.cursor = 'pointer';

    const updateLabel = (value) => {
        const labelEl = wall.querySelector('.spw-pivot-label');
        if (labelEl) {
            labelEl.textContent = labelMap[value] ?? value;
        }
        wall.dataset.spwPivotValue = value;
    };

    // Inject a small label element
    const label = document.createElement('span');
    label.className = 'spw-pivot-label';
    label.setAttribute('aria-hidden', 'true');
    wall.appendChild(label);

    const current = getCurrentSetting(settingKey)
        ?? PIVOT_SEQUENCES[settingKey]?.[0]
        ?? 'normal';
    updateLabel(current);

    const activate = () => {
        const seq = PIVOT_SEQUENCES[settingKey];
        const cur = getCurrentSetting(settingKey) ?? seq[0];
        const next = cycleValue(seq, cur);
        setSetting(settingKey, next);
        updateLabel(next);

        // Visual feedback: briefly highlight the wall and pulse environmental charge
        wall.dataset.spwPivotActive = 'true';
        document.body.dataset.spwCharge = 'pulse';
        setTimeout(() => {
            delete wall.dataset.spwPivotActive;
        }, 320);
        setTimeout(() => {
            if (document.body.dataset.spwCharge === 'pulse') {
                delete document.body.dataset.spwCharge;
            }
        }, 480);
    };

    const controller = new AbortController();
    const { signal } = controller;

    wall.addEventListener('click', activate, { signal });
    wall.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
        }
    }, { signal });

    // Listen for external settings changes (e.g. from settings page)
    const unsub = bus.hear('settings:changed', (payload) => {
        const nextValue = payload?.key === settingKey ? payload.value : payload?.[settingKey];
        if (nextValue) updateLabel(nextValue);
    });

    return () => {
        controller.abort();
        if (typeof unsub === 'function') unsub();
    };
}

let activeUnbinds = [];

export function initBracePivots() {
    unmountBracePivots();
    const objectiveWall  = document.querySelector('.spw-objective-wall, .spw-boon-wall, [data-spw-pivot="semanticDensity"], [data-spw-pivot="objective"]');
    const subjectiveWall = document.querySelector('.spw-subjective-wall, .spw-bane-wall, [data-spw-pivot="operatorSaturation"], [data-spw-pivot="subjective"]');

    const u1 = installPivotAffordance(objectiveWall,  'semanticDensity',    PIVOT_LABELS.semanticDensity);
    const u2 = installPivotAffordance(subjectiveWall, 'operatorSaturation', PIVOT_LABELS.operatorSaturation);
    if (u1) activeUnbinds.push(u1);
    if (u2) activeUnbinds.push(u2);
    return unmountBracePivots;
}

export function unmountBracePivots() {
    for (const unbind of activeUnbinds) {
        try { unbind(); } catch (_) {}
    }
    activeUnbinds = [];
}

export { unmountBracePivots as unmount };

export const SPW_MODULE_EXPORT = Object.freeze({
    id: 'brace-pivots',
    mount: () => initBracePivots(),
    describes: 'brace-pivot[setting-cycle] inline defaults control',
    timingArc: 'visible-settings',
    effectScope: ['local-dom', 'root-state'],
});

export const spwModule = SPW_MODULE_EXPORT;
