import "../../js/konva.min.js";
import { playCardBack } from "../CardBacks/CardBackCanvas.razor.js";

import { showMenu, hideMenu } from "../../js/contextMenu.js";
import { chooseLibraryNumber, chooseLibraryPosition } from "../../js/libraryPosition.js";
import { createBattlefieldSelection } from "../../js/battlefieldSelection.js";
import { createCardDragMotion } from "../../js/cardDragMotion.js";
import { createLibraryDrawMotion } from "../../js/libraryDrawMotion.js";
import { registerTargetField } from "./GameTable.razor.js";

const libraryPlacements = [
    ["On Top of Library", "library", false, "T"],
    ["In Library X From the Top", "libraryPosition"],
    ["On Bottom of Library", "library", true, "B"],
    ["In Library X From the Bottom", "libraryPosition", true]
];

const libraryViewActions = [
    ["View Top of Library", "viewLibrary", false, "V"],
    ["View Top X of Library", "viewTopCount"],
    ["View All", "viewAll"]
];

const spotlightAction = ["Spotlight", "spotlight", false, "S"];

const zoneMenus = {
    battlefield: [
        "Permanent",
        ["Destroy", "graveyard"],
        ["Exile", "exile"],
        ["Put", "choosePlacement"]
    ],
    hand: [
        "Hand",
        ["Play", "battlefield", false, "P"],
        ["Play face down", "playFaceDown", false, "F"],
        null,
        ["Discard", "graveyard", false, "D"],
        ["Exile", "exile", false, "E"],
        ["Put", "choosePlacement"],
        null,
        ["Reveal", "setHandRevealed", false, "R"]
    ],
    library: [
        "Library",
        ["Draw", "hand", false, "D"],
        ["Mill", "graveyard", false, "M"],
        ["Exile Top", "exile", false, "E"],
        null,
        ["View", "chooseView"],
        ["Reveal Top", "revealTop"],
        null,
        ["Shuffle", "shuffle", false, "S"]
    ],
    graveyard: ["Graveyard", ["Return to hand", "hand"], ["Return to battlefield", "battlefield"], ["Exile", "exile"], ["Put on top of library", "library"]],
    exile: ["Exile", ["Play from exile", "battlefield"], ["Return to hand", "hand"], ["Put into graveyard", "graveyard"]],
    "command zone": ["Commander", ["Play commander", "battlefield"], ["Move to hand", "hand"]]
};

function isPublicPile(zone) {
    return zone === "graveyard" || zone === "exile";
}

function showsTopCardOnly(zone) {
    return zone === "library" || isPublicPile(zone);
}

function hiddenHandSlots(count, visible) {
    return Math.max(0, Math.min(count, 40) - visible);
}

function onAdjust(node, adjust) {
    node.addName("adjust-control");
    node.on("mousedown touchstart pointerdown", event => { event.cancelBubble = true; });
    node.on("click tap contextmenu", event => {
        event.cancelBubble = true;
        if (event.type === "contextmenu") {
            event.evt.preventDefault();
            event.evt.stopPropagation();
            return adjust(-1);
        }
        if (event.evt.button == null || event.evt.button === 0) { return adjust(1); }
    });
}

function counterIcons(K, entries, cardWidth, maxHeight, iconUrls, image, changeCounter) {
    if (!entries.length) { return null; }
    const group = new K.Group();
    const size = Math.max(15, cardWidth * .23);
    const labels = entries.map(([, count]) => new K.Text({ text: String(count), fontSize: size * .7,
        fontStyle: "bold", fill: "#fff", align: "center", verticalAlign: "middle", listening: false }));
    const countWidth = Math.max(size * .8, ...labels.map(label => label.width() + 4));
    const cellWidth = size + countWidth;
    const gap = 2;
    // Pack short rows across the card before shrinking a crowded group of counters.
    const columns = Math.min(entries.length, Math.max(1, Math.floor((cardWidth - 4 + gap) / (cellWidth + gap))));
    const width = columns * (cellWidth + gap) - gap;
    const height = Math.ceil(entries.length / columns) * (size + gap) - gap;
    entries.forEach(([kind], index) => {
        const x = (index % columns) * (cellWidth + gap);
        const y = Math.floor(index / columns) * (size + gap);
        const badge = new K.Rect({ x, y, width: cellWidth, height: size, cornerRadius: 3, fill: "#292134", stroke: "#ddcef0", strokeWidth: 1,
            counterTitle: kind + " counter" });
        group.add(badge);
        if (changeCounter) {
            onAdjust(badge, change => changeCounter(kind, change < 0));
        }
        group.add(new K.Rect({ x, y, width: size, height: size, cornerRadius: [3, 0, 0, 3], fill: "#f3edf9", listening: false }));
        const url = iconUrls.get(kind);
        const art = url && image(url);
        if (art) {
            group.add(new K.Image({ x: x + 1, y: y + 1, width: size - 2, height: size - 2, image: art, listening: false }));
        } else {
            group.add(new K.Text({ x, y, width: size, height: size, text: kind.slice(0, 2), fontSize: size * .6,
                align: "center", verticalAlign: "middle", fill: "#211a2c", listening: false }));
        }
        labels[index].setAttrs({ x: x + size, y, width: countWidth, height: size });
        group.add(labels[index]);
    });
    const scale = Math.min(1, (cardWidth - 4) / width, maxHeight / height);
    group.scale({ x: scale, y: scale });
    return group;
}

function isIconCounter(kind) {
    return kind !== "Count" && kind !== "+1/+1" && kind !== "-1/-1";
}

function counterBadges(K, entries, cardWidth, maxHeight, changeCounter) {
    if (!entries.length) { return null; }
    const stack = new K.Group({ listening: !!changeCounter });
    const fontSize = Math.max(10, cardWidth * .16);
    const rows = entries.map(([kind, count]) => ({
        type: new K.Text({ text: kind, fontSize, padding: 3, fill: "#fff", listening: false }),
        count: new K.Text({ text: String(count), fontSize, padding: 3, fontStyle: "bold", align: "center", fill: "#241a30", listening: false })
    }));
    const typeWidth = Math.max(...rows.map(row => row.type.width()));
    const countWidth = Math.max(fontSize * 1.5, ...rows.map(row => row.count.width()));
    const width = typeWidth + countWidth;
    const rowHeight = rows[0].type.height();
    const height = rows.length * (rowHeight + 2) - 2;
    for (const [index, row] of rows.entries()) {
        const y = index * (rowHeight + 2);
        const badge = new K.Rect({ y, width, height: rowHeight, fill: "#211a2c", stroke: "#c7b0e7", strokeWidth: 1, cornerRadius: 3 });
        stack.add(badge);
        stack.add(new K.Rect({ x: typeWidth, y, width: countWidth, height: rowHeight, fill: "#ddcef0", cornerRadius: [0, 3, 3, 0], listening: false }));
        if (changeCounter) {
            onAdjust(badge, change => changeCounter(entries[index][0], change < 0));
        }
        row.type.y(y);
        row.count.setAttrs({ x: typeWidth, y, width: countWidth });
        stack.add(row.type, row.count);
    }
    const scale = Math.min(1, (cardWidth - 4) / width, maxHeight / height);
    stack.setAttrs({ width, height, scaleX: scale, scaleY: scale });
    return stack;
}

// Each Konva stage owns its own coordinate system. Register its battlefield hit test for cross-stage drops.
const battlefieldTargets = new WeakMap();
// Keep the local player's ordering when Focused View unmounts their field.
const handOrders = new WeakMap();

