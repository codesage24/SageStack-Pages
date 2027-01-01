const targetingTables = new WeakMap();

function targetingFor(table) {
    let targeting = targetingTables.get(table);
    if (!targeting) {
        targeting = createTargeting(table);
        targetingTables.set(table, targeting);
    }
    return targeting;
}

function containsPoint(element, x, y) {
    const box = element.getBoundingClientRect();
    return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
}

function shapeAt(field, x, y) {
    const box = field.stage.content.getBoundingClientRect();
    if (!box.width || !box.height) { return null; }
    return field.layer.getIntersection({ x: (x - box.left) * field.stage.width() / box.width,
        y: (y - box.top) * field.stage.height() / box.height });
}

function overEmptyPlaymat(table, fields, x, y) {
    if (!table.matches(":hover")) { return !document.querySelector(":hover"); }
    if (x == null) { return false; }
    const hovered = document.elementFromPoint(x, y);
    const seat = hovered?.closest(".zone[data-seat-id]:not([data-conceded])");
    if (!seat || !table.contains(seat)) { return false; }
    // The canvas also covers the HTML piles and the pointer-transparent player badge.
    for (const item of seat.querySelectorAll(".card-zone, .player-badge, .turn-pet")) {
        if (containsPoint(item, x, y) && getComputedStyle(item).visibility === "visible") { return false; }
    }
    if (hovered === seat) { return true; }
    const field = Array.from(fields).find(f => f.stage.content.contains(hovered));
    return !!field && !shapeAt(field, x, y);
}

function listenForPassTurn(table, root, fields, signal) {
    const controls = "button, a[href], summary, [role=button]";
    const options = { capture: true, passive: true, signal };
    let x, y, pointerFocusedControl;
    function rememberPointer(event) {
        x = event.clientX;
        y = event.clientY;
    }
    table.addEventListener("pointerover", rememberPointer, options);
    table.addEventListener("pointermove", rememberPointer, options);
    root.addEventListener("pointerdown", event => {
        rememberPointer(event);
        pointerFocusedControl = event.target.closest(controls);
    }, options);
    document.addEventListener("keydown", event => {
        if (event.key === "Tab") { pointerFocusedControl = null; }
        if (event.key !== " " || event.repeat || event.defaultPrevented || event.isComposing ||
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.isContentEditable ||
            event.target.closest?.("input, textarea, select, [role=textbox]")) { return; }
        // A mouse-selected preview keeps focus even after the pointer returns to the playmat.
        const control = event.target.closest?.(controls);
        if (control && control !== pointerFocusedControl) { return; }
        const pass = root.querySelector('button[aria-keyshortcuts="Space"]:enabled');
        if (!pass || root.inert || table.matches(":active, [data-targeting]") ||
            document.querySelector("dialog[open], :popover-open") || !overEmptyPlaymat(table, fields, x, y)) { return; }
        event.preventDefault();
        pass.click();
    }, { signal });
}

