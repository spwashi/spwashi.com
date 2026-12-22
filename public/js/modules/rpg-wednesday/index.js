import { emitSpwAction } from '/public/js/kernel/shared.js';
import { createAssetAtlasController } from '/public/js/modules/rpg-wednesday/asset-atlas.js';
import { initRpgCharacterLab } from '/public/js/modules/rpg-wednesday/character-lab.js';
import { initRpgTropeDeck } from '/public/js/modules/rpg-wednesday/trope-deck.js';
import { RPG_WORKBENCH_COPY, notifyRpgStateChange, workbenchLegendHtml } from '/public/js/modules/rpg-wednesday/contract.js';
import { ensureRpgCuratorWidget } from '/public/js/modules/rpg-wednesday/curate.js';
import { initRpgLanguageEvolution } from '/public/js/modules/rpg-wednesday/language-evolution.js';
import { initNameCadence } from '/public/js/modules/rpg-wednesday/name-cadence.js';
import { initMoraleCloses } from '/public/js/modules/rpg-wednesday/morale-closes.js';
import { initRpgWorldLab } from '/public/js/modules/rpg-wednesday/world-lab.js';
import {
    createElement,
    createField,
    createFrameHeading,
    createShortcutToken
} from '/public/js/modules/rpg-wednesday/dom.js';
import { createClockFace, gatherTableForce, mountTablePhysics } from '/public/js/modules/rpg-wednesday/table-play.js';
import {
    RPG_SHORTCUT_ACTIONS,
    RPG_SHORTCUT_SECTIONS,
    createShortcutManager
} from '/public/js/modules/rpg-wednesday/shortcuts.js';
import {
    CLOCK_SEGMENT_OPTIONS,
    DASH_VALUE,
    RPG_ROUTE_RE,
    buildSessionBrief,
    clearStateAssetImages,
    cloneDefaultState,
    collectExportState,
    createStorage,
    formatClockSummary,
    formatStatusTime,
    getActiveActor,
    getPressureClock,
    makeId,
    normalizeAsset,
    normalizeState,
    persistImportedAssetImages,
    previewText,
    safeJsonParse
} from '/public/js/modules/rpg-wednesday/state.js';

const debounce = (fn, ms) => {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
};

const buildRpgModeDescriptor = () => {
    const path = window.location.pathname.replace(/\/+$/, '/') || '/';

    if (path === '/play/rpg-wednesday/sessions/') {
        return {
            pill: 'session memory',
            title: 'RPG Mode',
            note: 'Write dated events first, then revise cast and world entries only after details recur enough to hold weight.'
        };
    }

    if (path === '/play/rpg-wednesday/cast/') {
        return {
            pill: 'cast memory',
            title: 'RPG Mode',
            note: 'Try a voice in character development. If someone at the table asks to hear it again, give the speaker a place in the cast.'
        };
    }

    if (path === '/play/rpg-wednesday/character/') {
        return {
            pill: 'character focus',
            title: 'RPG Mode',
            note: 'Start with one person: name, art, and current pressure. Keep the character individual here before folding anything into cast memory or broader campaign lore.'
        };
    }

    if (path === '/play/rpg-wednesday/world/') {
        return {
            pill: 'world register',
            title: 'RPG Mode',
            note: 'Write down what happened. If it changes what the next visitor can do, keep the rule here.'
        };
    }

    if (path === '/play/rpg-wednesday/arcs/') {
        return {
            pill: 'arc pressure',
            title: 'RPG Mode',
            note: 'Arcs should emerge from repeated session pressure. Update the dated record first, then let character and cast changes follow the pattern.'
        };
    }

    if (path === '/rpg/') {
        return {
            pill: 'quick portal',
            title: 'RPG Mode',
            note: 'This short route is the fast way back into RPG Wednesday when you want to update a character card, log a session, or re-enter the topic cluster.'
        };
    }

    return {
        pill: 'campaign surface',
        title: 'RPG Mode',
        note: 'Character sheets are the best first artifact. Update the card when canon changes, then move stable versions into cast memory or session recap surfaces.'
    };
};

