import { deleteImage, getImageDataUrl, storeImage } from '/public/js/media/image-store.js';
import {
    buildCharacterImageKey,
    consumeLanguageHookFlash,
    createCharacterStorage,
    makeId,
    makeTimestamp,
    normalizeCharacter,
    previewText
} from '/public/js/modules/rpg-wednesday/state.js';
import { RPG_CURATOR_ROUTES, RPG_WORKBENCH_COPY, notifyRpgStateChange, workbenchLegendHtml } from '/public/js/modules/rpg-wednesday/contract.js';
import {
    createElement,
    createField,
    createFrameHeading,
    createLineField,
    createShortcutToken
} from '/public/js/modules/rpg-wednesday/dom.js';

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
    document.execCommand('copy');
    fallback.remove();
};

// Five boonhonk questions from /play/rpg-wednesday/character/#boonhonk-profile-mix,
// offered as one-tap starts so a blank draft has somewhere to begin.
const CHARACTER_SPARKS = [
    { key: 'boon', question: 'What makes the character more generous or possible?' },
    { key: 'bone', question: 'What is the stable skeleton?' },
    { key: 'bane', question: 'What breaks, tempts, or narrows the character?' },
    { key: 'bonk', question: 'What happens when the character experiments badly?' },
    { key: 'honk', question: 'What rewards discovery?' }
];

const TROPE_PARAM_LIMIT = 280;

const readTropeHandoff = () => {
    let params;
    try {
        params = new URLSearchParams(window.location.search);
    } catch {
        return null;
    }
    const trope = (params.get('trope') || '').trim().slice(0, 80);
    const hook = (params.get('hook') || '').trim().slice(0, TROPE_PARAM_LIMIT);
    if (!trope && !hook) return null;

    params.delete('trope');
    params.delete('hook');
    const query = params.toString();
    try {
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    } catch {
        /* history may be unavailable; the handoff still applies once */
    }
    return { trope, hook };
};

const buildCharacterSeed = (character) => {
    const parts = [
        previewText(character.name, 'Unnamed character'),
        character.role ? `role ${character.role}` : '',
        character.vocation ? `development ${character.vocation}` : '',
        character.literacies ? `literacies ${character.literacies}` : '',
        character.lineage ? `lineage ${character.lineage}` : '',
        character.pronouns ? `pronouns ${character.pronouns}` : '',
        character.properties ? `properties ${character.properties}` : '',
        character.hook ? `hook ${character.hook}` : '',
        character.notes ? `notes ${character.notes}` : ''
    ].filter(Boolean);

    return parts.join(' · ');
};

