import { flatCardPose, raisedCardPose } from "./cardDragMotion.js";

export function createLibraryDrawMotion(stage, overlay, reducedMotion, isPending, onLanded) {
    let top, queued;
    const flying = new Map();

    function snapshot(group, bounds) {
        const opacity = group.opacity();
        group.opacity(1);
        try {
            return group.toCanvas({ ...bounds, pixelRatio: Math.min(devicePixelRatio, 2) });
        } finally {
            group.opacity(opacity);
        }
    }

    function viewport(bounds) {
        const field = stage.content.getBoundingClientRect();
        const sx = field.width / stage.width(), sy = field.height / stage.height();
        return { x: field.left + bounds.x * sx, y: field.top + bounds.y * sy, w: bounds.width * sx, h: bounds.height * sy };
    }

    function place(sprite, rect) {
        Object.assign(sprite.style, { left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px" });
    }

    function show(canvas) {
        const sprite = document.createElement("div");
        sprite.className = "lifted-card draw-card";
        sprite.append(canvas);
        overlay.append(sprite);
        if (!overlay.matches(":popover-open")) { overlay.showPopover(); }
        return sprite;
    }

    function detach(card) {
        cancelAnimationFrame(card.endFrame);
        card.lift?.cancel();
        card.lift = null;
        card.sprite?.remove();
        card.sprite = null;
        if (!overlay.childElementCount && overlay.matches(":popover-open")) { overlay.hidePopover(); }
    }

    function finish(card) {
        clearTimeout(card.flipTimer);
        card.flight.onfinish = null;
        card.flight.cancel();
        flying.delete(card.key);
        if (card.group.getLayer()) {
            card.group.opacity(isPending(card.group.getAttr("cardId"), "hand") ? .7 : 1);
        }
        detach(card);
    }

    function flip(card) {
        if (card.turn && !card.turn.classList.contains("flipping")) {
            clearTimeout(card.flipTimer);
            card.turn.classList.add("flipping");
        }
    }

    function bind(card, group, artReady) {
        group.setAttr("drawKey", card.key);
        card.group = group;
        const bounds = group.getClientRect();
        if (card.turn) {
            // Paint the authorized hand face offscreen while the back faces the viewer.
            const face = snapshot(group, bounds);
            face.className = "draw-face";
            card.turn.querySelector(".draw-face")?.remove();
            card.turn.append(face);
            if (artReady) { flip(card); }
        }
        group.opacity(0);
        const end = viewport(bounds);
        place(card.sprite, end);
        return end;
    }

    return {
        prepareTop(group, art, name, own) {
            if (!group || reducedMotion.matches) { top = null; return; }
            const id = group.getAttr("cardId");
            const bounds = group.getClientRect();
            const reusable = own && top?.canvas && top.id === id && top.art === art && top.name === name &&
                top.bounds.width === bounds.width && top.bounds.height === bounds.height;
            // Only the already-visible side of the top card is available before a draw.
            const canvas = own ? (reusable ? top.canvas : snapshot(group, bounds)) : null;
            top = { id, name, art, bounds, canvas };
        },
        request(id) {
            if (reducedMotion.matches || !top?.canvas || top.id !== id) { return; }
            if (queued) { detach(queued); }
            const sprite = show(top.canvas);
            place(sprite, viewport(top.bounds));
            queued = { ...top, key: id, sprite, lift: sprite.animate([flatCardPose, raisedCardPose],
                { duration: 175, easing: "ease-out", fill: "both" }) };
        },
        endRequest(id) {
            // Blazor may paint the confirmed hand just after the interop call returns.
            const request = queued;
            if (request?.key === id) {
                request.endFrame = requestAnimationFrame(() => {
                    if (queued === request) { detach(request); }
                });
            }
        },
        observeDraw(key) {
            if (top && !reducedMotion.matches) { queued = { key, bounds: top.bounds }; }
        },
        hand(group, key, artReady) {
            const current = flying.get(key);
            if (current) { bind(current, group, artReady); return; }
            if (!queued || queued.key !== key || reducedMotion.matches) { return; }
            const card = queued;
            queued = null;
            // Anonymous opponent slots supply only a back. Never construct a front for them.
            const back = card.canvas ?? snapshot(group, group.getClientRect());
            card.sprite ??= show(back);
            const style = getComputedStyle(card.sprite);
            const initial = card.lift ? { transform: style.transform, filter: style.filter } : flatCardPose;
            card.lift?.cancel();
            if (card.canvas && !card.name) {
                card.turn = document.createElement("div");
                card.turn.className = "draw-turn";
                card.turn.append(back);
                card.sprite.append(card.turn);
                // Unavailable art can still reveal the card's rendered name.
                card.flipTimer = setTimeout(() => flip(card), 300);
            }
            const from = viewport(card.bounds), to = bind(card, group, artReady);
            const dx = from.x - to.x, dy = from.y - to.y;
            card.flight = card.sprite.animate([
                { ...initial, translate: `${dx}px ${dy}px` },
                { ...raisedCardPose, offset: .45, translate: `${dx * .5}px ${dy * .5 - 12}px`,
                    transform: `${raisedCardPose.transform} perspective(320px) rotateY(${-Math.sign(dx) * 13}deg)` },
                { ...flatCardPose, translate: "0px 0px" }
            ], { duration: 680, easing: "ease-in-out", fill: "both" });
            flying.set(key, card);
            card.flight.onfinish = () => { finish(card); onLanded(); };
        },
        has(group) { return flying.get(group.getAttr("drawKey"))?.group === group; },
        interrupt(group) {
            const card = flying.get(group.getAttr("drawKey"));
            if (card) { finish(card); }
            if (queued && queued.key === group.getAttr("cardId")) { detach(queued); queued = null; }
        },
        reconcile() {
            if (queued && queued.key !== top?.id) { detach(queued); queued = null; }
            for (const card of flying.values()) {
                if (!card.group.getLayer()) { finish(card); }
            }
        },
        clear(keepTop = false) {
            if (queued) { detach(queued); queued = null; }
            for (const card of flying.values()) { finish(card); }
            if (!keepTop) { top = null; }
        }
    };
}
