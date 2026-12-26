/**
 * modules/rpg-wednesday/trope-deck.js
 * ---------------------------------------------------------------------------
 * Progressive filter for /play/rpg-wednesday/tropes/. The page is a complete
 * static list; this answers its kind filters, its text search, and its "draw
 * one" pick. The page writes the controls and holds their room (see
 * routes/region-library.css); nothing is added here, so nothing moves.
 * Nothing is stored: the deck is read-only and every card already links to
 * the character lab with its trope prefilled.
 */

import { prefersReducedMotion } from '/public/js/kernel/dom-contracts.js';

const tropeName = (card) => card.querySelector('h3')?.textContent.trim() || 'a trope';

export const initRpgTropeDeck = (section) => {
    if (!(section instanceof HTMLElement) || section.dataset.rpgHydrated === 'true') return null;

    const cards = [...document.querySelectorAll('[data-rpg-trope]')];
    const searchInput = section.querySelector('#rpg-trope-search');
    const kindButtons = [...section.querySelectorAll('[data-rpg-trope-pick]')];
    const drawButton = section.querySelector('[data-rpg-trope-draw]');
    const status = section.querySelector('[data-rpg-trope-status]');
    if (!cards.length || !searchInput || !drawButton || !status) return null;

    const groups = [...document.querySelectorAll('[data-rpg-trope-group]')];
    const wholeDeck = status.textContent;
    const listening = new AbortController();
    const { signal } = listening;

    let activeKind = 'all';
    let query = '';
    let drawn = null;

    const visibleCards = () => cards.filter((card) => !card.hidden);

    const clearDrawn = () => {
        if (drawn) {
            delete drawn.dataset.spwCardState;
            drawn = null;
        }
    };

    const pickKind = (kind) => {
        activeKind = kind;
        kindButtons.forEach((button) => {
            button.setAttribute('aria-pressed', button.dataset.rpgTropePick === kind ? 'true' : 'false');
        });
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
        if (shown === cards.length) status.textContent = wholeDeck;
        else if (shown) status.textContent = `Showing ${shown} of ${cards.length} tropes.`;
        else status.textContent = 'No tropes match. Try another word or pick “all”.';
    }

    kindButtons.forEach((button) => {
        button.addEventListener('click', () => {
            pickKind(button.dataset.rpgTropePick);
            apply();
        }, { signal });
    });

    searchInput.addEventListener('input', () => {
        query = searchInput.value.trim().toLowerCase();
        apply();
    }, { signal });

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
    }, { signal });

    section.dataset.rpgHydrated = 'true';

    return {
        destroy: () => {
            listening.abort();
            clearDrawn();
            query = '';
            searchInput.value = '';
            pickKind('all');
            apply();
            delete section.dataset.rpgHydrated;
        }
    };
};