export const initRpgCharacterLab = (section) => {
    if (!(section instanceof HTMLElement) || section.dataset.rpgHydrated === 'true') return null;

    const storage = createCharacterStorage();
    let deck = storage.read();
    let editingId = null;
    let draftUpload = null;
    let density = 'lean';
    let statusTimer = 0;
    let renderToken = 0;

    const { field: nameField, input: nameInput } = createLineField({
        id: 'rpg-character-name',
        label: 'Character name',
        value: '',
        placeholder: 'Aetheris Solune'
    });
    const { field: roleField, input: roleInput } = createLineField({
        id: 'rpg-character-role',
        label: 'Role / calling',
        value: '',
        placeholder: 'Signal cartographer, rockgnome artisan, coral witch'
    });
    const { field: vocationField, input: vocationInput } = createLineField({
        id: 'rpg-character-vocation',
        label: 'Development vector / wonder lane',
        value: '',
        placeholder: 'software, teaching, painting, care work, research, spiritual witness'
    });
    const { field: literaciesField, input: literaciesInput } = createLineField({
        id: 'rpg-character-literacies',
        label: 'Literacies / thinking tools',
        value: '',
        placeholder: 'code, visual, narrative, statistical, social, ritual, nutritional'
    });
    const { field: hookField, input: hookInput } = createField({
        id: 'rpg-character-hook',
        label: 'Current hook',
        value: '',
        rows: 3,
        placeholder: 'What is changing, unresolved, or newly visible about this person?'
    });
    const { field: lineageField, input: lineageInput } = createLineField({
        id: 'rpg-character-lineage',
        label: 'Lineage / tradition',
        value: '',
        placeholder: 'clay golem, river-bred, late quinary witness'
    });
    const { field: pronounsField, input: pronounsInput } = createLineField({
        id: 'rpg-character-pronouns',
        label: 'Pronouns / address',
        value: '',
        placeholder: 'they/them, he/they, use title only'
    });
    const { field: propertiesField, input: propertiesInput } = createField({
        id: 'rpg-character-properties',
        label: 'Properties / traits',
        value: '',
        rows: 4,
        placeholder: 'temperament: patient and strange\nmicrobiome: compost-tender\nvisual anchor: brass moss lantern'
    });
    const { field: imageUrlField, input: imageUrlInput } = createLineField({
        id: 'rpg-character-image-url',
        label: 'Art URL',
        value: '',
        placeholder: 'https://...'
    });
    const uploadInput = createElement('input', {
        id: 'rpg-character-image-upload',
        className: 'rpg-character-upload__input',
        type: 'file',
        accept: 'image/*'
    });
    const uploadLabel = createElement('span', { className: 'rpg-character-upload__label', text: 'Portrait / character art' });
    const uploadHint = createElement('span', {
        className: 'rpg-character-upload__hint',
        text: 'Choose a portrait, sketch, screenshot, or study'
    });
    const uploadState = createElement('span', {
        className: 'rpg-character-upload__state',
        text: 'No portrait held yet'
    });
    const uploadPrompt = createElement('div', { className: 'rpg-character-upload__prompt' }, [
        createElement('strong', { text: 'Drop in a face, sketch, or study' }),
        createElement('span', { text: 'What if we start with the face and let the rest catch up? 4:5 portraits and square studies work well here.' })
    ]);
    const uploadField = createElement('label', { className: 'rpg-gameplay-field rpg-character-upload' }, [
        uploadLabel,
        createElement('span', { className: 'rpg-character-upload__shell' }, [
            createElement('span', { className: 'rpg-character-upload__glyph', text: '+ art' }),
            uploadPrompt,
            uploadState,
            uploadInput
        ]),
        uploadHint
    ]);
    const { field: notesField, input: notesInput } = createField({
        id: 'rpg-character-notes',
        label: 'Development notes',
        value: '',
        rows: 4,
        placeholder: 'Voice, bonds, ritual habits, prompt utility, week-to-week changes'
    });

    [vocationField, literaciesField, lineageField, pronounsField, propertiesField, imageUrlField, notesField].forEach((field) => {
        field.classList.add('rpg-character-lab__advanced');
    });

    const board = createElement('div', {
        className: 'rpg-character-lab__cards',
        role: 'list',
        'aria-label': 'Local character cards'
    });
    const status = createElement('p', {
        className: 'frame-note rpg-character-lab__status',
        role: 'status',
        'aria-live': 'polite',
        text: storage.available
            ? 'Character notes, art, and seeds stay in this browser unless you copy or export them elsewhere.'
            : 'Local storage is unavailable in this browser context. Character drafts will not persist after this page closes.'
    });
    const emptyState = createElement('div', {
        className: 'rpg-character-lab__empty'
    }, [
        createElement('p', {
            text: 'Start with one person. A name and one image are enough to give the campaign someone specific to return to. What if that is already enough to make the week feel more real?'
        }),
        createElement('div', {
            className: 'rpg-shortcut-row',
            'aria-label': 'Character entry heuristics'
        }, [
            createShortcutToken({ key: 'name', label: 'identity first' }),
            createShortcutToken({ key: 'art', label: 'face first' }),
            createShortcutToken({ key: 'hook', label: 'current pressure' }),
            createShortcutToken({ key: 'literacies', label: 'thinking lanes' })
        ])
    ]);

    const summaryCharacters = createElement('strong', { text: '0' });
    const summaryPortraits = createElement('strong', { text: '0' });
    const summaryHooks = createElement('strong', { text: '0' });
    const summaryProperties = createElement('strong', { text: '0' });

    const summary = createElement('div', { className: 'rpg-character-lab__summary' }, [
        createElement('div', { className: 'rpg-character-lab__summary-item' }, [
            createElement('span', { text: 'characters' }),
            summaryCharacters
        ]),
        createElement('div', { className: 'rpg-character-lab__summary-item' }, [
            createElement('span', { text: 'faces' }),
            summaryPortraits
        ]),
        createElement('div', { className: 'rpg-character-lab__summary-item' }, [
            createElement('span', { text: 'hooks' }),
            summaryHooks
        ]),
        createElement('div', { className: 'rpg-character-lab__summary-item' }, [
            createElement('span', { text: 'properties' }),
            summaryProperties
        ])
    ]);

    const saveButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '@ save character'
    });
    const resetButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '! clear draft'
    });
    const densityButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        text: '~ full fields'
    });
    const starter = createElement('p', {
        className: 'frame-note rpg-character-lab__starter',
        text: 'Table narrator: what if the first pass stays narrow? Add the properties someone just gave you, then let name, face, role, and pressure catch up.'
    });
    const sparkRow = createElement('div', {
        className: 'frame-operators rpg-character-lab__sparks',
        role: 'group',
        'aria-label': 'Start from a boonhonk question'
    }, CHARACTER_SPARKS.map((spark) => {
        const button = createElement('button', {
            className: 'spw-chip',
            type: 'button',
            title: spark.question,
            'data-spw-operator': 'probe',
            text: `? ${spark.key}`
        });
        button.addEventListener('click', () => addSpark(spark));
        return button;
    }).concat(createElement('a', {
        className: 'spw-chip',
        href: RPG_CURATOR_ROUTES.tropes,
        'data-spw-operator': 'ref',
        text: '~ start from a trope'
    })));
    const composer = createElement('div', {
        className: 'rpg-character-lab__composer'
    }, [
        createElement('div', {
            className: 'rpg-character-lab__section-heading'
        }, [
            createElement('h3', { text: 'Draft Character' }),
            createElement('div', {
                className: 'rpg-character-lab__heading-tools'
            }, [densityButton])
        ]),
        starter,
        sparkRow,
        summary,
        createElement('div', { className: 'rpg-character-lab__field-grid' }, [
            nameField,
            roleField,
            vocationField,
            uploadField,
            propertiesField,
            hookField,
            literaciesField,
            lineageField,
            pronounsField,
            imageUrlField,
            notesField
        ]),
        createElement('div', { className: 'rpg-gameplay-actions' }, [
            saveButton,
            resetButton
        ])
    ]);

    const boardPanel = createElement('div', {
        className: 'rpg-character-lab__board-panel'
    }, [
        createElement('div', { className: 'rpg-character-lab__section-heading' }, [
            createElement('h3', { text: 'Character Deck' }),
            createElement('p', {
                    className: 'frame-note',
                    text: 'Each card should stand alone well enough to screenshot, read aloud, or hand off to another model, while still pointing toward a broader life, craft, calling, or spiritual question.'
                })
            ]),
        board
    ]);

    const syncWorkbenchAttributes = () => {
        section.dataset.spwCharacterLabDensity = density;
        section.dataset.spwCharacterDeckCount = String(deck.length);
        document.documentElement.dataset.spwCharacterLabDensity = density;
    };

    const syncDensity = () => {
        composer.dataset.rpgCharacterDensity = density;
        densityButton.textContent = density === 'lean' ? '~ full fields' : '~ lean fields';
        syncWorkbenchAttributes();
    };

    const syncStatus = (message, holdMs = 2200) => {
        clearTimeout(statusTimer);
        status.textContent = message;
        statusTimer = window.setTimeout(() => {
            status.textContent = storage.available
                ? 'Character notes, art, and seeds stay in this browser unless you copy or export them elsewhere.'
                : 'Local storage is unavailable in this browser context. Character drafts will not persist after this page closes.';
        }, holdMs);
    };

    const appendLine = (input, line) => {
        const current = input.value.replace(/\s+$/, '');
        input.value = current ? `${current}\n${line}` : line;
    };

    const addSpark = (spark) => {
        if (density === 'lean') {
            density = 'full';
            syncDensity();
        }
        appendLine(propertiesInput, `${spark.key}: `);
        propertiesInput.focus();
        propertiesInput.setSelectionRange(propertiesInput.value.length, propertiesInput.value.length);
        syncStatus(`${spark.key}: ${spark.question}`, 8000);
    };

    const resetDraft = () => {
        editingId = null;
        draftUpload = null;
        nameInput.value = '';
        roleInput.value = '';
        vocationInput.value = '';
        literaciesInput.value = '';
        lineageInput.value = '';
        pronounsInput.value = '';
        hookInput.value = '';
        imageUrlInput.value = '';
        notesInput.value = '';
        propertiesInput.value = '';
        uploadInput.value = '';
        uploadState.textContent = 'No portrait held yet';
        saveButton.textContent = '@ save character';
        resetButton.textContent = '! clear draft';
    };

    const populateDraft = (character) => {
        editingId = character.id;
        draftUpload = null;
        nameInput.value = character.name || '';
        roleInput.value = character.role || '';
        vocationInput.value = character.vocation || '';
        literaciesInput.value = character.literacies || '';
        lineageInput.value = character.lineage || '';
        pronounsInput.value = character.pronouns || '';
        hookInput.value = character.hook || '';
        imageUrlInput.value = character.imageUrl || '';
        notesInput.value = character.notes || '';
        propertiesInput.value = character.properties || '';
        uploadInput.value = '';
        uploadState.textContent = character.imageKey || character.imageUrl
            ? 'Portrait already attached'
            : 'No portrait held yet';
        saveButton.textContent = '~ update character';
        resetButton.textContent = '! cancel edit';
    };

    const persistDeck = () => {
        if (storage.available) {
            storage.write(deck);
        }
        summaryCharacters.textContent = String(deck.length);
        summaryPortraits.textContent = String(deck.filter((item) => item.imageKey || item.imageUrl).length);
        summaryHooks.textContent = String(deck.filter((item) => item.hook && item.hook.trim()).length);
        summaryProperties.textContent = String(deck.reduce((total, item) => total + parseCharacterProperties(item.properties).length, 0));
        syncWorkbenchAttributes();
        notifyRpgStateChange('character-lab');
    };

    const parseCharacterProperties = (value) => (
        String(value || '')
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 12)
            .map((line) => {
                const [rawLabel, ...rest] = line.split(':');
                const label = rawLabel?.trim();
                const detail = rest.join(':').trim();
                return detail
                    ? { label: previewText(label, 'property', 28), detail: previewText(detail, '', 72) }
                    : { label: 'property', detail: previewText(line, '', 82) };
            })
    );

    const render = async () => {
        const currentToken = ++renderToken;
        board.replaceChildren();

        if (!deck.length) {
            board.appendChild(emptyState);
            persistDeck();
            return;
        }

        const cards = await Promise.all(deck.map(async (character) => {
            const imageDataUrl = character.imageKey ? await getImageDataUrl(character.imageKey).catch(() => null) : null;
            const previewUrl = imageDataUrl || character.imageUrl || '';
            const properties = parseCharacterProperties(character.properties);

            const topMeta = [character.role, character.vocation, character.lineage, character.pronouns]
                .filter(Boolean)
                .join(' · ');

            const card = createElement('article', {
                className: 'rpg-character-card',
                role: 'listitem',
                tabindex: '0'
            }, [
                previewUrl
                    ? createElement('div', { className: 'rpg-character-card__art' }, [
                        createElement('img', {
                            src: previewUrl,
                            alt: `${character.name || 'Character'} portrait`
                        })
                    ])
                    : createElement('div', { className: 'rpg-character-card__placeholder' }, [
                        createElement('strong', { text: previewText(character.name, 'Unnamed') }),
                        createElement('span', { text: 'Add art later or keep this as a text-first individual card.' })
                    ]),
                createElement('div', { className: 'rpg-character-card__body' }, [
                    createElement('div', { className: 'rpg-character-card__heading' }, [
                        createElement('strong', { text: previewText(character.name, 'Unnamed character', 48) }),
                        topMeta ? createElement('span', { text: topMeta }) : ''
                    ]),
                    createElement('p', {
                        className: 'rpg-character-card__hook',
                        text: previewText(character.hook, 'No hook yet. Add one line of pressure, desire, or contradiction.', 160)
                    }),
                    character.literacies
                        ? createElement('p', {
                            className: 'rpg-character-card__literacies',
                            text: previewText(character.literacies, '', 180)
                        })
                        : '',
                    properties.length
                        ? createElement('div', {
                            className: 'rpg-character-card__properties',
                            'aria-label': 'Character properties'
                        }, properties.map((property) => (
                            createElement('span', { className: 'rpg-character-property' }, [
                                createElement('strong', { text: property.label }),
                                createElement('span', { text: property.detail })
                            ])
                        )))
                        : '',
                    character.notes
                        ? createElement('p', {
                            className: 'rpg-character-card__notes',
                            text: previewText(character.notes, '', 180)
                        })
                        : ''
                ]),
                createElement('div', { className: 'rpg-character-card__controls' }, [
                    createElement('button', { className: 'spw-chip', type: 'button', 'data-spw-operator': 'ref', text: '~ edit' }),
                    createElement('button', { className: 'spw-chip', type: 'button', 'data-spw-operator': 'action', text: '! copy seed' }),
                    createElement('button', { className: 'spw-chip', type: 'button', 'data-spw-operator': 'action', text: '! remove' })
                ])
            ]);

            const [editButton, copyButton, removeButton] = card.querySelectorAll('button');
            editButton?.addEventListener('click', () => {
                populateDraft(character);
                nameInput.focus();
                syncStatus(`Editing ${previewText(character.name, 'character')}`);
            });
            copyButton?.addEventListener('click', async () => {
                await copyText(buildCharacterSeed(character));
                syncStatus(`Copied seed for ${previewText(character.name, 'character')}`);
            });
            removeButton?.addEventListener('click', async () => {
                if (!window.confirm(`Remove ${previewText(character.name, 'this character')} from this browser?`)) return;
                deck = deck.filter((item) => item.id !== character.id);
                if (character.imageKey) {
                    await deleteImage(character.imageKey).catch(() => {});
                }
                if (editingId === character.id) resetDraft();
                persistDeck();
                void render();
                syncStatus('Character removed');
            });

            return card;
        }));

        if (currentToken !== renderToken) return;
        board.replaceChildren(...cards);
        persistDeck();
    };

    saveButton.addEventListener('click', async () => {
        const name = nameInput.value.trim();
        if (!name) {
            syncStatus('Name the character first');
            nameInput.focus();
            return;
        }

        const existing = editingId
            ? deck.find((item) => item.id === editingId)
            : null;
        const id = editingId || makeId();
        let imageKey = existing?.imageKey || '';
        let imageUrl = imageUrlInput.value.trim();

        if (draftUpload) {
            const nextKey = buildCharacterImageKey(id);
            await storeImage(nextKey, draftUpload);
            imageKey = nextKey;
            imageUrl = '';
            if (existing?.imageKey && existing.imageKey !== nextKey) {
                await deleteImage(existing.imageKey).catch(() => {});
            }
        }

        const nextCharacter = normalizeCharacter({
            ...existing,
            id,
            name,
            role: roleInput.value.trim(),
            vocation: vocationInput.value.trim(),
            literacies: literaciesInput.value.trim(),
            lineage: lineageInput.value.trim(),
            pronouns: pronounsInput.value.trim(),
            properties: propertiesInput.value.trim(),
            hook: hookInput.value.trim(),
            notes: notesInput.value.trim(),
            imageUrl,
            imageKey,
            updatedAt: makeTimestamp()
        });

        if (existing) {
            deck = deck.map((item) => (item.id === existing.id ? nextCharacter : item));
        } else {
            deck = [nextCharacter, ...deck];
        }

        persistDeck();
        resetDraft();
        void render();
        syncStatus(existing ? 'Character updated' : 'Character saved');
    });

    resetButton.addEventListener('click', () => {
        resetDraft();
        syncStatus('Draft cleared');
    });

    densityButton.addEventListener('click', () => {
        density = density === 'lean' ? 'full' : 'lean';
        syncDensity();
    });

    uploadInput.addEventListener('change', () => {
        draftUpload = uploadInput.files?.[0] || null;
        if (draftUpload) {
            uploadState.textContent = draftUpload.name;
            syncStatus(`Loaded portrait: ${draftUpload.name}`);
        }
    });

    section.dataset.rpgHydrated = 'true';
    section.dataset.spwFeature = 'character-lab';
    section.className = 'spw-frame rpg-character-lab rpg-workbench rpg-workbench--character';
    section.replaceChildren(
        createFrameHeading({
            href: '#character-development',
            sigilText: '@character_development',
            title: 'Character Development',
            operator: 'action'
        }),
        createElement('p', {
            className: 'inline-note',
            text: RPG_WORKBENCH_COPY.characterIntro
        }),
        createElement('p', {
            className: 'rpg-workbench__legend',
            html: workbenchLegendHtml('Bench rule', RPG_WORKBENCH_COPY.characterBenchRule),
            trusted: true
        }),
        createElement('div', { className: 'rpg-character-lab__layout' }, [
            composer,
            boardPanel
        ]),
        createElement('nav', {
            className: 'frame-operators rpg-character-lab__routes',
            'aria-label': 'Character development routes'
        }, [
            createElement('a', { className: 'spw-chip', href: RPG_CURATOR_ROUTES.curator, 'data-spw-operator': 'ref', text: '~ state curator' }),
            createElement('a', { className: 'spw-chip', href: RPG_CURATOR_ROUTES.language, 'data-spw-operator': 'ref', text: '~ language evolution' }),
            createElement('a', { className: 'spw-chip', href: RPG_CURATOR_ROUTES.kit, 'data-spw-operator': 'ref', text: '~ local kit' }),
            createElement('a', { className: 'spw-chip', href: RPG_CURATOR_ROUTES.cast, 'data-spw-operator': 'ref', text: '~ cast register' }),
            createElement('a', { className: 'spw-chip', href: RPG_CURATOR_ROUTES.tropes, 'data-spw-operator': 'ref', text: '~ trope deck' }),
            createElement('a', { className: 'spw-chip', href: '/tools/character-sheet/', 'data-spw-operator': 'object', text: '^ translation sheet' })
        ]),
        status
    );

    syncDensity();
    persistDeck();
    void render();

    const pendingHook = consumeLanguageHookFlash();
    if (pendingHook) {
        hookInput.value = [hookInput.value.trim(), pendingHook].filter(Boolean).join('\n\n');
        syncStatus('Language brief routed into hook');
        hookInput.focus();
    }

    const tropeHandoff = readTropeHandoff();
    if (tropeHandoff) {
        if (tropeHandoff.hook) {
            hookInput.value = [hookInput.value.trim(), tropeHandoff.hook].filter(Boolean).join('\n\n');
        }
        if (tropeHandoff.trope) {
            if (density === 'lean') {
                density = 'full';
                syncDensity();
            }
            appendLine(propertiesInput, `trope: ${tropeHandoff.trope}`);
        }
        syncStatus(tropeHandoff.trope
            ? `Started from the trope ${tropeHandoff.trope}. Name the person to keep going.`
            : 'Trope hook routed into the draft. Name the person to keep going.', 8000);
        nameInput.focus();
    }

    return {
        focusComposer: () => nameInput.focus(),
        destroy: () => {
            delete section.dataset.spwCharacterLabDensity;
            delete section.dataset.spwCharacterDeckCount;
            delete document.documentElement.dataset.spwCharacterLabDensity;
        }
    };
};