const ensureRpgModeWidget = () => {
    if (document.querySelector('[data-rpg-mode-widget]')) return;

    const article = document.querySelector('main article');
    if (!article) return;

    // Keep the authored opening above the two tools, including on register pages.
    const hero = article.querySelector(':scope > .site-hero, :scope > [data-spw-region-role="entry-spine"]');
    const descriptor = buildRpgModeDescriptor();
    const hasLocalKit = Boolean(document.querySelector('[data-rpg-gameplay-kit], #local-gameplay-kit'));
    const actions = createElement('div', {
        className: 'frame-operators',
        'data-spw-slot': 'actions',
        'aria-label': 'RPG mode actions'
    }, [
        createElement('a', {
            className: 'spw-chip',
            href: '/play/rpg-wednesday/character/',
            text: '@ character development'
        }),
        createElement('a', {
            className: 'spw-chip',
            href: '/play/rpg-wednesday/cast/',
            text: '~ cast register'
        }),
        createElement('a', {
            className: 'spw-chip',
            href: '/tools/character-sheet/',
            text: '^ translation sheet'
        }),
        createElement('a', {
            className: 'spw-chip',
            href: hasLocalKit ? '#local-gameplay-kit' : '/play/rpg-wednesday/sessions/',
            text: hasLocalKit ? '@ local kit' : '@ session log'
        }),
        createElement('a', {
            className: 'spw-chip',
            href: '/topics/',
            text: '? topics atlas'
        })
    ]);

    const widget = createElement('aside', {
        className: 'spw-frame rpg-mode-widget',
        'data-rpg-mode-widget': 'true',
        'data-spw-kind': 'frame',
        'data-spw-role': 'guidance',
        'data-spw-context': 'play',
        'data-spw-category-family': 'portal',
        'data-spw-affordance': 'navigate',
        'data-spw-seed': 'page_play_play_rpg_wednesday__rpg_mode_widget'
    }, [
        createFrameHeading({
            href: '/rpg/',
            sigilText: '#>rpg_mode',
            title: descriptor.title,
            operator: 'frame'
        }),
        createElement('div', { className: 'spec-strip' }, [
            createElement('span', { className: 'spec-pill', text: descriptor.pill }),
            createElement('span', { className: 'spec-pill', text: 'character updates' }),
            createElement('span', { className: 'spec-pill', text: 'fast entry' })
        ]),
        createElement('div', { className: 'rpg-mode-widget__body' }, [
            createElement('div', { className: 'rpg-mode-widget__copy' }, [
                createElement('p', { text: descriptor.note }),
                createElement('p', {
                    className: 'frame-note',
                    text: 'Update a sheet in the builder. Link each change to the session where it happened.'
                })
            ]),
            actions
        ])
    ]);

    if (hero && hero.parentElement === article) {
        hero.insertAdjacentElement('afterend', widget);
        return;
    }

    article.prepend(widget);
};

const downloadText = (filename, text) => {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = createElement('a', {
        href: url,
        download: filename
    });
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
};

const copyText = async (text) => {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const fallback = createElement('textarea', {
        value: text,
        readOnly: true,
        'aria-hidden': 'true'
    });
    fallback.style.position = 'fixed';
    fallback.style.left = '-9999px';
    document.body.appendChild(fallback);
    fallback.select();
    const copied = document.execCommand('copy');
    fallback.remove();

    if (!copied) {
        throw new Error('copy failed');
    }
};