export function create(host, receiver, cardMenu, cardPreview, counterTypes) {
    const K = globalThis.Konva;
    const stage = new K.Stage({ container: host, width: 1, height: 1 });
    const layer = new K.Layer();
    stage.add(layer);
    const seat = host.closest(".zone");
    const table = seat.closest(".game-table");
    const handStorageKey = table.dataset.matchKey && `SageStack.HandOrder/${table.dataset.matchKey}/${host.dataset.playerId}`;

    function saveHandOrder(ids) {
        handOrders.set(table, ids);
        if (!handStorageKey) { return; }
        try {
            if (ids.length) { sessionStorage.setItem(handStorageKey, JSON.stringify(ids)); }
            else { sessionStorage.removeItem(handStorageKey); }
        } catch { /* The table still remembers the order when storage is unavailable. */ }
    }

    function orderedHand(cards) {
        if (!handOrders.has(table)) {
            let saved;
            try { saved = handStorageKey && JSON.parse(sessionStorage.getItem(handStorageKey)); }
            catch { /* Start with the dealt hand. */ }
            handOrders.set(table, Array.isArray(saved) ? saved : []);
        }
        const ids = handOrders.get(table);
        if (!ids.length) { return cards; }
        const remaining = new Map(cards.map(card => [card.id, card]));
        const sorted = [];
        for (const id of ids) {
            const card = remaining.get(id);
            if (card) { sorted.push(card); remaining.delete(id); }
        }
        sorted.push(...remaining.values());
        if (sorted.length !== ids.length || sorted.some((c, i) => c.id !== ids[i])) {
            saveHandOrder(sorted.map(c => c.id));
        }
        return sorted;
    }
    const permanents = new Map();
    const spotlights = new Map();
    function clearSpotlight(id) {
        const spot = spotlights.get(id);
        if (!spot) { return; }
        clearTimeout(spot.timer);
        spot.element.remove();
        spotlights.delete(id);
        if (!spotlights.size) { layer.off("draw.spotlights"); }
    }
    function alignSpotlights() {
        for (const [id, { element }] of spotlights) {
            const group = permanents.get(id);
            if (!group) { clearSpotlight(id); continue; }
            const face = group.getChildren()[0];
            element.style.width = face.width() + "px";
            element.style.height = face.height() + "px";
            element.style.transform = "matrix(" + group.getAbsoluteTransform().getMatrix().join(",") + ")";
        }
    }
    function playSpotlight(id, color) {
        if (!permanents.has(id) || disposed) { return; }
        clearSpotlight(id);
        const element = document.createElement("div");
        element.className = "card-spotlight";
        element.style.color = color;
        element.dataset.cardId = id;
        element.setAttribute("aria-hidden", "true");
        if (!spotlights.size) { layer.on("draw.spotlights", alignSpotlights); }
        spotlights.set(id, { element, timer: setTimeout(() => clearSpotlight(id), 1450) });
        alignSpotlights();
        host.append(element);
    }
    let entranceBoard;
    function entranceTransform({ cardId, x, y }) {
        const group = permanents.get(cardId);
        if (group) {
            const face = group.getChildren()[0];
            return group.getAbsoluteTransform().copy().translate(face.width() / 2, face.height() / 2)
                .scale(face.width() / 150, face.height() / 210).getMatrix();
        }
        // Two moves can arrive in one room refresh, after the permanent has already left.
        if (!entranceBoard) return null;
        const { board, w, h } = entranceBoard;
        return [w / 150, 0, 0, h / 210, board.x + w / 2 + x * Math.max(0, board.width - w),
            board.y + h / 2 + y * Math.max(0, board.height - h)];
    }
    const images = new Map();
    const targeting = registerTargetField(seat, stage, layer, permanents, playSpotlight, entranceTransform, images);
    let highlightedSeat;
    function clearTransferPreview() {
        highlightedSeat?.classList.remove("control-drop-target");
        highlightedSeat = null;
    }
    function opponentDrop(event) {
        const point = event?.changedTouches?.[0] ?? event;
        if (!Number.isFinite(point?.clientX) || !Number.isFinite(point?.clientY)) { return null; }
        const hit = document.elementFromPoint(point.clientX, point.clientY);
        const target = hit?.closest(".zone");
        if (!target || target === seat || target.closest(".game-table") !== seat.closest(".game-table") ||
            hit.closest("button, .life-tracker, .table-context-menu")) { return null; }
        return battlefieldTargets.get(target)?.(point.clientX, point.clientY);
    }
    const cardThumbnails = new WeakMap();
    let imageRenderFrame = null;
    const iconUrls = new Map(counterTypes.filter(isIconCounter)
        .map(kind => [kind, "images/counters/count-" + kind.toLowerCase().replaceAll(" ", "-") + ".svg"]));
    let state, signature, dragging = false, disposed = false;
    const pending = new Set();
    const pendingTaps = new Map();
    let renderedStructure, patchBattlefield, refreshFieldHover;

    let hoverCard, hoverOverlay, cancelBackAnimation;
    function clearBackHover() {
        cancelBackAnimation?.();
        cancelBackAnimation = null;
        hoverOverlay?.destroy();
        hoverCard = hoverOverlay = null;
    }

    function showBackHover(group) {
        if (hoverCard === group) { return; }
        clearBackHover();
        const design = group?.getAttr("backEffect");
        if (!design || reducedMotion.matches) { return; }
        hoverCard = group;
        const { width, height } = group.getChildren()[0].size();
        const canvas = document.createElement("canvas");
        hoverOverlay = new K.Image({ image: canvas, width, height, listening: false });
        group.add(hoverOverlay);
        cancelBackAnimation = playCardBack(canvas, design, width, height, () => layer.batchDraw(), () => {
            hoverOverlay.destroy();
            hoverOverlay = cancelBackAnimation = null;
        });
    }

    function isPending(id, zone) {
        return pending.has(id) || (zone === "library" && pending.has("library"));
    }

    function updateCursor(target) {
        if (dragging) { return; }
        const title = target?.getAttr("counterTitle") ?? "";
        if (stage.content.title !== title) { stage.content.title = title; }
        const card = target?.findAncestor(".field-card");
        if (!card?.draggable() || state?.busy) {
            host.style.cursor = "";
        } else {
            host.style.cursor = target.hasName("adjust-control") ? "pointer" : "grab";
        }
    }
    stage.on("mouseover mousemove", event => updateCursor(event.target));
    stage.on("mouseleave", () => updateCursor(null));

    // Opening hands and game transitions still restrict field actions.
    const pressEvents = ["pointerdown", "mousedown", "touchstart"];
    function guardPress(event) {
        if (state?.busy) { event.stopPropagation(); }
    }
    for (const type of pressEvents) { host.addEventListener(type, guardPress, true); }

    let selection;
    let touchHold;
    const heldReleases = new WeakSet();
    const multiSelect = createBattlefieldSelection(host, stage, layer, permanents,
        () => state?.own && !state.busy && !dragging,
        (x, y) => battlefieldTargets.get(seat)?.(x, y));
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const overlay = seat.querySelector(".drag-preview");
    function onLanded() {
        if (!disposed && !dragging) { refreshFieldHover?.(); }
    }
    const dragMotion = createCardDragMotion(stage, overlay, reducedMotion, isPending, onLanded);
    const drawMotion = createLibraryDrawMotion(stage, overlay, reducedMotion, isPending, onLanded);
    function onMotionPreferenceChanged() {
        drawMotion.clear();
        render();
    }
    reducedMotion.addEventListener("change", onMotionPreferenceChanged);
    stage.on("click tap", ({ target, evt }) => {
        if (!state || state.busy || multiSelect.boxed || heldReleases.has(evt) || target !== stage ||
            (evt.button != null && evt.button !== 0)) { return; }
        const surface = state.own && seat.querySelector("[data-playmat-interactive]");
        const pet = seat.querySelector(".turn-pet pet-atlas-greeting");
        if (!surface && !pet) { return; }
        const { clientX, clientY } = evt.changedTouches?.[0] ?? evt;
        if (!battlefieldTargets.get(seat)?.(clientX, clientY)) { return; }
        const badge = seat.querySelector(".player-badge").getBoundingClientRect();
        if (clientX >= badge.left && clientX < badge.right && clientY >= badge.top && clientY < badge.bottom) { return; }
        const detail = { clientX, clientY, touch: !!evt.changedTouches || evt.pointerType === "touch" };
        pet?.dispatchEvent(new CustomEvent("pet-field-click", { detail }));
        if (surface) { surface.dispatchEvent(new CustomEvent("playmat-click", { detail })); }
    });
    const rotations = new Map();
    let handEntries = [];
    const slides = new Map();
    let frame = 0;

    const previewArt = cardPreview.querySelector("img");
    const relatedPreview = seat.closest(".game-table").querySelector(".related-token-preview");
    const tokenImages = new Map();
    let previewButton;

    function clearTokenPreview(button = previewButton) {
        if (!previewButton || button !== previewButton) { return; }
        previewButton = null;
        relatedPreview.hidden = true;
    }

    async function loadTokenImage(id) {
        const url = await receiver.invokeMethodAsync("GetTokenPreviewImage", id);
        if (!url) { return null; }
        const art = new Image();
        art.alt = "";
        art.src = url;
        await art.decode();
        return art;
    }

    async function previewToken(button, id) {
        if (button === previewButton) { return; }
        clearTokenPreview();
        previewButton = button;
        if (!tokenImages.has(id)) {
            const request = loadTokenImage(id).catch(() => null).then(art => {
                if (!art) { tokenImages.delete(id); }
                return art;
            });
            tokenImages.set(id, request);
        }
        const art = await tokenImages.get(id);
        if (art && previewButton === button && cardMenu.matches(":popover-open")) {
            relatedPreview.replaceChildren(art);
            relatedPreview.hidden = false;
        }
    }

    function menuToggling(event) {
        if (event.newState === "closed") { clearTokenPreview(); }
    }
    cardMenu.addEventListener("beforetoggle", menuToggling);

    function updatePreview(url, isToken = false) {
        if (!url || dragging || cardMenu.matches(":popover-open")) {
            if (cardPreview.matches(":popover-open")) { cardPreview.hidePopover(); }
            return;
        }
        if (previewArt.getAttribute("src") !== url) { previewArt.src = url; }
        cardPreview.classList.toggle("token-preview", !!isToken);
        if (!cardPreview.matches(":popover-open")) { cardPreview.showPopover(); }
    }

    function easedValue(turn, now) {
        const remaining = 1 - Math.min(1, Math.max(0, (now - turn.start) / 180));
        return turn.to + (turn.from - turn.to) * remaining ** 3;
    }

    function rotate(turn, tapped, now) {
        const target = tapped ? 90 : 0;
        if (turn.to !== target) {
            turn.from = easedValue(turn, now);
            turn.start = now;
            turn.to = target;
        }
        if (reducedMotion.matches) { turn.from = target; }
        turn.group.rotation(easedValue(turn, now));
        if (turn.from !== target && !frame) { frame = requestAnimationFrame(animateCards); }
    }

    function animateCards(now) {
        frame = 0;
        for (const turn of rotations.values()) {
            if (turn.from === turn.to) { continue; }
            const angle = reducedMotion.matches ? turn.to : easedValue(turn, now);
            turn.group.rotation(angle);
            if (angle === turn.to) {
                turn.from = turn.to;
            } else if (!frame) {
                frame = requestAnimationFrame(animateCards);
            }
        }
        for (const [group, slide] of slides) {
            const x = reducedMotion.matches ? slide.to : easedValue(slide, now);
            group.x(x);
            if (x === slide.to) { slides.delete(group); }
        }
        if (slides.size && !frame) { frame = requestAnimationFrame(animateCards); }
    }

    function available(card, zone) {
        return state.own && cardAvailable(card, zone);
    }

    function cardAvailable(card, zone) {
        return !state.busy && !isPending(card.id, zone) && !dragging &&
            state.cards.some(c => c.id === card.id && c.zone === zone &&
                (zone !== "battlefield" || c.tapped === card.tapped) && (zone !== "hand" || c.handRevealed === card.handRevealed)) &&
            (!showsTopCardOnly(zone) || state.cards.filter(c => c.zone === zone).at(-1)?.id === card.id);
    }

    function selectedIdsForTap(card) {
        return multiSelect.ids.size > 1 && multiSelect.ids.has(card.id) ? [...multiSelect.ids] : null;
    }

    function toggleTap(card) {
        if (available(card, "battlefield")) {
            return submit("SetTapped", card.id, !card.tapped, selectedIdsForTap(card));
        }
    }

    function spotlightCard(card) {
        if (!seat.closest("[data-targeting]") && cardAvailable(card, "battlefield")) {
            return receiver.invokeMethodAsync("SpotlightCard", card.id);
        }
    }

    function hoveringLibrary(pile, pointer) {
        if (pile.matches(":hover")) { return true; }
        if (!pointer || !stage.content.matches(":hover")) { return false; }
        const canvas = stage.content.getBoundingClientRect();
        const x = canvas.left + pointer.x * canvas.width / stage.width();
        const y = canvas.top + pointer.y * canvas.height / stage.height();
        const bounds = pile.getBoundingClientRect();
        return x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
    }

    function onCardShortcut(event) {
        const key = event.key.toUpperCase();
        const matchesKey = action => Array.isArray(action) && action[3] === key;
        const isSpotlight = matchesKey(spotlightAction);
        const libraryAction = zoneMenus.library.find(matchesKey) ?? libraryViewActions.find(matchesKey);
        const handAction = zoneMenus.hand.find(matchesKey) ?? libraryPlacements.find(matchesKey);
        if ((!libraryAction && !handAction && !isSpotlight) || event.repeat || event.isComposing || event.defaultPrevented ||
            event.ctrlKey || event.altKey || event.metaKey || !state || state.busy || dragging ||
            multiSelect.drawing || event.target.isContentEditable ||
            event.target.closest?.("input, textarea, select") || seat.closest("[data-targeting]") ||
            document.querySelector("dialog[open], .table-context-menu:popover-open")) { return; }

        const pointer = stage.getPointersPositions()[0];
        const group = pointer && stage.content.matches(":hover")
            ? layer.getIntersection(pointer)?.findAncestor(".field-card") : null;
        const permanentId = group?.getAttr("permanentId");
        if (isSpotlight && permanentId) {
            const card = state.cards.find(c => c.id === permanentId);
            if (card) {
                event.preventDefault();
                return spotlightCard(card);
            }
        }
        if (!state.own) { return; }
        const pile = seat.querySelector('[data-zone="library"]');
        if (libraryAction && hoveringLibrary(pile, pointer)) {
            const top = state.cards.findLast(card => card.zone === "library");
            if (top) {
                event.preventDefault();
                if (libraryAction[1] === "viewLibrary") { return receiver.invokeMethodAsync("OpenLibrary", false); }
                if (libraryAction[1] === "shuffle") { return submit("ShuffleLibrary"); }
                if (libraryAction[1] === "hand") { return drawFromLibrary(top); }
                return submit("Drop", top.id, "library", libraryAction[1], 0.5, 0.5, false, false);
            }
            if (key === "D") {
                const draw = pile.querySelector(".draw-empty:enabled");
                if (draw) { event.preventDefault(); draw.click(); }
            }
            return;
        }
        if (!group) { return; }
        const handId = group.getAttr("handCardId");
        if (handId && handAction) {
            const card = state.cards.find(c => c.id === handId);
            if (card && available(card, "hand")) {
                event.preventDefault();
                return moveOrReveal(card, "hand", handAction[1], handAction[2]);
            }
            return;
        }
        if (key !== "T" && key !== "R") { return; }
        if (!permanentId) { return; }
        const card = state.cards.find(c => c.id === permanentId);
        if (!card || !available(card, "battlefield")) { return; }
        event.preventDefault();
        if (key === "R") {
            updatePreview(null);
            targeting.begin(card.id);
        } else {
            toggleTap(card);
        }
    }
    document.addEventListener("keydown", onCardShortcut);

    function moveOrReveal(card, zone, destination, libraryBottom) {
        if (zone === "library" && destination === "hand") { return drawFromLibrary(card); }
        if (destination === "setHandRevealed") { return submit("SetHandRevealed", card.id, !card.handRevealed); }
        const faceDown = destination === "playFaceDown";
        return submit("Drop", card.id, zone, faceDown ? "battlefield" : destination, 0.5, 0.5, libraryBottom, faceDown);
    }

    async function drawFromLibrary(card) {
        if (!available(card, "library") || pending.has("library")) { return; }
        drawMotion.request(card.id);
        try {
            await submit("Drop", card.id, "library", "hand", 0.5, 0.5, false, false);
        } finally {
            drawMotion.endRequest(card.id);
        }
    }

    async function viewTopCount() {
        const dialog = seat.querySelector(".library-count");
        if (!dialog?.isConnected || dialog.open || state.library < 1) { return; }
        const input = dialog.querySelector('input[name="count"]');
        const count = await chooseLibraryNumber(dialog, input, Math.min(3, state.library), "view");
        if (count !== null && !disposed && state.own && !state.busy && count <= state.library) {
            await receiver.invokeMethodAsync("OpenLibraryTop", count);
        }
    }

    async function openLibraryPosition(card, zone, fromBottom) {
        const limit = await receiver.invokeMethodAsync("LibraryPositionLimit", card.id, zone);
        if (disposed || !limit || !available(card, zone)) { return; }
        const position = await chooseLibraryPosition(seat.querySelector(".library-position"), limit, fromBottom);
        if (position !== null && !disposed && available(card, zone)) {
            await submit("PutInLibrary", card.id, zone, position, fromBottom);
        }
    }

    function openCustomCounter(id) {
        const dialog = seat.querySelector(".custom-counter");
        const form = dialog.querySelector("form");
        form.reset();
        form.onsubmit = event => {
            if (event.submitter?.value === "cancel") { return; }
            const card = state.cards.find(c => c.id === id);
            if (!card || !available(card, "battlefield")) { return; }
            const label = form.elements.namedItem("label").value.trim();
            const existing = [...counterTypes, ...Object.keys(card.counters ?? {})]
                .find(kind => kind.toLowerCase() === label.toLowerCase());
            submit("ChangeCardCounter", id, existing ?? label, false);
        };
        dialog.showModal();
    }

    function startCardHold({ evt }, card) {
        if (evt.touches.length !== 1 || !cardAvailable(card, "battlefield") || seat.closest("[data-targeting]")) { return; }
        touchHold?.cancel();
        const { identifier, clientX, clientY } = evt.touches[0];
        const listeners = new AbortController();
        const options = { signal: listeners.signal, capture: true, passive: false };
        let opened = false;
        const timer = setTimeout(() => {
            const current = state.cards.find(c => c.id === card.id && c.zone === "battlefield");
            const group = permanents.get(card.id);
            const bounds = stage.content.getBoundingClientRect();
            const hit = layer.getIntersection({ x: (clientX - bounds.left) * stage.width() / bounds.width,
                y: (clientY - bounds.top) * stage.height() / bounds.height });
            if (!current || !group || hit?.findAncestor(".field-card") !== group || hit.hasName("adjust-control") ||
                !cardAvailable(current, "battlefield") || seat.closest("[data-targeting]")) {
                cancel();
                return;
            }
            opened = true;
            if (group.draggable()) { group.stopDrag(); }
            openCardMenu(clientX, clientY, current, "battlefield");
        }, 500);

        function cancel() {
            clearTimeout(timer);
            listeners.abort();
            touchHold = null;
        }
        function finish(event) {
            if (!Array.from(event.changedTouches).some(t => t.identifier === identifier)) { return; }
            if (opened) {
                // Konva still emits tap on touchend. Also suppress the browser's compatibility click.
                heldReleases.add(event);
                if (event.cancelable) { event.preventDefault(); }
            }
            cancel();
        }
        window.addEventListener("touchmove", event => {
            if (opened) { return; }
            const finger = Array.from(event.touches).find(t => t.identifier === identifier);
            if (!finger || Math.hypot(finger.clientX - clientX, finger.clientY - clientY) > 8) { cancel(); }
        }, options);
        window.addEventListener("touchstart", () => { if (!opened) { cancel(); } }, options);
        window.addEventListener("touchend", finish, options);
        window.addEventListener("touchcancel", finish, options);
        window.addEventListener("blur", cancel, options);
        touchHold = { cancel };
    }

    function onCardContextMenu({ evt }, card, zone) {
        evt.preventDefault();
        evt.stopPropagation();
        // The hold timer owns touch menus even when the browser also emits contextmenu.
        if (zone === "battlefield" && (touchHold || evt.pointerType === "touch" || evt.sourceCapabilities?.firesTouchEvents)) { return; }
        openCardMenu(evt.clientX, evt.clientY, card, zone);
    }

    function openCardMenu(clientX, clientY, card, zone, submenu = null) {
        const canAct = card && available(card, zone);
        const otherPlayerPermanent = !state.own && zone === "battlefield" && cardAvailable(card, zone);
        if (!canAct && !otherPlayerPermanent && !isPublicPile(zone)) { return; }
        clearTokenPreview();
        updatePreview(null);
        const tokens = zone === "battlefield" && !card.faceDown ? card.relatedTokens ?? [] : [];
        const tapIds = zone === "battlefield" ? selectedIdsForTap(card) : null;
        const recipients = Array.from(seat.closest(".game-table").querySelectorAll(".seat-rail [data-transferable]"))
            .filter(entry => entry.dataset.previewSeat !== host.dataset.playerId);
        let [title, ...actions] = zoneMenus[zone];
        if (otherPlayerPermanent) {
            actions = [spotlightAction, ["Create token copy", "createToken"]];
        } else if (submenu === "choosePlacement") {
            title = "Put";
            actions = [["< Back", "back"], ...libraryPlacements];
        } else if (submenu === "chooseView") {
            title = "View";
            actions = [["< Back", "back"], ...libraryViewActions];
        } else if (submenu === "chooseController") {
            title = "Give control to";
            actions = [["< Back", "back"], ...recipients.map(entry => [entry.dataset.playerName, "giveControl", entry.dataset.previewSeat])];
        } else if (submenu === "chooseCounter") {
            title = "Add Counter";
            actions = [["‹ Back", "back"], ["Custom", "customCounter"], ...counterTypes.map(kind => [kind, "counter"])];
        } else if (submenu === "chooseRelated") {
            title = "Create related token";
            actions = [["‹ Back", "back"], ...tokens.map(token => {
                const sameName = tokens.filter(other => other.name === token.name);
                let label = token.name;
                if (sameName.length > 1) {
                    label += " · " + token.type;
                    if (sameName.filter(other => other.type === token.type).length > 1) {
                        label += " · " + token.id.slice(0, 8);
                    }
                }
                return [label, "relatedToken", token.id];
            })];
        } else if (zone === "battlefield") {
            actions.unshift(
                [(card.tapped ? "Untap" : "Tap") + (tapIds ? " selected cards" : ""), "toggleTap", false, "T"],
                spotlightAction,
                ["Target", "target", false, "R"],
                ...(targeting.hasTargets(card.id) ? [["Clear Targets", "clearTargets"]] : []),
                ...(card.faceDown ? [["Turn face up", "turnFaceUp"]] : []),
                null,
                ...(!card.displayPower || !card.displayToughness ? [["Add Power/Toughness", "addStats"]] : []),
                ["Add Counter", "chooseCounter"],
                ...(Object.values(card.counters ?? {}).some(count => count > 0) ? [["Clear all counters", "clearCounters"]] : []),
                null,
                ["Create token copy", "createToken"],
                ...(tokens.length ? [["Create related token", "chooseRelated"]] : [])
            );
            if (!card.faceDown && card.backImage) {
                actions.push(["Flip card", "flipCard"]);
            }
        }
        if (!submenu && canAct && recipients.length) { actions.push(null, ["Give control to", "chooseController"]); }
        if (!submenu && isPublicPile(zone)) {
            const view = ["View face-up cards", "viewPile"];
            actions = canAct ? [view, null, ...actions] : [view];
        }
        selection = canAct || otherPlayerPermanent ? { card, zone } : null;
        cardMenu.setAttribute("aria-label", title + " card actions");
        const heading = document.createElement("strong");
        heading.textContent = title;
        cardMenu.replaceChildren(heading);
        const counterList = submenu === "chooseCounter" ? document.createElement("div") : null;
        for (const action of actions) {
            if (action === null) {
                cardMenu.append(document.createElement("hr"));
                continue;
            }
            const [label, destination, value = false, key] = action;
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = destination === "setHandRevealed" && card.handRevealed ? "Hide" : label;
            if (key && (submenu !== "choosePlacement" || zone === "hand")) {
                button.setAttribute("aria-keyshortcuts", key);
                const shortcut = document.createElement("kbd");
                shortcut.textContent = key;
                shortcut.setAttribute("aria-hidden", "true");
                button.append(shortcut);
            }
            if (destination === "relatedToken") {
                button.onpointerenter = button.onfocus = () => previewToken(button, value);
                button.onpointerleave = button.onblur = () => clearTokenPreview(button);
            }
            if (destination === "counter" && iconUrls.has(label)) {
                const icon = document.createElement("img");
                icon.src = iconUrls.get(label);
                icon.alt = "";
                button.title = label + " counter";
                icon.className = "counter-icon";
                button.prepend(icon);
            }
            if (destination === "choosePlacement" || destination === "chooseView" || destination === "chooseCounter" ||
                destination === "chooseRelated" || destination === "chooseController") {
                button.className = "submenu-trigger";
                button.dataset.submenu = destination;
            }
            button.onclick = () => {
                if (button.dataset.submenu || destination === "back") {
                    openCardMenu(clientX, clientY, card, zone, button.dataset.submenu);
                    if (destination === "back") { cardMenu.querySelector(`[data-submenu="${submenu}"]`)?.focus(); }
                    return;
                }
                hideMenu(cardMenu);
                if (destination === "viewPile") { return receiver.invokeMethodAsync("OpenPublicPile", zone); }
                if (destination === "spotlight") { return spotlightCard(card); }
                if (destination === "createToken" && cardAvailable(card, zone)) { return submit("CreateToken", card.id); }
                if (available(card, zone)) {
                    if (destination === "target") { return targeting.begin(card.id, clientX, clientY); }
                    if (destination === "giveControl") { return submit("GiveControl", card.id, zone, value, .5, .5); }
                    if (destination === "clearTargets") { return submit("ClearTargets", card.id); }
                    if (destination === "turnFaceUp") { return submit("TurnFaceUp", card.id); }
                    if (destination === "addStats") { return submit("AddPowerToughness", card.id); }
                    if (destination === "libraryPosition") { return openLibraryPosition(card, zone, value); }
                    if (destination === "customCounter") { return openCustomCounter(card.id); }
                    if (destination === "counter") { return submit("ChangeCardCounter", card.id, label, false); }
                    if (destination === "clearCounters") { return submit("ClearCardCounters", card.id); }
                    if (destination === "viewTopCount") { return viewTopCount(); }
                    if (destination === "viewLibrary" || destination === "viewAll") {
                        return receiver.invokeMethodAsync("OpenLibrary", destination === "viewAll");
                    }
                    if (destination === "revealTop") { return submit("RevealTop", card.id); }
                    if (destination === "shuffle") { return submit("ShuffleLibrary"); }
                    if (destination === "toggleTap") { return toggleTap(card); }
                    if (destination === "relatedToken") { return submit("CreateRelatedToken", card.id, value); }
                    if (destination === "flipCard") { return submit("FlipCard", card.id, !card.flipped); }
                    return moveOrReveal(card, zone, destination, value);
                }
            };
            (counterList && destination !== "back" ? counterList : cardMenu).append(button);
            if (destination === "chooseRelated" || (canAct && destination === "createToken" && !tokens.length)) {
                cardMenu.append(document.createElement("hr"));
            }
        }
        if (counterList) {
            counterList.className = "counter-list";
            cardMenu.append(counterList);
        }
        showMenu(cardMenu, clientX, clientY);
    }

    function requestImageRender() {
        if (imageRenderFrame !== null || disposed || dragging) { return; }
        imageRenderFrame = requestAnimationFrame(() => {
            imageRenderFrame = null;
            render();
        });
    }

    function cancelImageRender() {
        if (imageRenderFrame !== null) {
            cancelAnimationFrame(imageRenderFrame);
            imageRenderFrame = null;
        }
    }

    // Retry only art needed by the current field when the player reconnects or returns to the tab.
    function retryFailedImages() {
        if (document.hidden || !navigator.onLine) { return; }
        let needsRender = false;
        for (const [url, img] of images) {
            if (img.complete && !img.naturalWidth) {
                images.delete(url);
                needsRender = true;
            }
        }
        if (needsRender) { requestImageRender(); }
    }
    window.addEventListener("online", retryFailedImages);
    document.addEventListener("visibilitychange", retryFailedImages);

    function image(url) {
        if (!images.has(url)) {
            const img = new Image();
            img.onload = requestImageRender;
            img.src = url;
            images.set(url, img);
        }
        const img = images.get(url);
        if (!img.complete || !img.naturalWidth) { return null; }
        img.onload = null;
        return img;
    }

    function tabletopImage(art, width, height) {
        const ratio = layer.getCanvas().getPixelRatio();
        const scale = Math.max(width * ratio / art.naturalWidth, height * ratio / art.naturalHeight);
        if (scale <= 0 || scale > 0.5) { return art; }

        // Halve the image in steps so thin strokes contribute to the thumbnail
        // instead of disappearing between samples in a single large reduction.
        const steps = Math.floor(Math.log2(1 / scale));
        const cached = cardThumbnails.get(art);
        if (cached?.steps === steps) { return cached.image; }

        let source = art;
        for (let step = 1; step <= steps; step++) {
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.ceil(art.naturalWidth / 2 ** step));
            canvas.height = Math.max(1, Math.ceil(art.naturalHeight / 2 ** step));
            const context = canvas.getContext("2d");
            if (!context) { return art; }
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = "high";
            context.drawImage(source, 0, 0, canvas.width, canvas.height);
            source = canvas;
        }
        cardThumbnails.set(art, { steps, image: source });
        return source;
    }

    function affectedCards(method, args) {
        if (method === "MoveGroup") { return Object.keys(args[0]); }
        if (method === "SetTapped" && args[2]?.length) { return args[2]; }
        if (method === "ShuffleLibrary") { return ["library"]; }
        const [id, from, to] = args;
        if (method === "RevealTop" || method === "PutInLibrary" || (method === "Drop" && (from === "library" || to === "library")) ||
            (method === "GiveControl" && from === "library")) { return [id, "library"]; }
        return [id];
    }

    function updatePendingCards(keys) {
        for (const group of layer.find(".field-card")) {
            const { cardId, cardZone } = group.attrs;
            if (!keys.includes(cardId) && !(cardZone === "library" && keys.includes("library"))) { continue; }
            const saving = isPending(cardId, cardZone);
            group.draggable(state.own && !!cardId && !saving);
            if (!dragMotion.has(group) && !drawMotion.has(group)) { group.opacity(saving ? 0.7 : 1); }
        }
    }

    async function submit(method, ...args) {
        const keys = affectedCards(method, args);
        if (disposed || state.busy || keys.some(key => pending.has(key))) { return; }
        for (const key of keys) { pending.add(key); }
        if (method === "SetTapped") {
            for (const id of keys) {
                pendingTaps.set(id, args[1]);
                const turn = rotations.get(id);
                if (turn) { rotate(turn, args[1], performance.now()); }
            }
        }
        updatePendingCards(keys);
        updatePreview(null);
        try {
            await receiver.invokeMethodAsync(method, ...args);
        } finally {
            for (const key of keys) { pending.delete(key); }
            if (method === "SetTapped") {
                for (const id of keys) {
                    pendingTaps.delete(id);
                    const turn = rotations.get(id);
                    const card = state.cards.find(c => c.id === id && c.zone === "battlefield");
                    if (!disposed && turn && card) { rotate(turn, card.tapped, performance.now()); }
                }
            }
            if (!disposed) { updatePendingCards(keys); }
        }
    }

    function render() {
        if (!state || disposed || dragging) { return; }
        // An immediate layout or game-state render also picks up all loaded artwork.
        cancelImageRender();
        const width = host.clientWidth, height = host.clientHeight;
        if (!width || !height) { return; }
        stage.size({ width, height });
        const canvas = stage.content.getBoundingClientRect();
        if (!canvas.width || !canvas.height) { return; }
        function rect(element) {
            const r = element.getBoundingClientRect();
            return { x: (r.left - canvas.left) * width / canvas.width, y: (r.top - canvas.top) * height / canvas.height,
                width: r.width * width / canvas.width, height: r.height * height / canvas.height };
        }
        const zones = new Map(Array.from(seat.querySelectorAll(".card-zone"), el => [el.dataset.zone, rect(el)]));
        const pile = seat.querySelector('[data-zone="library"]');
        if (!pile) { return; }
        const handOffsets = new Map(handEntries.map(entry => [entry.key, entry.group.x() - entry.center]));
        handEntries = [];
        slides.clear();
        clearBackHover();
        layer.destroyChildren();
        permanents.clear();
        // Anchor permanents to the same DOM layout as the piles, including during a canvas resize.
        const tray = seat.querySelector(".card-zones");
        const trayBounds = rect(tray);
        seat.style.setProperty("--card-tray-top", Math.max(1, trayBounds.y) + "px");
        const padding = getComputedStyle(seat);
        const left = trayBounds.x - parseFloat(padding.paddingLeft) + 6;
        const right = trayBounds.x + trayBounds.width + parseFloat(padding.paddingRight) - 6;
        const top = 6;
        const board = { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, zones.get("hand").y - top) };
        zones.set("battlefield", board);
        function dropZone(event) {
            const point = event?.changedTouches?.[0] ?? event;
            if (!Number.isFinite(point?.clientX) || !Number.isFinite(point?.clientY)) { return null; }
            const bounds = stage.content.getBoundingClientRect();
            const x = (point.clientX - bounds.left) * width / bounds.width;
            const y = (point.clientY - bounds.top) * height / bounds.height;
            for (const [zone, r] of zones) {
                if (x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height) { return { zone, x }; }
            }
            return null;
        }
        // The pile's CSS content box is the card slot, inside its dashed border and padding.
        const slot = getComputedStyle(pile);
        const slotWidth = parseFloat(slot.width), slotHeight = parseFloat(slot.height);
        const boardScale = Math.min(state.fieldSize / 100, Math.max(1, Math.min(board.width, board.height) / slotHeight));
        const boardWidth = slotWidth * boardScale, boardHeight = slotHeight * boardScale;
        entranceBoard = { board, w: boardWidth, h: boardHeight };
        const handArea = zones.get("hand");
        const handMinHeight = parseFloat(getComputedStyle(seat.querySelector('[data-zone="hand"]')).minHeight);
        const handScale = state.own || state.teammate ? Math.min((handMinHeight || slotHeight) / slotHeight,
            Math.max(1, handArea.width - 8) / slotWidth) : 1;
        const handWidth = slotWidth * handScale;
        battlefieldTargets.set(seat, (clientX, clientY) => {
            if (host.dataset.conceded === "true") { return null; }
            const bounds = stage.content.getBoundingClientRect();
            if (!bounds.width || !bounds.height) { return null; }
            const x = (clientX - bounds.left) * width / bounds.width - board.x;
            const y = (clientY - bounds.top) * height / bounds.height - board.y;
            if (x < 0 || y < 0 || x >= board.width || y >= board.height) { return null; }
            const fraction = (offset, span) => Math.max(0, Math.min(1, offset / Math.max(1, span)));
            return { seat, id: host.dataset.playerId, clientX, clientY, w: boardWidth * bounds.width / width, h: boardHeight * bounds.height / height,
                x: fraction(x - boardWidth / 2, board.width - boardWidth), y: fraction(y - boardHeight / 2, board.height - boardHeight) };
        });
        const outline = new K.Rect({ cornerRadius: 5, stroke: "#fff", strokeWidth: 3, listening: false, visible: false });
        layer.add(outline);
        let highlighted;
        function highlight(group) {
            if (dragMotion.has(group) || drawMotion.has(group)) { return; }
            updatePreview(group.getAttr("previewUrl"), group.getAttr("isToken"));
            showBackHover(group);
            highlighted = group;
            outline.size(group.getChildren()[0].size());
            outline.offset(group.offset());
            outline.position(group.position());
            outline.rotation(group.rotation());
            outline.moveToTop();
            outline.show();
        }
        function slideHandCard(group, x) {
            if (reducedMotion.matches || x === group.x()) {
                slides.delete(group);
                group.x(x);
            } else if (slides.get(group)?.to !== x) {
                slides.set(group, { from: group.x(), to: x, start: performance.now() });
                if (!frame) { frame = requestAnimationFrame(animateCards); }
            }
        }
        function spreadHand(active, pointerX, dragged) {
            const index = handEntries.indexOf(active);
            let handOffset = 0;
            if (active && pointerX != null) {
                // Keep the pointer on the chosen card when switching to a displaced neighbor.
                const reach = Math.max(0, handWidth / 2 - 2);
                const center = Math.max(pointerX - reach, Math.min(active.center, pointerX + reach));
                handOffset = Math.max(active.left, Math.min(center, active.right)) - active.center;
            }
            const focusX = active ? active.center + handOffset : 0;
            for (const [i, entry] of handEntries.entries()) {
                if (entry === dragged) { continue; }
                let x = entry === active ? focusX : entry.center;
                if (index >= 0 && i !== index) {
                    const distance = Math.abs(i - index);
                    const gap = handWidth + 5;
                    // Compress the remaining stack toward the edge in a crowded hand.
                    const sideCount = i < index ? index : handEntries.length - index - 1;
                    const room = i < index ? focusX - entry.left : entry.right - focusX;
                    const step = Math.min(entry.step, Math.max(0, room - gap) / Math.max(1, sideCount - 1));
                    x = focusX + Math.sign(i - index) * (gap + (distance - 1) * step);
                }
                slideHandCard(entry.group, x);
            }
        }
        const { cards, own, teammate, back, hand, library } = state;
        const battlefieldIds = new Set(cards.filter(c => c.zone === "battlefield").map(c => c.id));
        for (const id of multiSelect.ids) {
            if (!own || !battlefieldIds.has(id)) { multiSelect.ids.delete(id); }
        }
        function normalizedPosition(group) {
            const fraction = (offset, span) => Math.max(0, Math.min(1, offset / Math.max(1, span)));
            return { x: fraction(group.x() - boardWidth / 2 - board.x, board.width - boardWidth),
                y: fraction(group.y() - boardHeight / 2 - board.y, board.height - boardHeight) };
        }
        for (const id of rotations.keys()) {
            if (!battlefieldIds.has(id)) { rotations.delete(id); }
        }
        const boardNodes = new Map();
        for (const [zone, area] of zones) {
            if (isPublicPile(zone)) {
                const slotTarget = new K.Rect({ ...area, fill: "transparent" });
                slotTarget.on("contextmenu", event => onCardContextMenu(event, null, zone));
                layer.add(slotTarget);
            }
            let visible = cards.filter(c => c.zone === zone);
            if (own && zone === "hand") {
                visible = orderedHand(visible);
            } else if (!own && zone === "hand") {
                const backs = hiddenHandSlots(hand, visible.length);
                visible = [...Array.from({ length: backs }, () => ({})), ...visible];
            } else if (!own && zone === "library" && library && !visible.length) {
                visible = [{}];
            }
            if (showsTopCardOnly(zone)) { visible = visible.slice(-1); }
            if (zone === "library" && !visible.length) { drawMotion.prepareTop(null); }
            const inHand = zone === "hand";
            const w = inHand ? handWidth : zone === "battlefield" ? boardWidth : slotWidth;
            const h = inHand ? slotHeight * handScale : zone === "battlefield" ? boardHeight : slotHeight;
            const commanderStep = zone === "command zone" ? w + parseFloat(slot.paddingLeft) : 0;
            const handStep = Math.min(own ? w + 2 : w * 0.8, Math.max(0, area.width - w - 8) / Math.max(1, visible.length - 1));
            const handStart = area.x + (area.width - w - handStep * (visible.length - 1)) / 2;
            function handSlot(x) {
                return handStep > 0 ? Math.max(0, Math.min(handEntries.length, Math.round((x - handStart - w / 2) / handStep))) : 0;
            }
            const handGroup = inHand ? new K.Group({ clipX: area.x, clipY: area.y, clipWidth: area.width, clipHeight: area.height }) : null;
            if (handGroup) { layer.add(handGroup); }
            function drawCard(card, index) {
                const onBoard = zone === "battlefield";
                const pileX = area.x + (area.width - w) / 2 + (index - (visible.length - 1) / 2) * commanderStep;
                const x = onBoard ? area.x + card.x * Math.max(0, area.width - w) : inHand ? handStart + index * handStep : pileX;
                const y = onBoard ? area.y + card.y * Math.max(0, area.height - h) : area.y + (area.height - h) / 2;
                const tapped = onBoard && card.tapped;
                const halfWidth = (tapped ? h : w) / 2;
                const halfHeight = (tapped ? w : h) / 2;
                const counters = onBoard ? Object.entries(card.counters ?? {}) : [];
                const labeledCounters = counters.filter(([kind]) => kind !== "Count" && !iconUrls.has(kind));
                const changeCounter = onBoard && own && card.id ? (kind, remove) => {
                    if (available(card, zone)) { return submit("ChangeCardCounter", card.id, kind, remove); }
                } : null;
                const below = counterBadges(K, labeledCounters, w, h * .55, changeCounter);
                const footerHeight = below ? 3 + below.height() * below.scaleY() : 0;
                const centerX = Math.max(area.x + halfWidth, Math.min(x + w / 2, area.x + area.width - halfWidth));
                const centerY = Math.max(area.y + halfHeight, Math.min(y + h / 2, area.y + area.height - halfHeight - footerHeight));
                const movable = own && !!card.id;
                const saving = isPending(card.id, zone);
                const group = new K.Group({ name: "field-card", cardId: card.id, cardZone: zone, x: centerX, y: centerY, offsetX: w / 2, offsetY: h / 2,
                    rotation: tapped ? 90 : 0, draggable: movable && !saving, opacity: saving ? 0.7 : 1 });
                (handGroup ?? layer).add(group);
                let handEntry;
                if (inHand) {
                    group.setAttr("handCardId", card.id);
                    handEntry = { group, center: centerX, step: handStep, left: area.x + w / 2 + 4,
                        right: area.x + area.width - w / 2 - 4, key: card.id ?? index };
                    handEntries.push(handEntry);
                    group.x(centerX + (handOffsets.get(handEntry.key) ?? 0));
                    group.on("xChange", () => {
                        if (highlighted === group) { outline.x(group.x()); }
                    });
                }
                if (onBoard) {
                    group.setAttr("permanentId", card.id);
                    group.setAttr("moveLimits", {
                        left: Math.min(centerX, area.x + Math.max(w / 2, halfWidth)),
                        right: Math.max(centerX, area.x + area.width - Math.max(w / 2, halfWidth)),
                        top: Math.min(centerY, area.y + Math.max(h / 2, halfHeight)),
                        bottom: Math.max(centerY, area.y + area.height - Math.max(h / 2, halfHeight + footerHeight))
                    });
                    permanents.set(card.id, group);
                    const target = tapped ? 90 : 0;
                    const now = performance.now();
                    const turn = rotations.get(card.id) ?? { from: target, to: target, start: now };
                    turn.group = group;
                    rotations.set(card.id, turn);
                    rotate(turn, pendingTaps.get(card.id) ?? tapped, now);
                    group.on("rotationChange", () => {
                        if (highlighted === group) { outline.rotation(group.rotation()); }
                    });
                    boardNodes.set(card.id, {
                        signature: JSON.stringify(card),
                        replace(next) {
                            const order = group.zIndex();
                            group.destroy();
                            drawCard(next, index).zIndex(order);
                        }
                    });
                }
                const showTokenBanner = onBoard && card.isToken && !card.printing?.isReferenceCard;
                group.add(new K.Rect({ width: w, height: h, cornerRadius: 5, fill: "#292035", stroke: "#c7b0e7",
                    strokeWidth: 1, strokeEnabled: !showTokenBanner }));
                const face = card.flipped ? card.backImage : card.image;
                const url = card.faceDown ? back : face || (!card.name && back);
                const art = url && image(url);
                if (art) {
                    if (card.faceDown || (!face && !card.name)) { group.setAttr("backEffect", state.backEffect); }
                    if (!card.faceDown && face && (own || teammate || !inHand || card.handRevealed)) {
                        group.setAttr("previewUrl", face);
                        group.setAttr("isToken", showTokenBanner);
                    }
                    group.add(new K.Image({ image: tabletopImage(art, w, h), width: w, height: h, cornerRadius: 4, listening: false }));
                } else {
                    group.add(new K.Text({ text: card.faceDown ? "Face down" : card.name || "SageStack", width: w, height: h, padding: 4,
                        fontSize: Math.max(9, w / 6), fill: "#fff", align: "center", verticalAlign: "middle", listening: false }));
                }
                if (own && inHand && card.handRevealed) {
                    group.add(new K.Rect({ x: 1, y: 1, width: w - 2, height: h - 2, cornerRadius: 4,
                        stroke: "#f4c65e", strokeWidth: 2, listening: false }));
                }
                if (showTokenBanner) {
                    const banner = image("images/token-banner.svg");
                    if (banner) {
                        group.add(new K.Image({ image: banner, width: w, height: h, listening: false }));
                    }
                }
                const above = counterIcons(K, counters.filter(([kind]) => iconUrls.has(kind)), w, h * .72, iconUrls, image, changeCounter);
                if (above) {
                    above.position({ x: 2, y: 2 });
                    group.add(above);
                }
                if (below) {
                    group.add(below);
                    below.offsetX(below.width() / 2);
                    // Keep the footer upright beneath the card throughout its tap animation.
                    function placeFooter() {
                        const angle = group.rotation() * Math.PI / 180;
                        const sin = Math.sin(angle), cos = Math.cos(angle);
                        const distance = (Math.abs(sin) * w + Math.abs(cos) * h) / 2 + 3;
                        below.position({ x: w / 2 + sin * distance, y: h / 2 + cos * distance });
                        below.rotation(-group.rotation());
                    }
                    placeFooter();
                    group.on("rotationChange", placeFooter);
                }
                const showStats = onBoard && (!card.faceDown || card.hasAddedStats) && card.displayPower && card.displayToughness;
                let statsMaxWidth = w - 4;
                if (onBoard && card.counters?.Count > 0) {
                    const count = new K.Text({ text: String(card.counters.Count), padding: 3,
                        fontSize: Math.max(11, w * .20), fontStyle: "bold", fill: "#fff", listening: !!changeCounter });
                    const scale = Math.min(1, (showStats ? (w - 6) / 2 : w - 4) / count.width());
                    const badge = new K.Group({ x: 2, y: h - count.height() * scale - 2,
                        scaleX: scale, scaleY: scale, listening: !!changeCounter });
                    badge.add(new K.Rect({ width: count.width(), height: count.height(), fill: "#211a2c",
                        stroke: "#c7b0e7", strokeWidth: 1, cornerRadius: 3, listening: false }));
                    badge.add(count);
                    if (changeCounter) { onAdjust(count, change => changeCounter("Count", change < 0)); }
                    group.add(badge);
                    statsMaxWidth -= count.width() * scale + 2;
                }
                if (showStats) {
                    const label = new K.Group({ listening: movable });
                    const style = { fontSize: Math.max(11, w * 0.20), fontStyle: "bold", fill: "#fff" };
                    const color = adjustment => adjustment > 0 ? "#80df9c" : adjustment < 0 ? "#ff939a" : "#fff";
                    const power = new K.Text({ ...style, text: card.displayPower, padding: 3, fill: color(card.powerAdjustment) });
                    const slash = new K.Text({ ...style, text: "/", x: power.width(), y: 3, listening: false });
                    const toughness = new K.Text({ ...style, text: card.displayToughness, padding: 3,
                        x: slash.x() + slash.width(), fill: color(card.toughnessAdjustment) });
                    const width = toughness.x() + toughness.width(), height = power.height();
                    label.add(new K.Rect({ width, height, fill: "#211a2c", stroke: "#c7b0e7", strokeWidth: 1, cornerRadius: 3, listening: false }));
                    label.add(power, slash, toughness);
                    if (movable) {
                        const adjust = (p, t) => {
                            if (available(card, zone)) { return submit("ChangeCreatureStat", card.id, p, t); }
                        };
                        onAdjust(power, change => adjust(change, 0));
                        onAdjust(toughness, change => adjust(0, change));
                    }
                    const scale = Math.min(1, statsMaxWidth / width);
                    label.scale({ x: scale, y: scale });
                    label.position({ x: w - width * scale - 2, y: h - height * scale - 2 });
                    group.add(label);
                }
                if (onBoard && movable) {
                    group.add(new K.Rect({ name: "selected-outline", width: w, height: h, cornerRadius: 5,
                        stroke: "#72ddff", strokeWidth: 3, listening: false, visible: multiSelect.ids.has(card.id) }));
                }
                group.on("mouseenter", () => {
                    if (dragging || multiSelect.drawing) { return; }
                    if (handEntry) { spreadHand(handEntry, stage.getPointersPositions()[0]?.x); }
                    highlight(group);
                });
                group.on("mouseleave", () => {
                    if (hoverCard === group) { clearBackHover(); }
                    updatePreview(null);
                    if (handEntry && !dragging) { spreadHand(null); }
                    outline.hide();
                });
                if ((own || onBoard || isPublicPile(zone)) && zoneMenus[zone] && card.id) {
                    group.on("contextmenu", event => onCardContextMenu(event, card, zone));
                }
                if (onBoard && card.id) {
                    group.on("touchstart", event => startCardHold(event, card));
                    group.on("click tap", ({ evt }) => {
                        if ((evt.button == null || evt.button === 0) && !heldReleases.has(evt) && !multiSelect.boxed && !seat.closest("[data-targeting]")) {
                            return toggleTap(card);
                        }
                    });
                    group.on("pointerdown", ({ evt }) => {
                        // Consume the wheel press before it can start browser autoscroll or a Konva mouse drag.
                        if (evt.button === 1) { evt.preventDefault(); }
                    });
                    group.on("pointerclick", ({ evt, target }) => {
                        if (evt.button === 1 && !target.hasName("adjust-control")) {
                            return spotlightCard(card);
                        }
                    });
                } else if (zone === "library" && movable) {
                    group.on("click tap", event => {
                        if (multiSelect.boxed || state.busy || (event.evt.button != null && event.evt.button !== 0)) { return; }
                        return drawFromLibrary(card);
                    });
                }
                let groupDrag;
                let ownsDrag = false;
                group.on("dragstart", event => {
                    if (!available(card, zone) || (multiSelect.ids.has(card.id) && [...multiSelect.ids].some(id => pending.has(id)))) {
                        group.stopDrag();
                        return;
                    }
                    groupDrag = onBoard && multiSelect.beginDrag(card.id);
                    drawMotion.interrupt(group);
                    ownsDrag = true;
                    dragging = true;
                    clearBackHover();
                    updatePreview(null);
                    outline.hide();
                    stage.content.title = "";
                    if (handGroup) {
                        slides.delete(group);
                        spreadHand(null, null, handEntry);
                        handEntries = handEntries.filter(entry => entry !== handEntry);
                        group.moveTo(layer);
                    }
                    host.style.cursor = "grabbing";
                    group.moveToTop();
                    const lifted = groupDrag
                        ? [...multiSelect.ids].map(id => permanents.get(id)).sort((a, b) => a.zIndex() - b.zIndex())
                        : [group];
                    dragMotion.pickup(lifted, event.evt);
                });
                group.on("dragmove", event => {
                    if (!ownsDrag) { return; }
                    if (groupDrag) {
                        groupDrag.move();
                        dragMotion.move(event.evt);
                        return;
                    }
                    const opponent = opponentDrop(event.evt);
                    dragMotion.move(event.evt, opponent);
                    if (opponent) {
                        if (highlightedSeat !== opponent.seat) {
                            clearTransferPreview();
                            highlightedSeat = opponent.seat;
                            highlightedSeat.classList.add("control-drop-target");
                        }
                    } else {
                        clearTransferPreview();
                    }
                    const target = opponent ? null : dropZone(event.evt);
                    if (handEntry) {
                        const slot = target?.zone === "hand" ? handSlot(target.x) : null;
                        handEntries.forEach((entry, i) => slideHandCard(entry.group,
                            slot === null ? entry.center : handStart + w / 2 + (i < slot ? i : i + 1) * handStep));
                    }
                    for (const el of seat.querySelectorAll(".card-zone")) {
                        el.classList.toggle("drop-target", el.dataset.zone === target?.zone);
                    }
                });
                group.on("dragend", async event => {
                    if (!ownsDrag) { return; }
                    ownsDrag = false;
                    dragging = false;
                    dragMotion.release(event.evt?.type?.endsWith("cancel"));
                    host.style.cursor = "";
                    clearTransferPreview();
                    for (const el of seat.querySelectorAll(".drop-target")) { el.classList.remove("drop-target"); }
                    try {
                        if (event.evt?.type?.endsWith("cancel") || !available(card, zone)) { return; }
                        if (groupDrag) {
                            if (dropZone(event.evt)?.zone === "battlefield") { await submit("MoveGroup", groupDrag.positions(normalizedPosition)); }
                            return;
                        }
                        const opponent = opponentDrop(event.evt);
                        if (opponent) {
                            await submit("GiveControl", card.id, zone, opponent.id, opponent.x, opponent.y);
                            return;
                        }
                        const target = dropZone(event.evt);
                        if (handEntry && target?.zone === "hand") {
                            const ids = handEntries.map(entry => entry.key);
                            ids.splice(handSlot(target.x), 0, card.id);
                            saveHandOrder(ids);
                            return;
                        }
                        if (!target || (target.zone === zone && !onBoard)) { return; }
                        const position = normalizedPosition(group);
                        await submit("Drop", card.id, zone, target.zone, position.x, position.y, false, false);
                    } finally {
                        // Restore the authoritative position if no snapshot rebuilt this dragged group.
                        if (group.getLayer()) { render(); }
                    }
                });
                dragMotion.rebind(group);
                if (zone === "library") { drawMotion.prepareTop(group, art, card.name, own); }
                if (inHand) { drawMotion.hand(group, card.id ?? index, !!art); }
                return group;
            }
            visible.forEach(drawCard);
        }
        function refreshHover() {
            const pointer = stage.getPointersPositions()[0];
            highlighted = null;
            outline.hide();
            if (pointer && stage.content.matches(":hover")) {
                layer.drawHit();
                const target = layer.getIntersection(pointer);
                updateCursor(target);
                const group = target?.findAncestor(".field-card");
                spreadHand(handEntries.find(entry => entry.group === group), pointer.x);
                if (group) { highlight(group); } else { clearBackHover(); updatePreview(null); }
            } else {
                clearBackHover();
                updateCursor(null);
                updatePreview(null);
                spreadHand(null);
            }
        }
        drawMotion.reconcile();
        renderedStructure = signature;
        refreshFieldHover = refreshHover;
        patchBattlefield = cards => {
            let changed = false;
            for (const card of cards) {
                if (card.zone !== "battlefield") { continue; }
                const node = boardNodes.get(card.id);
                if (node.signature === JSON.stringify(card)) { continue; }
                node.replace(card);
                changed = true;
            }
            if (changed) { refreshHover(); layer.batchDraw(); }
        };
        refreshHover();
        layer.batchDraw();
    }

    const observer = new ResizeObserver(render);
    observer.observe(host);
    observer.observe(seat.querySelector(".card-zones"));
    for (const el of seat.querySelectorAll(".card-zone, .tax-row, .player-badge")) { observer.observe(el); }
    return {
        playSpotlight,
        update(cards, own, busy, back, hand, library, fieldSize = 100, backEffect = null, teammate = false) {
            if (disposed) { return; }
            if (busy || reducedMotion.matches || (state && own !== state.own)) {
                drawMotion.clear(own === state?.own && !reducedMotion.matches);
            } else if (state && !own && !state.busy && hand === state.hand + 1 && library === state.library - 1) {
                const hidden = hiddenHandSlots(hand, cards.filter(c => c.zone === "hand").length);
                const previous = hiddenHandSlots(state.hand, state.cards.filter(c => c.zone === "hand").length);
                if (hidden === previous + 1) { drawMotion.observeDraw(hidden - 1); }
            }
            // A permanent changing in place leaves every other card's layout and handlers intact.
            signature = JSON.stringify([cards.map(c => c.zone === "battlefield" ? c.id : c), own, teammate, back, hand, library, fieldSize, backEffect]);
            const busyChanged = busy !== state?.busy;
            state = { cards, own, teammate, busy, back, hand, library, fieldSize, backEffect };
            if (selection && cardMenu.matches(":popover-open") && !cardAvailable(selection.card, selection.zone)) {
                hideMenu(cardMenu);
            }
            if (dragging) { return; }
            if (renderedStructure === signature && imageRenderFrame === null) {
                patchBattlefield(cards);
                if (busyChanged) {
                    const pointer = stage.getPointersPositions()[0];
                    updateCursor(pointer && stage.content.matches(":hover") ? layer.getIntersection(pointer) : null);
                }
            } else {
                render();
            }
        },
        destroy() {
            disposed = true;
            touchHold?.cancel();
            for (const id of spotlights.keys()) { clearSpotlight(id); }
            seat.querySelector(".library-number[open]")?.close();
            clearBackHover();
            cancelImageRender();
            document.removeEventListener("keydown", onCardShortcut);
            multiSelect.destroy();
            dragMotion.destroy();
            drawMotion.clear();
            reducedMotion.removeEventListener("change", onMotionPreferenceChanged);
            targeting.dispose();
            clearTokenPreview();
            cardMenu.removeEventListener("beforetoggle", menuToggling);
            clearTransferPreview();
            battlefieldTargets.delete(seat);
            for (const type of pressEvents) { host.removeEventListener(type, guardPress, true); }
            updatePreview(null);
            cancelAnimationFrame(frame);
            rotations.clear();
            patchBattlefield = null;
            pendingTaps.clear();
            slides.clear();
            observer.disconnect();
            window.removeEventListener("online", retryFailedImages);
            document.removeEventListener("visibilitychange", retryFailedImages);
            for (const img of images.values()) { img.onload = null; }
            stage.destroy();
        }
    };
}
