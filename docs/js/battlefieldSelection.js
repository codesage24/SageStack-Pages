// Selection is local to the controller of this battlefield. Persist only the resulting positions.
export function createBattlefieldSelection(host, stage, layer, permanents, canSelect, onBattlefield) {
    const ids = new Set();
    const box = document.createElement("div");
    box.className = "selection-box";
    box.hidden = true;
    host.append(box);
    let gesture;
    let boxed = false;

    function select(id, selected) {
        if (ids.has(id) === selected) { return; }
        if (selected) { ids.add(id); } else { ids.delete(id); }
        permanents.get(id)?.findOne(".selected-outline")?.visible(selected);
    }

    function point(event) {
        const bounds = stage.content.getBoundingClientRect();
        return {
            x: (event.clientX - bounds.left) * stage.width() / bounds.width,
            y: (event.clientY - bounds.top) * stage.height() / bounds.height
        };
    }

    function press(event) {
        if (event.button !== 0 || !event.isPrimary) { return; }
        boxed = false;
        if (!canSelect()) { return; }
        const inside = stage.content.contains(event.target);
        const start = inside && point(event);
        const hit = inside && layer.getIntersection(start);
        const card = hit && hit.findAncestor(".field-card");
        if (card && ids.has(card.getAttr("permanentId"))) { return; }
        for (const id of ids) { select(id, false); }
        if (inside && !hit && event.pointerType === "mouse" && onBattlefield(event.clientX, event.clientY)) {
            gesture = { start, pointerId: event.pointerId };
        }
    }

    function move(event) {
        if (!gesture || gesture.pointerId !== event.pointerId) { return; }
        if (!canSelect()) { cancel(); return; }
        const end = point(event);
        const { start } = gesture;
        const width = Math.abs(end.x - start.x), height = Math.abs(end.y - start.y);
        if (!boxed && Math.max(width, height) < 4) { return; }
        boxed = true;
        const x = Math.min(start.x, end.x), y = Math.min(start.y, end.y);
        Object.assign(box.style, { left: x + "px", top: y + "px", width: width + "px", height: height + "px" });
        box.hidden = false;
        const rect = { x, y, width, height };
        for (const [id, group] of permanents) {
            const face = group.getChildren()[0].getClientRect({ skipStroke: true });
            select(id, Konva.Util.haveIntersection(rect, face));
        }
    }

    function finish(event) {
        if (event && gesture?.pointerId !== event.pointerId) { return; }
        gesture = null;
        box.hidden = true;
    }

    function cancel() {
        if (gesture && boxed) {
            for (const id of ids) { select(id, false); }
        }
        finish();
    }

    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    document.addEventListener("pointerdown", press, options);
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", event => {
        if (gesture?.pointerId === event.pointerId) { move(event); finish(event); }
    }, options);
    window.addEventListener("pointercancel", cancel, options);
    window.addEventListener("blur", cancel, options);

    return {
        ids,
        get boxed() { return boxed; },
        get drawing() { return !!gesture && boxed; },
        beginDrag(id) {
            if (!ids.has(id) || ids.size < 2) { return null; }
            const members = Array.from(ids, key => {
                const group = permanents.get(key);
                return { key, group, start: group.position() };
            });
            const anchor = members.find(member => member.key === id);
            // Intersect the travel limits so every card moves by exactly the same delta.
            let left = -Infinity, right = Infinity, top = -Infinity, bottom = Infinity;
            for (const { group, start } of members) {
                const limits = group.getAttr("moveLimits");
                left = Math.max(left, limits.left - start.x);
                right = Math.min(right, limits.right - start.x);
                top = Math.max(top, limits.top - start.y);
                bottom = Math.min(bottom, limits.bottom - start.y);
            }
            return {
                move() {
                    const dx = Math.max(left, Math.min(anchor.group.x() - anchor.start.x, right));
                    const dy = Math.max(top, Math.min(anchor.group.y() - anchor.start.y, bottom));
                    for (const { group, start } of members) {
                        group.position({ x: start.x + dx, y: start.y + dy });
                    }
                },
                positions(normalize) {
                    return Object.fromEntries(members.map(({ key, group }) => [key, normalize(group)]));
                }
            };
        },
        destroy() { listeners.abort(); box.remove(); }
    };
}