const humanizeEvidenceToken = (value = '') => String(value || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const readEvidenceCardTitle = (card) => {
    const title = card.querySelector('strong')?.textContent?.trim();
    if (title) return title;
    const sigil = card.querySelector('.frame-card-sigil')?.textContent?.trim();
    return sigil || card.dataset.spwCard || 'Evidence card';
};

const buildEvidenceBrief = (card) => {
    const title = readEvidenceCardTitle(card);
    const lines = [
        `Quest/card: ${title}`,
        `Skill: ${humanizeEvidenceToken(card.dataset.spwSkill) || 'not specified'}`,
        `Discipline: ${humanizeEvidenceToken(card.dataset.spwDiscipline) || 'not specified'}`,
        `Pressure: ${humanizeEvidenceToken(card.dataset.spwPressure) || 'not specified'}`,
        `Output: ${humanizeEvidenceToken(card.dataset.spwOutput) || 'not specified'}`,
        `Timebox: ${humanizeEvidenceToken(card.dataset.spwTimebox) || 'not specified'}`,
        `Evidence: ${humanizeEvidenceToken(card.dataset.spwEvidence) || 'not specified'}`,
    ];

    const next = card.dataset.spwNext;
    if (next) {
        lines.push(`Next: ${next}`);
    }

    return lines.join('\n');
};

const createEvidenceChip = (value, fallback) => createElement('span', {
    className: 'spw-evidence-protocol__chip',
    text: humanizeEvidenceToken(value) || fallback,
});

const initEvidenceProtocolCards = () => {
    const cards = Array.from(document.querySelectorAll('.frame-card[data-spw-evidence]'))
        .filter((card) => card instanceof HTMLElement && card.dataset.spwEvidenceHydrated !== 'true');

    if (!cards.length) return null;

    const cleanup = [];

    cards.forEach((card) => {
        card.dataset.spwEvidenceHydrated = 'true';
        card.dataset.spwStateContract = card.dataset.spwStateContract || 'evidence-brief';

        const button = createElement('button', {
            type: 'button',
            className: 'spw-evidence-brief-btn',
            text: 'copy evidence brief',
            'aria-label': `Copy evidence brief for ${readEvidenceCardTitle(card)}`,
        });

        const row = createElement('div', {
            className: 'spw-evidence-protocol',
            'data-spw-slot': 'actions',
            'data-spw-feature': 'evidence-brief',
        }, [
            createEvidenceChip(card.dataset.spwSkill, 'skill'),
            createEvidenceChip(card.dataset.spwTimebox, 'timebox'),
            createEvidenceChip(card.dataset.spwOutput, 'output'),
            button,
        ]);

        const handleCopy = async () => {
            const previousState = card.dataset.spwCardState || '';
            try {
                await copyText(buildEvidenceBrief(card));
                card.dataset.spwCardState = 'copied';
                button.textContent = 'copied';
                emitSpwAction('@evidence_brief.copy', `copied evidence brief for ${readEvidenceCardTitle(card)}`);
                window.setTimeout(() => {
                    if (previousState) {
                        card.dataset.spwCardState = previousState;
                    } else {
                        delete card.dataset.spwCardState;
                    }
                    button.textContent = 'copy evidence brief';
                }, 1400);
            } catch (_) {
                card.dataset.spwCardState = 'error';
                button.textContent = 'copy failed';
                window.setTimeout(() => {
                    if (previousState) {
                        card.dataset.spwCardState = previousState;
                    } else {
                        delete card.dataset.spwCardState;
                    }
                    button.textContent = 'copy evidence brief';
                }, 1600);
            }
        };

        button.addEventListener('click', handleCopy);
        card.appendChild(row);

        cleanup.push(() => {
            button.removeEventListener('click', handleCopy);
            row.remove();
            delete card.dataset.spwEvidenceHydrated;
        });
    });

    return {
        destroy: () => cleanup.forEach((fn) => fn()),
    };
};

export const initRpgWednesday = () => {
    if (!RPG_ROUTE_RE.test(window.location.pathname)) return null;
    ensureRpgModeWidget();

    const controllers = [];
    const curator = ensureRpgCuratorWidget();
    if (curator) controllers.push(curator);
    const evidenceCards = initEvidenceProtocolCards();
    if (evidenceCards) controllers.push(evidenceCards);
    const nameCadence = initNameCadence(document);
    if (nameCadence) controllers.push(nameCadence);
    const moraleCloses = initMoraleCloses(document, { emit: emitSpwAction });
    if (moraleCloses) controllers.push(moraleCloses);

    const characterSection = document.querySelector('[data-rpg-character-lab]');
    if (characterSection instanceof HTMLElement && characterSection.dataset.rpgHydrated !== 'true') {
        const characterLab = initRpgCharacterLab(characterSection);
        if (characterLab) controllers.push(characterLab);
    }

    const tropeDeckSection = document.querySelector('[data-rpg-trope-deck]');
    if (tropeDeckSection instanceof HTMLElement && tropeDeckSection.dataset.rpgHydrated !== 'true') {
        const tropeDeck = initRpgTropeDeck(tropeDeckSection);
        if (tropeDeck) controllers.push(tropeDeck);
    }

    const languageSection = document.querySelector('[data-rpg-language-evolution]');
    if (languageSection instanceof HTMLElement && languageSection.dataset.rpgHydrated !== 'true') {
        const languageEvolution = initRpgLanguageEvolution(languageSection);
        if (languageEvolution) controllers.push(languageEvolution);
    }

    const worldSection = document.querySelector('[data-rpg-world-lab]');
    if (worldSection instanceof HTMLElement && worldSection.dataset.rpgHydrated !== 'true') {
        const worldLab = initRpgWorldLab(worldSection);
        if (worldLab) controllers.push(worldLab);
    }

    const section = document.querySelector('[data-rpg-gameplay-kit]');
    if (!section || section.dataset.rpgHydrated === 'true') {
        return controllers.length
            ? {
                destroy: () => {
                    controllers.forEach((controller) => controller.destroy?.());
                }
            }
            : null;
    }

    const storage = createStorage();
    let state = storage.read();
    let physicsApi = null;

    section.className = 'spw-frame rpg-gameplay-kit rpg-workbench rpg-workbench--kit';
    section.id = 'local-gameplay-kit';
    section.dataset.rpgGameplayKit = 'true';
    section.dataset.rpgHydrated = 'true';
    section.dataset.spwRole = 'local-register';
    section.dataset.spwMeaning = 'private gameplay state';
    section.replaceChildren();

    const heading = createFrameHeading({
        href: '#local-gameplay-kit',
        sigilText: '@local_gameplay_kit',
        title: 'Local Gameplay Kit',
        operator: 'action'
    });

    const privacy = createElement('p', {
        className: 'inline-note',
        text: storage.available
            ? RPG_WORKBENCH_COPY.kitIntro
            : RPG_WORKBENCH_COPY.storageUnavailable
    });

    const kitLegend = createElement('p', {
        className: 'rpg-workbench__legend',
        html: workbenchLegendHtml('Kit rule', RPG_WORKBENCH_COPY.kitBenchRule),
        trusted: true
    });

    const jumpbar = createElement('nav', {
        className: 'rpg-gameplay-jumpbar',
        'aria-label': 'Local gameplay kit sections'
    }, [
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-scene', text: '@ scene' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-initiative', text: '@ initiative' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-clocks', text: '@ clocks' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-physics', text: '@ physics' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-assets', text: '@ assets' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-notes', text: '~ notes' }),
        createElement('a', { className: 'spw-chip', href: '#rpg-kit-brief', text: '~ brief' }),
        createElement('a', { className: 'spw-chip', href: '#rpgw-state-curator', text: '~ curator' }),
        createElement('a', { className: 'spw-chip', href: '/play/rpg-wednesday/#language-evolution', text: '~ language' }),
        createElement('a', { className: 'spw-chip', href: '/play/rpg-wednesday/character/#character-development', text: '@ character' }),
        createElement('a', { className: 'spw-chip', href: '/play/rpg-wednesday/world/#world-slots', text: '^ world' })
    ]);

    const shortcutGroups = createElement('div', {
        className: 'rpg-gameplay-shortcuts',
        'aria-label': 'Keyboard shortcuts'
    }, [
        createElement('div', { className: 'rpg-gameplay-shortcuts__group' }, [
            createElement('strong', { text: 'Jump' }),
            createElement('div', { className: 'rpg-shortcut-row' }, RPG_SHORTCUT_SECTIONS.map((shortcut) => (
                createShortcutToken(shortcut)
            )))
        ]),
        createElement('div', { className: 'rpg-gameplay-shortcuts__group' }, [
            createElement('strong', { text: 'Actions' }),
            createElement('div', { className: 'rpg-shortcut-row' }, RPG_SHORTCUT_ACTIONS.map((shortcut) => (
                createShortcutToken(shortcut)
            )))
        ])
    ]);

    const { field: sceneField, input: sceneInput } = createField({
        id: 'rpg-scene',
        label: 'Current scene',
        value: state.scene,
        rows: 2,
        placeholder: 'Where are we right now?'
    });
    const { field: objectiveField, input: objectiveInput } = createField({
        id: 'rpg-objective',
        label: 'Immediate objective',
        value: state.objective,
        rows: 2,
        placeholder: 'What is the table trying to resolve next?'
    });
    const { field: partyField, input: partyInput } = createField({
        id: 'rpg-party',
        label: 'Active party',
        value: state.party,
        rows: 3,
        placeholder: 'PCs, companions, or players present tonight'
    });
    const { field: notesField, input: notesInput } = createField({
        id: 'rpg-notes',
        label: 'Scratch notes',
        value: state.notes,
        rows: 5,
        placeholder: 'Private notes, rulings, loose details, reminders'
    });
    const { field: characterBeatField, input: characterBeatInput } = createField({
        id: 'rpg-character-beat',
        label: 'Character beat / fallout',
        value: state.characterBeat,
        rows: 4,
        placeholder: 'What changed in a person? What now feels heavier, stranger, or newly possible?'
    });
    const { field: canonCandidatesField, input: canonCandidatesInput } = createField({
        id: 'rpg-canon-candidates',
        label: 'Canon candidates',
        value: state.canonCandidates,
        rows: 4,
        placeholder: 'Names, places, items, rules, or promises worth promoting into cast or world memory'
    });
    const { field: seedsField, input: seedsInput } = createField({
        id: 'rpg-seeds',
        label: 'Session recap seeds',
        value: state.seeds,
        rows: 5,
        placeholder: 'Moments worth turning into a public recap later'
    });
    const { field: nameFabricField, input: nameFabricInput } = createField({
        id: 'rpg-name-fabric',
        label: 'Name fabric / language drift',
        value: state.nameFabric,
        rows: 4,
        placeholder: 'Acronym pressure, title mutations, boon/bane drift, or wording that starts acting like a world rule'
    });

    const initiativeList = createElement('div', {
        className: 'rpg-gameplay-list',
        role: 'list',
        'aria-label': 'Initiative actors'
    });
    const clocksList = createElement('div', {
        className: 'rpg-gameplay-list',
        role: 'list',
        'aria-label': 'Gameplay clocks'
    });
    const status = createElement('p', {
        className: 'rpg-gameplay-status',
        role: 'status',
        'aria-live': 'polite',
        text: formatStatusTime(state.updatedAt)
    });
    const dashboard = createElement('div', {
        className: 'rpg-gameplay-dashboard',
        role: 'list',
        'aria-label': 'Current table summary'
    });

    let statusTimer = 0;
    const syncSavedStatus = () => {
        status.textContent = storage.available
            ? formatStatusTime(state.updatedAt)
            : 'local storage unavailable; changes are only in memory';
    };
    const setTransientStatus = (message) => {
        clearTimeout(statusTimer);
        status.textContent = message;
        statusTimer = window.setTimeout(() => {
            syncSavedStatus();
        }, 2000);
    };

    const createDashboardStat = (label) => {
        const value = createElement('strong', {
            className: 'rpg-gameplay-stat-value',
            text: DASH_VALUE
        });
        dashboard.appendChild(createElement('div', {
            className: 'rpg-gameplay-stat',
            role: 'listitem'
        }, [
            createElement('span', { className: 'rpg-gameplay-stat-label', text: label }),
            value
        ]));
        return value;
    };
    const dashboardValues = {
        scene: createDashboardStat('Scene'),
        objective: createDashboardStat('Objective'),
        actors: createDashboardStat('Actors'),
        clocks: createDashboardStat('Clocks'),
        assets: createDashboardStat('Assets'),
        namespaces: createDashboardStat('Namespaces'),
        turn: createDashboardStat('Turn'),
        pressure: createDashboardStat('Pressure')
    };

    let briefOutput = null;

    const refreshDerivedSurfaces = () => {
        const activeActor = getActiveActor(state);
        const pressureClock = getPressureClock(state);

        dashboardValues.scene.textContent = previewText(state.scene);
        dashboardValues.objective.textContent = previewText(state.objective);
        dashboardValues.actors.textContent = state.initiative.length ? String(state.initiative.length) : DASH_VALUE;
        dashboardValues.clocks.textContent = state.clocks.length ? String(state.clocks.length) : DASH_VALUE;
        dashboardValues.assets.textContent = state.assets.length ? String(state.assets.length) : DASH_VALUE;
        dashboardValues.namespaces.textContent = state.assets.length
            ? String(new Set(state.assets.map((asset) => asset.namespace || 'table')).size)
            : DASH_VALUE;
        dashboardValues.turn.textContent = activeActor
            ? previewText(activeActor.name, 'unnamed actor')
            : DASH_VALUE;
        dashboardValues.pressure.textContent = formatClockSummary(pressureClock);

        if (briefOutput) {
            briefOutput.value = buildSessionBrief(state);
        }
    };

    const save = (description = 'saved local gameplay state') => {
        state.updatedAt = new Date().toISOString();
        if (storage.available) storage.write(state);
        syncSavedStatus();
        refreshDerivedSurfaces();
        emitSpwAction('@local_gameplay.save', description);
        notifyRpgStateChange('gameplay-kit');
    };

    const syncTextState = () => {
        state.scene = sceneInput.value;
        state.objective = objectiveInput.value;
        state.party = partyInput.value;
        state.notes = notesInput.value;
        state.characterBeat = characterBeatInput.value;
        state.canonCandidates = canonCandidatesInput.value;
        state.seeds = seedsInput.value;
        state.nameFabric = nameFabricInput.value;
    };

    const appendScratchToLane = (targetInput, label) => {
        const scratch = notesInput.value.trim();
        if (!scratch) {
            setTransientStatus('scratch notes are empty');
            notesInput.focus();
            return;
        }

        targetInput.value = [targetInput.value.trim(), scratch]
            .filter(Boolean)
            .join('\n\n');
        notesInput.value = '';
        syncTextState();
        save(`promoted scratch notes to ${label}`);
        setTransientStatus(`moved scratch notes to ${label}`);
        targetInput.focus();
    };

    const assetAtlas = createAssetAtlasController({
        getState: () => state,
        save
    });

    // One hold per table. !~ releases it, *~ writes it to the existing atlas.
    const table = document.getElementById('material-table');
    if (table) {
        const openLinkedProp = () => {
            const prop = document.getElementById(location.hash.slice(1));
            if (prop?.matches('.rpg-prop') && table.contains(prop)) prop.open = true;
        };
        openLinkedProp();
        window.addEventListener('hashchange', openLinkedProp);
        const actions = table.querySelectorAll('.rpg-prop-actions');
        const status = table.querySelector('output');
        const onProp = (event) => {
            const button = event.target.closest('.rpg-prop-actions button');
            if (!button) return;
            const prop = button.closest('details');
            const title = prop.querySelector('strong').textContent;
            const draft = prop.querySelector('input');
            const answer = draft.value.trim();
            const line = answer && 'Guest · ' + answer;
            if (button.dataset.spwOperator === 'value') {
                const existing = state.assets.find(asset => asset.id === prop.id);
                const now = new Date().toISOString();
                if (existing && (!line || existing.notes.split('\n').includes(line))) {
                    status.textContent = `${title} is already in the atlas.`;
                } else {
                    if (existing) {
                        existing.notes = [existing.notes, line].filter(Boolean).join('\n');
                        existing.updatedAt = now;
                    } else state.assets.push(normalizeAsset({
                        id: prop.id, title, kind: 'scene', namespace: 'starlock', preset: 'wide',
                        imageUrl: prop.querySelector('summary > img').getAttribute('src'),
                        context: 'Fire Utility · table proposal · Midjourney · ' + prop.querySelector('p a').textContent,
                        prompt: prop.querySelector('.rpg-prop-move').textContent,
                        notes: [prop.querySelector('.rpg-prop-question').textContent,
                            prop.querySelector('.rpg-prop-trace').textContent, line].filter(Boolean).join('\n'),
                        collected: true, createdAt: now, updatedAt: now
                    }));
                    save('kept a Starlock scene');
                    void assetAtlas.render();
                    status.textContent = existing ? `Answer added to ${title}.` : `${title} added to the atlas.`;
                }
            } else {
                status.textContent = `${title} released. Atlas unchanged.`;
            }
            draft.value = '';
            prop.open = false;
            prop.querySelector('summary').focus({ preventScroll: true });
        };
        actions.forEach(row => { row.hidden = false; });
        table.addEventListener('click', onProp);
        controllers.push({ destroy() {
            window.removeEventListener('hashchange', openLinkedProp);
            table.removeEventListener('click', onProp);
            actions.forEach(row => { row.hidden = true; });
        } });
    }

    const renderInitiative = () => {
        initiativeList.replaceChildren();

        if (!state.initiative.length) {
            initiativeList.appendChild(createElement('p', {
                className: 'frame-note',
                text: 'No actors yet. Add PCs, NPCs, hazards, or factions as they enter play.'
            }));
            return;
        }

        state.initiative.forEach((actor, index) => {
            const active = actor.id === state.activeInitiativeId;
            const row = createElement('div', {
                className: `rpg-gameplay-row${active ? ' is-active' : ''}`,
                role: 'listitem'
            });
            const position = createElement('button', {
                className: 'syntax-token rpg-gameplay-turn',
                type: 'button',
                text: active ? `@${index + 1}` : `${index + 1}`,
                'aria-label': `Set ${actor.name || 'actor'} active`
            });
            const name = createElement('input', {
                className: 'rpg-gameplay-line-input',
                value: actor.name,
                placeholder: 'Actor',
                'data-rpg-actor-id': actor.id,
                'data-rpg-field': 'actor-name'
            });
            const detail = createElement('input', {
                className: 'rpg-gameplay-line-input',
                value: actor.detail,
                placeholder: 'HP, condition, intent'
            });
            const remove = createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: 'remove'
            });

            position.addEventListener('click', () => {
                state.activeInitiativeId = actor.id;
                save('set active initiative actor');
                renderInitiative();
            });
            name.addEventListener('input', () => {
                actor.name = name.value;
                save('updated initiative actor');
            });
            detail.addEventListener('input', () => {
                actor.detail = detail.value;
                save('updated initiative detail');
            });
            remove.addEventListener('click', () => {
                state.initiative = state.initiative.filter((item) => item.id !== actor.id);
                if (state.activeInitiativeId === actor.id) {
                    state.activeInitiativeId = state.initiative[0]?.id || null;
                }
                save('removed initiative actor');
                renderInitiative();
            });

            row.append(position, name, detail, remove);
            initiativeList.appendChild(row);
        });
    };

    const renderClocks = () => {
        clocksList.replaceChildren();

        if (!state.clocks.length) {
            clocksList.appendChild(createElement('p', {
                className: 'frame-note',
                text: 'No clocks yet. Use clocks for danger, projects, countdowns, or recurring pressure.'
            }));
            return;
        }

        state.clocks.forEach((clock) => {
            const row = createElement('div', {
                className: 'rpg-gameplay-row rpg-gameplay-clock',
                role: 'listitem'
            });
            const name = createElement('input', {
                className: 'rpg-gameplay-line-input',
                value: clock.name,
                placeholder: 'Clock',
                'data-rpg-clock-id': clock.id,
                'data-rpg-field': 'clock-name'
            });
            const segments = createElement('select', {
                className: 'rpg-gameplay-line-input rpg-gameplay-segments',
                title: 'Segments',
                'aria-label': `Segment count for ${clock.name || 'clock'}`
            });

            CLOCK_SEGMENT_OPTIONS.forEach((option) => {
                segments.appendChild(createElement('option', {
                    value: String(option),
                    text: String(option),
                    selected: clock.segments === option
                }));
            });
            if (!CLOCK_SEGMENT_OPTIONS.includes(clock.segments)) {
                segments.appendChild(createElement('option', {
                    value: String(clock.segments),
                    text: String(clock.segments),
                    selected: true
                }));
            }

            const remove = createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: 'remove'
            });
            const gatherClock = createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: '~ gather'
            });
            const face = createClockFace(clock, (next) => {
                clock.progress = Math.max(0, Math.min(clock.segments, next));
                save('filled gameplay clock');
                renderClocks();
            });

            name.addEventListener('input', () => {
                clock.name = name.value;
                save('updated gameplay clock');
            });
            segments.addEventListener('change', () => {
                clock.segments = Number(segments.value);
                clock.progress = Math.min(clock.progress, clock.segments);
                save('updated gameplay clock segments');
                renderClocks();
            });
            gatherClock.addEventListener('click', () => {
                const name = clock.name.trim() || 'clock';
                const expression = gatherTableForce({
                    expression: `clock[table]{${name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'clock'}.${clock.progress}.${clock.segments}}`,
                    label: `${name} ${clock.progress}/${clock.segments}`,
                    kind: 'clock',
                });
                setTransientStatus(`gathered ${expression}`);
            });
            remove.addEventListener('click', () => {
                state.clocks = state.clocks.filter((item) => item.id !== clock.id);
                save('removed gameplay clock');
                renderClocks();
            });

            row.append(name, segments, face, gatherClock, remove);
            clocksList.appendChild(row);
        });
    };

    const addActor = () => {
        const actor = { id: makeId(), name: '', detail: '' };
        state.initiative.push(actor);
        state.activeInitiativeId ||= actor.id;
        save('added initiative actor');
        renderInitiative();
        initiativeList.querySelector(`[data-rpg-actor-id="${actor.id}"][data-rpg-field="actor-name"]`)?.focus();
    };

    const nextTurn = () => {
        if (!state.initiative.length) return;
        const index = Math.max(
            0,
            state.initiative.findIndex((actor) => actor.id === state.activeInitiativeId)
        );
        const next = state.initiative[(index + 1) % state.initiative.length];
        state.activeInitiativeId = next.id;
        save('advanced initiative');
        renderInitiative();
        setTransientStatus(`Turn moved to ${previewText(next.name, 'unnamed actor')}`);
    };

    const addClock = () => {
        const clock = {
            id: makeId(),
            name: '',
            segments: 4,
            progress: 0
        };
        state.clocks.push(clock);
        save('added gameplay clock');
        renderClocks();
        clocksList.querySelector(`[data-rpg-clock-id="${clock.id}"][data-rpg-field="clock-name"]`)?.focus();
    };

    const debouncedTextSave = debounce(() => save('updated local gameplay text'), 400);
    [sceneInput, objectiveInput, partyInput, notesInput, characterBeatInput, canonCandidatesInput, seedsInput, nameFabricInput].forEach((input) => {
        input.addEventListener('input', () => {
            syncTextState();
            debouncedTextSave();
        });
    });

    const addActorButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '@ add actor'
    });
    addActorButton.addEventListener('click', addActor);

    const nextTurnButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '@ next turn'
    });
    nextTurnButton.addEventListener('click', nextTurn);

    const initiativePanel = createElement('div', {
        className: 'spw-panel rpg-gameplay-panel rpg-gameplay-panel--initiative',
        id: 'rpg-kit-initiative',
        'data-spw-feature': 'rpg-kit-initiative'
    }, [
        createElement('h3', { text: 'Initiative' }),
        createElement('div', { className: 'rpg-gameplay-actions' }, [
            addActorButton,
            nextTurnButton
        ]),
        initiativeList
    ]);

    const addClockButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '@ add clock'
    });
    addClockButton.addEventListener('click', addClock);

    const clocksPanel = createElement('div', {
        className: 'spw-panel rpg-gameplay-panel rpg-gameplay-panel--clocks',
        id: 'rpg-kit-clocks',
        'data-spw-feature': 'rpg-kit-clocks'
    }, [
        createElement('h3', { text: 'Clocks' }),
        createElement('div', { className: 'rpg-gameplay-actions' }, [
            addClockButton
        ]),
        clocksList
    ]);

    const scenePanel = createElement('div', {
        className: 'spw-panel rpg-gameplay-panel rpg-gameplay-panel--scene',
        id: 'rpg-kit-scene',
        'data-spw-feature': 'rpg-kit-scene'
    }, [
        createElement('h3', { text: 'Scene Register' }),
        createElement('div', { className: 'rpg-gameplay-stack' }, [
            sceneField,
            objectiveField,
            partyField
        ])
    ]);

    const notesPanel = createElement('div', {
        className: 'spw-panel rpg-gameplay-panel rpg-gameplay-panel--notes',
        id: 'rpg-kit-notes',
        'data-spw-feature': 'rpg-kit-notes'
    }, [
        createElement('h3', { text: 'Notes and handoff' }),
        createElement('p', {
            className: 'frame-note',
            text: 'Scratch notes stay private. Character beats and canon candidates are the lanes most likely to move into cast, world, or session memory.'
        }),
        createElement('div', {
            className: 'rpg-gameplay-actions rpg-gameplay-actions--promote',
            'aria-label': 'Promote scratch notes'
        }, [
            createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: '~ to beat',
                onclick: () => appendScratchToLane(characterBeatInput, 'character beat')
            }),
            createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: '^ to canon',
                onclick: () => appendScratchToLane(canonCandidatesInput, 'canon candidates')
            }),
            createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: '@ to recap',
                onclick: () => appendScratchToLane(seedsInput, 'recap seeds')
            }),
            createElement('button', {
                className: 'spw-chip',
                type: 'button',
                text: '~ to fabric',
                onclick: () => appendScratchToLane(nameFabricInput, 'name fabric')
            })
        ]),
        createElement('div', { className: 'rpg-gameplay-notes-stack' }, [
            notesField,
            characterBeatField,
            canonCandidatesField,
            seedsField,
            nameFabricField
        ])
    ]);

    briefOutput = createElement('textarea', {
        className: 'rpg-gameplay-input rpg-gameplay-brief',
        rows: 9,
        readOnly: true,
        'aria-label': 'Generated RPG Wednesday table brief'
    });

    const copyBriefButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '~ copy brief'
    });
    const copyBrief = async () => {
        syncTextState();
        refreshDerivedSurfaces();
        try {
            await copyText(briefOutput.value);
            setTransientStatus('session brief copied');
            copyBriefButton.textContent = '~ copied';
            window.setTimeout(() => {
                copyBriefButton.textContent = '~ copy brief';
            }, 1800);
            emitSpwAction('~local_gameplay.copy_brief', 'copied generated session brief');
        } catch {
            setTransientStatus('copy failed; select the table brief manually');
        }
    };
    copyBriefButton.addEventListener('click', () => {
        void copyBrief();
    });

    const briefPanel = createElement('div', {
        className: 'spw-panel rpg-gameplay-panel rpg-gameplay-panel--brief',
        id: 'rpg-kit-brief',
        'data-spw-feature': 'rpg-kit-brief'
    }, [
        createElement('h3', { text: 'Table Brief' }),
        createElement('p', {
            className: 'frame-note',
            text: 'A copyable play-state summary for session recaps or player handoffs. Character beats, canon candidates, and name fabric are included; private scratch notes stay out.'
        }),
        briefOutput,
        createElement('div', { className: 'rpg-gameplay-actions' }, [
            copyBriefButton,
            createElement('a', {
                className: 'spw-chip',
                href: '#rpgw-state-curator',
                text: '~ open curator'
            }),
            createElement('a', {
                className: 'spw-chip',
                href: '/play/rpg-wednesday/#rpgw-promotion-ladder',
                text: '? promotion ladder'
            })
        ])
    ]);

    const exportButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '~ export'
    });
    const importInput = createElement('input', {
        type: 'file',
        accept: 'application/json',
        className: 'rpg-gameplay-file',
        id: 'rpg-gameplay-import'
    });
    const importLabel = createElement('label', {
        className: 'spw-chip rpg-gameplay-import-label',
        text: '~ import'
    }, [importInput]);
    const clearButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '! clear local'
    });

    exportButton.addEventListener('click', async () => {
        syncTextState();
        save('exported local gameplay state');
        const exportState = await collectExportState(state);
        downloadText('rpg-wednesday-local-state.json', JSON.stringify(exportState, null, 2));
        setTransientStatus('exported local gameplay state');
    });

    importInput.addEventListener('change', async () => {
        const file = importInput.files?.[0];
        if (!file) return;
        const parsed = safeJsonParse(await file.text());
        if (!parsed || typeof parsed !== 'object') {
            setTransientStatus('import failed: expected a JSON object');
            importInput.value = '';
            return;
        }

        await clearStateAssetImages(state);
        const next = normalizeState(parsed);
        await persistImportedAssetImages(parsed, next);
        state = next;
        sceneInput.value = state.scene;
        objectiveInput.value = state.objective;
        partyInput.value = state.party;
        notesInput.value = state.notes;
        characterBeatInput.value = state.characterBeat;
        canonCandidatesInput.value = state.canonCandidates;
        seedsInput.value = state.seeds;
        nameFabricInput.value = state.nameFabric;
        physicsApi?.setValue(state.script || '');
        save('imported local gameplay state');
        renderInitiative();
        renderClocks();
        assetAtlas.resetComposer();
        await assetAtlas.render();
        importInput.value = '';
        setTransientStatus('imported local gameplay state');
    });

    clearButton.addEventListener('click', async () => {
        const confirmed = window.confirm('Clear RPG Wednesday local gameplay state from this browser? Export first if you want a backup.');
        if (!confirmed) return;

        await clearStateAssetImages(state);
        storage.clear();
        state = cloneDefaultState();
        sceneInput.value = '';
        objectiveInput.value = '';
        partyInput.value = '';
        notesInput.value = '';
        characterBeatInput.value = '';
        canonCandidatesInput.value = '';
        seedsInput.value = '';
        nameFabricInput.value = '';
        physicsApi?.setValue('');
        renderInitiative();
        renderClocks();
        assetAtlas.resetComposer();
        await assetAtlas.render();
        refreshDerivedSurfaces();
        setTransientStatus('local gameplay state cleared');
        emitSpwAction('!local_gameplay.clear', 'cleared local gameplay state');
    });

    physicsApi = mountTablePhysics({
        getScript: () => state.script || '',
        setScript: (value) => {
            state.script = value;
            debouncedTextSave();
        },
        onApplyClock: ({ name, segments, usedFallback }) => {
            const clock = {
                id: makeId(),
                name,
                segments,
                progress: 0,
            };
            state.clocks.push(clock);
            save(usedFallback ? 'clock used the 4-segment fallback' : 'clock took its size from the script');
            renderClocks();
            setTransientStatus(usedFallback
                ? 'No parts in the script, so the clock has 4 segments'
                : `${name} clock has ${segments} segments`);
        },
        onStatus: setTransientStatus,
    });

    const controls = createElement('div', { className: 'rpg-gameplay-actions rpg-gameplay-actions--footer' }, [
        exportButton,
        importLabel,
        clearButton
    ]);

    section.append(
        heading,
        privacy,
        kitLegend,
        jumpbar,
        shortcutGroups,
        dashboard,
        createElement('div', { className: 'rpg-gameplay-grid' }, [
            scenePanel,
            initiativePanel,
            clocksPanel,
            physicsApi.panel,
            assetAtlas.panel,
            notesPanel,
            briefPanel
        ]),
        controls,
        status
    );

    const shortcutManager = createShortcutManager({
        scope: document,
        focusMap: {
            scene: () => sceneInput.focus(),
            initiative: () => {
                const actorInput = initiativeList.querySelector('[data-rpg-field="actor-name"]');
                if (actorInput instanceof HTMLElement) {
                    actorInput.focus();
                    return;
                }
                addActorButton.focus();
            },
            clocks: () => {
                const clockInput = clocksList.querySelector('[data-rpg-field="clock-name"]');
                if (clockInput instanceof HTMLElement) {
                    clockInput.focus();
                    return;
                }
                addClockButton.focus();
            },
            assets: () => assetAtlas.focusComposer(),
            notes: () => notesInput.focus(),
            brief: () => briefOutput.focus()
        },
        actions: {
            addActor,
            addClock,
            nextTurn,
            copyBrief: () => { void copyBrief(); },
            cancelAssetEdit: () => assetAtlas.cancelEdit()
        },
        onStatus: setTransientStatus
    });

    renderInitiative();
    renderClocks();
    void assetAtlas.render();
    refreshDerivedSurfaces();

    controllers.push({
        destroy: () => shortcutManager.destroy()
    });

    return {
        destroy: () => {
            controllers.forEach((controller) => controller.destroy?.());
        }
    };
};