async function waitForOpeningArt(root, fields, petImages, progress, signal) {
    if (signal.aborted) { return; }
    const images = new Map();
    // Use the images requested by the renderer, which already applies card visibility rules.
    for (const field of fields) {
        for (const image of field.images.values()) { images.set(image.src, image); }
    }
    for (const image of root.querySelectorAll("img[src]")) {
        images.set(image.currentSrc || image.src, image);
    }
    const sources = [
        ...Array.from(root.querySelectorAll("svg image[href]"), image => image.getAttribute("href")),
        ...Array.from(root.querySelectorAll("[data-opening-art]"), surface => surface.dataset.openingArt),
        ...petImages
    ];
    for (const source of sources) {
        if (!source) { continue; }
        let url;
        try { url = new URL(source, root.baseURI).href; }
        catch { continue; }
        if (images.has(url)) { continue; }
        const image = new Image();
        image.src = url;
        images.set(url, image);
    }
    const bar = progress.querySelector("progress");
    const count = progress.querySelector("span");
    const total = images.size;
    let loaded = 0, failed = 0;
    bar.max = Math.max(1, total);
    function showProgress() {
        const label = `${loaded} of ${total} images loaded` + (failed ? ` · ${failed} unavailable` : "");
        bar.value = loaded;
        bar.setAttribute("aria-valuetext", label);
        count.textContent = label;
    }
    showProgress();
    const decoded = Promise.all(Array.from(images.values(), async image => {
        try { await image.decode(); loaded++; }
        catch { failed++; }
        if (!signal.aborted) { showProgress(); }
    }));
    await new Promise(resolve => {
        function finish() {
            signal.removeEventListener("abort", finish);
            resolve();
        }
        signal.addEventListener("abort", finish, { once: true });
        decoded.then(() => {
            // Allow the field's batched image render and the subsequent Konva draw to paint.
            if (!signal.aborted) { requestAnimationFrame(() => requestAnimationFrame(finish)); }
        });
    });
}

