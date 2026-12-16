/**
 * modules/rpg-wednesday/trope-deck.js
 * ---------------------------------------------------------------------------
 * Progressive filter for /play/rpg-wednesday/tropes/. The page is a complete
 * static list; this adds kind filters, a text search, and a "draw one" pick.
 * Nothing is stored: the deck is read-only and every card already links to
 * the character lab with its trope prefilled.
 */

import { createElement } from '/public/js/modules/rpg-wednesday/dom.js';

const KIND_LABELS = {
    all: 'all',
    force: 'forces',
    figure: 'figures',
    faction: 'factions',
    pattern: 'patterns'
};

const prefersReducedMotion = () => (
    typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
);

const tropeName = (card) => card.querySelector('h3')?.textContent.trim() || 'a trope';

export const initRpgTropeDeck = (section) => {
    if (!(section instanceof HTMLElement) || section.dataset.rpgHydrated === 'true') return null;

    const cards = [...document.querySelectorAll('[data-rpg-trope]')];
    if (!cards.length) return null;
    const groups = [...document.querySelectorAll('[data-rpg-trope-group]')];

    const kinds = ['all', ...new Set(cards.map((card) => card.dataset.rpgTropeKind).filter(Boolean))];
    let activeKind = 'all';
    let query = '';
    let drawn = null;

    const status = createElement('p', {
        className: 'frame-note',
        role: 'status',
        'aria-live': 'polite',
        text: ''
    });

    const kindButtons = kinds.map((kind) => {
        const button = createElement('button', {
            className: 'spw-chip',
            type: 'button',
            'aria-pressed': kind === activeKind ? 'true' : 'false',
            'data-spw-operator': kind === 'all' ? 'frame' : 'probe',
            text: KIND_LABELS[kind] || kind
        });
        button.addEventListener('click', () => {
            activeKind = kind;
            kindButtons.forEach((other, index) => {
                other.setAttribute('aria-pressed', kinds[index] === activeKind ? 'true' : 'false');
            });
            apply();
        });
        return button;
    });

    const searchInput = createElement('input', {
        id: 'rpg-trope-search',
        type: 'search',
        className: 'rpg-gameplay-line-input',
        placeholder: 'pie, clown, silence, cost…',
        autocomplete: 'off'
    });
    searchInput.addEventListener('input', () => {
        query = searchInput.value.trim().toLowerCase();
        apply();
    });

    const drawButton = createElement('button', {
        className: 'spw-chip',
        type: 'button',
        'data-spw-operator': 'action',
        text: '! draw a trope'
    });

    const visibleCards = () => cards.filter((card) => !card.hidden);

    const clearDrawn = () => {
        if (drawn) {
            delete drawn.dataset.spwCardState;
            drawn = null;
        }
    };

    function apply() {
        cards.forEach((card) => {
            const kindMatch = activeKind === 'all' || card.dataset.rpgTropeKind === activeKind;
            const textMatch = !query || card.textContent.toLowerCase().includes(query);
            card.hidden = !(kindMatch && textMatch);
        });
        groups.forEach((group) => {
            group.hidden = !group.querySelector('[data-rpg-trope]:not([hidden])');
        });
        if (drawn?.hidden) clearDrawn();

        const shown = visibleCards().length;
        status.textContent = shown
            ? `Showing ${shown} of ${cards.length} tropes.`
            : 'No tropes match. Try another word or pick “all”.';
    }

    drawButton.addEventListener('click', () => {
        const pool = visibleCards().filter((card) => card !== drawn);
        const candidates = pool.length ? pool : visibleCards();
        if (!candidates.length) {
            status.textContent = 'No tropes to draw from. Clear the search first.';
            return;
        }
        clearDrawn();
        drawn = candidates[Math.floor(Math.random() * candidates.length)];
        drawn.dataset.spwCardState = 'select';
        if (!drawn.hasAttribute('tabindex')) drawn.setAttribute('tabindex', '-1');
        drawn.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        drawn.focus({ preventScroll: true });
        status.textContent = `Drew ${tropeName(drawn)}. Its make-a-character link starts a draft from it.`;
    });

    const controls = createElement('div', { className: 'rpg-trope-deck__controls' }, [
        createElement('label', { className: 'rpg-gameplay-field' }, [
            createElement('span', { text: 'Search tropes' }),
            searchInput
        ]),
        createElement('div', {
            className: 'frame-operators',
            role: 'group',
            'aria-label': 'Show tropes by kind'
        }, kindButtons),
        createElement('div', { className: 'frame-operators' }, [drawButton]),
        status
    ]);

    const fallback = section.querySelector('[data-rpg-trope-deck-fallback]');
    if (fallback) fallback.hidden = true;
    section.append(controls);
    section.dataset.rpgHydrated = 'true';
    apply();

    return {
        destroy: () => {
            controls.remove();
            if (fallback) fallback.hidden = false;
            cards.forEach((card) => {
                card.hidden = false;
                delete card.dataset.spwCardState;
            });
            groups.forEach((group) => {
                group.hidden = false;
            });
            delete section.dataset.rpgHydrated;
        }
    };
};
