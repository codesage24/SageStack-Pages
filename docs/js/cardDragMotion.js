export const flatCardPose = { transform: "translateY(0) scale(1)", filter: "drop-shadow(0 0 0 transparent)" };
export const raisedCardPose = { transform: "translateY(-8px) scale(1.075)", filter: "drop-shadow(2px 11px 5px rgb(0 0 0 / 65%))" };

// Animate a copy of the painted card. Konva keeps the flat card's hit tests and drop coordinates.
export function createCardDragMotion(stage, overlay, reducedMotion, isPending, onLanded) {
    const cards = new Map();
    let held = [], pointer, restTimer;

    function place(card, field, opponent) {
        const { group, bounds, offset, sprite } = card;
        const face = group.getChildren()[0];
        const sx = opponent ? opponent.w / face.width() : field.width / stage.width();
        const sy = opponent ? opponent.h / face.height() : field.height / stage.height();
        const x = opponent?.clientX ?? field.left + group.x() * sx;
        const y = opponent?.clientY ?? field.top + group.y() * sy;
        sprite.style.translate = `${x + offset.x * sx}px ${y + offset.y * sy}px`;
        sprite.style.width = bounds.width * sx + "px";
        sprite.style.height = bounds.height * sy + "px";
        sprite.style.transformOrigin = `${-offset.x * sx}px ${-offset.y * sy}px`;
    }

    function paint(card, group) {
        group.opacity(1);
        const bounds = group.getClientRect();
        const canvas = group.toCanvas({ ...bounds, pixelRatio: Math.min(devicePixelRatio, 2) });
        canvas.style.transform = card.sprite.firstChild?.style.transform ?? "";
        card.sprite.replaceChildren(canvas);
        card.group = group;
        card.bounds = bounds;
        card.offset = { x: bounds.x - group.x(), y: bounds.y - group.y() };
        group.opacity(0);
    }

    function remove(card) {
        const { group, sprite, lift } = card;
        if (cards.get(card.id) !== card) { return; }
        cards.delete(card.id);
        if (lift) { lift.onfinish = null; lift.cancel(); }
        if (group.getLayer()) {
            group.opacity(isPending(card.id, group.getAttr("cardZone")) ? 0.7 : 1);
        }
        sprite.remove();
        if (!overlay.childElementCount && overlay.matches(":popover-open")) { overlay.hidePopover(); }
    }

    function tilt(x, y) {
        for (const card of held) {
            // Positive Y rotation lowers the right edge. Negative X rotation lowers the bottom.
            card.sprite.firstChild.style.transform = `perspective(320px) rotateX(${-y}deg) rotateY(${x}deg)`;
        }
    }

    return {
        has(group) { return cards.has(group.getAttr("cardId")); },
        pickup(groups, event) {
            const field = stage.content.getBoundingClientRect();
            for (const group of groups) {
                const id = group.getAttr("cardId");
                if (cards.has(id)) { remove(cards.get(id)); }
                const sprite = document.createElement("div");
                sprite.className = "lifted-card";
                const card = { id, sprite };
                paint(card, group);
                place(card, field);
                overlay.append(sprite);
                if (!overlay.matches(":popover-open")) { overlay.showPopover(); }
                if (!reducedMotion.matches) {
                    card.lift = sprite.animate([flatCardPose, raisedCardPose], { duration: 175, easing: "ease-out", fill: "both" });
                }
                held.push(card);
                cards.set(id, card);
            }
            const point = event?.touches?.[0] ?? event;
            pointer = point && { x: point.clientX, y: point.clientY, time: performance.now() };
        },
        move(event, opponent) {
            const field = stage.content.getBoundingClientRect();
            for (const card of held) { place(card, field, opponent); }
            const point = event?.touches?.[0] ?? event;
            if (!point || reducedMotion.matches) { return; }
            const now = performance.now();
            if (pointer) {
                const elapsed = Math.max(10, now - pointer.time);
                const angle = delta => Math.max(-24, Math.min(24, 24 * delta / elapsed));
                tilt(angle(point.clientX - pointer.x), angle(point.clientY - pointer.y));
                clearTimeout(restTimer);
                restTimer = setTimeout(() => tilt(0, 0), 85);
            }
            pointer = { x: point.clientX, y: point.clientY, time: now };
        },
        release(cancelled) {
            clearTimeout(restTimer);
            for (const card of held) { card.sprite.classList.add("landing"); }
            tilt(0, 0);
            for (const card of held) {
                if (cancelled || reducedMotion.matches || !card.lift) { remove(card); continue; }
                card.lift.onfinish = () => {
                    remove(card);
                    if (!cards.size) { onLanded(); }
                };
                card.lift.playbackRate = -0.65;
                card.lift.play();
            }
            held = [];
            pointer = null;
        },
        // A drop acknowledgement or resize may replace the Konva node mid-landing.
        rebind(group) {
            const card = cards.get(group.getAttr("cardId"));
            if (!card) { return; }
            paint(card, group);
            place(card, stage.content.getBoundingClientRect());
        },
        destroy() {
            clearTimeout(restTimer);
            held = [];
            for (const card of cards.values()) { remove(card); }
        }
    };
}