// The aiming session belongs to the table, so replacing a visible Konva field keeps its source.
export function connectTable(table, receiver) {
    const targeting = targetingFor(table);
    targeting.receiver = receiver;
    const root = table.closest(".game-table");
    let entrances, loadingEntrances;
    const shortcuts = new AbortController();
    const openingArt = new AbortController();
    listenForPassTurn(table, root, targeting.fields, shortcuts.signal);
    const settings = root.querySelector("#table-settings");
    settings?.addEventListener("pointerleave", event => {
        if (event.pointerType === "mouse") { settings.hidePopover(); }
    }, { signal: shortcuts.signal });
    let view, seat;
    return {
        waitForOpeningArt: (petImages, progress) => waitForOpeningArt(root, targeting.fields, petImages, progress, openingArt.signal),
        skipOpeningArt: () => openingArt.abort(),
        async playEntrances(arrivals) {
            try {
                loadingEntrances ??= import("../../battlefield-entrances/table.js");
                const module = await loadingEntrances;
                if (shortcuts.signal.aborted) return;
                entrances ??= module.createEntrancePlayback(root, targeting.fields);
                entrances.play(arrivals);
            } catch (error) {
                loadingEntrances = null;
                console.warn("Battlefield entrance unavailable.", error);
            }
        },
        playSpotlight(playerId, cardId, color) {
            for (const field of targeting.fields) {
                if (field.seat.dataset.seatId === playerId && field.seat.isConnected && field.permanents.has(cardId)) {
                    field.playSpotlight(cardId, color);
                    return;
                }
            }
            // In Focused View the other battlefields are drawn in the seat previews.
            const preview = root.querySelector(`[data-preview-seat="${CSS.escape(playerId)}"] [data-preview-card="${CSS.escape(cardId)}"] .mini-card`);
            if (!preview) { return; }
            const ring = { stroke: color, strokeWidth: "3px" };
            for (const animation of preview.getAnimations()) {
                if (animation.id === "card-spotlight") { animation.cancel(); }
            }
            const frames = matchMedia("(prefers-reduced-motion: reduce)").matches
                ? [ring, ring]
                : [ring, { ...ring, strokeWidth: "4.5px", offset: .35 }, ring, { strokeWidth: ".8px" }];
            preview.animate(frames, { id: "card-spotlight", duration: 1400, easing: "ease-out" });
        },
        layoutChanged(turnToFocus) {
            if (turnToFocus != null) {
                root.querySelector(`#table-game-log h3[data-turn="${turnToFocus}"]`)?.focus();
            }
            if (view !== root.dataset.view || seat !== root.dataset.focusedSeat) {
                for (const menu of root.querySelectorAll(".table-context-menu:popover-open, .card-preview:popover-open")) {
                    menu.hidePopover();
                }
                view = root.dataset.view;
                seat = root.dataset.focusedSeat;
                root.querySelector('.seat-preview[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
            }
            targeting.refresh();
        },
        dispose() {
            openingArt.abort();
            shortcuts.abort();
            entrances?.dispose();
            targeting.dispose();
            targetingTables.delete(table);
        }
    };
}

export function registerTargetField(seat, stage, layer, permanents, playSpotlight, entranceTransform, images) {
    const targeting = targetingFor(seat.closest(".player-zones"));
    const field = { seat, stage, layer, permanents, playSpotlight, entranceTransform, images };
    targeting.fields.add(field);
    layer.on("draw.targeting", targeting.refresh);
    targeting.refresh();
    return {
        hasTargets: id => targeting.hasTargets(id),
        begin: (id, x, y) => targeting.begin(field, id, x, y),
        dispose() {
            layer.off("draw.targeting");
            targeting.fields.delete(field);
            targeting.refresh();
        }
    };
}

function createTargeting(table) {
    const root = table.closest(".game-table");
    const fields = new Set();
    const svg = table.querySelector(".target-arrows");
    const guide = svg.querySelector(".target-guide");
    // Resolve the marker against the table route even when Blazor sets a different document base.
    const marker = new URL(location.href);
    marker.hash = "target-arrowhead";
    guide.parentElement.setAttribute("marker-end", `url("${marker.href}")`);
    const done = table.querySelector(".target-controls button");
    const events = new AbortController();
    const options = { signal: events.signal };
    let picking, frame, cursor;
    let pending = Promise.resolve();
    let links = [];
    function readLinks() {
        links = Array.from(svg.querySelectorAll("path[data-source]"));
        refresh();
    }
    function refresh() {
        if (!events.signal.aborted && !frame && (picking || links.length)) { frame = requestAnimationFrame(draw); }
    }
    function stop() {
        picking = null;
        delete table.dataset.targeting;
        guide.removeAttribute("d");
    }

    function resolveZone(seat, kind) {
        return kind === "player" ? seat.querySelector(".player-portrait .table-avatar") : seat.querySelector('[data-zone="' + kind + '"]');
    }
    function center(element) {
        const box = element?.getBoundingClientRect();
        if (!box?.width || !box.height) { return null; }
        let y = box.top + box.height / 2;
        const rail = element.closest(".seat-rail");
        if (rail) {
            const bounds = rail.getBoundingClientRect();
            y = Math.max(bounds.top, Math.min(y, bounds.bottom));
        }
        return { x: box.left + box.width / 2, y };
    }
    function anchor(id) {
        for (const field of fields) {
            const node = field.permanents.get(id);
            if (node && field.seat.isConnected) {
                const box = field.stage.content.getBoundingClientRect();
                if (!box.width || !box.height) { continue; }
                return { x: box.left + node.x() * box.width / field.stage.width(),
                    y: box.top + node.y() * box.height / field.stage.height() };
            }
        }
        return center(root.querySelector(`[data-preview-card="${CSS.escape(id)}"]`));
    }
    function destination(path) {
        if (path.dataset.card) { return anchor(path.dataset.card); }
        const seat = table.querySelector('[data-seat-id="' + CSS.escape(path.dataset.player) + '"]');
        if (seat) { return center(resolveZone(seat, path.dataset.kind)); }
        return center(root.querySelector(`[data-preview-seat="${CSS.escape(path.dataset.player)}"] [data-preview-zone="${CSS.escape(path.dataset.kind)}"]`));
    }
    function hit(x, y) {
        for (const seat of table.querySelectorAll(".zone[data-seat-id]:not([data-conceded])")) {
            if (!containsPoint(seat, x, y)) { continue; }
            for (const kind of ["player", "hand", "library", "graveyard"]) {
                const element = resolveZone(seat, kind);
                if (element && containsPoint(element, x, y)) { return [kind, seat.dataset.seatId, null]; }
            }
            const field = Array.from(fields).find(f => f.seat === seat);
            if (!field) { return null; }
            const node = shapeAt(field, x, y);
            const id = node?.findAncestor(".field-card", true)?.getAttr("permanentId");
            return id ? ["card", null, id] : null;
        }
        return null;
    }
    function arrow(path, start, end, bounds, self = false) {
        if (!start || !end) { path.removeAttribute("d"); return; }
        const x = start.x - bounds.left, y = start.y - bounds.top;
        const dx = end.x - start.x, dy = end.y - start.y;
        if (self) {
            path.setAttribute("d", `M ${x-6} ${y} c -35 -42 35 -42 12 0`);
        } else {
            const length = Math.max(1, Math.hypot(dx, dy));
            const bend = Math.min(26, length * .13);
            path.setAttribute("d", `M ${x} ${y} q ${dx/2 - dy/length*bend} ${dy/2 + dx/length*bend} ${dx} ${dy}`);
        }
    }
    function draw() {
        frame = 0;
        const bounds = svg.getBoundingClientRect();
        for (const path of links) {
            arrow(path, anchor(path.dataset.source), destination(path), bounds, path.dataset.source === path.dataset.card);
        }
        if (picking) {
            const seat = table.querySelector(`[data-seat-id="${CSS.escape(picking.seatId)}"]`);
            const preview = root.querySelector(`[data-preview-seat="${CSS.escape(picking.seatId)}"]`);
            const field = Array.from(fields).find(f => f.seat === seat);
            // A newly mounted stage may still be waiting for its first render.
            if (!(seat || preview) || (seat ?? preview).hasAttribute("data-conceded") ||
                (field && field.stage.width() > 1 && !field.permanents.has(picking.id)) ||
                (!seat && !preview.querySelector(`[data-preview-card="${CSS.escape(picking.id)}"]`))) { stop(); return; }
            arrow(guide, anchor(picking.id), cursor, bounds);
        }
    }
    svg.addEventListener("pointermove", event => {
        cursor = { x: event.clientX, y: event.clientY };
        refresh();
    }, options);
    svg.addEventListener("click", event => {
        const source = picking;
        if (!source) { return; }
        const target = hit(event.clientX, event.clientY);
        if (!target) { return; }
        pending = pending.then(async () => {
            if (table.isConnected && controller.receiver) {
                await controller.receiver.invokeMethodAsync("SelectCardTarget", source.id, ...target);
            }
        }).catch(error => {
            if (table.isConnected) { console.error("Could not update permanent targets.", error); }
        });
    }, options);
    done.addEventListener("click", stop, options);
    document.addEventListener("keydown", event => {
        if (!picking) { return; }
        if (event.key !== "Escape") {
            if (event.key.toLowerCase() !== "r" || event.repeat || event.isComposing || event.defaultPrevented ||
                event.ctrlKey || event.altKey || event.metaKey || event.target.isContentEditable ||
                event.target.closest?.("input, textarea, select") || document.querySelector("dialog[open]")) { return; }
        }
        event.preventDefault();
        stop();
    }, options);
    svg.addEventListener("contextmenu", event => { event.preventDefault(); stop(); }, options);
    root.addEventListener("scroll", refresh, { ...options, capture: true });
    const size = new ResizeObserver(refresh);
    size.observe(table);
    const observer = new MutationObserver(readLinks);
    observer.observe(guide.parentNode, { childList: true });
    readLinks();
    const controller = {
        fields, refresh,
        hasTargets: id => links.some(link => link.dataset.source === id),
        begin(field, id, x, y) {
            picking = { seatId: field.seat.dataset.seatId, id };
            cursor = Number.isFinite(x) && Number.isFinite(y) ? { x, y } : anchor(id);
            table.dataset.targeting = "";
            done.focus({ preventScroll: true });
            refresh();
        },
        dispose() {
            stop();
            cancelAnimationFrame(frame);
            observer.disconnect();
            size.disconnect();
            events.abort();
            controller.receiver = null;
        }
    };
    return controller;
}
