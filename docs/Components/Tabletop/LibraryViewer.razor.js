export { close } from "../../js/dialog.js";

export function open(dialog, receiver) {
    dialog.showModal();
    const list = dialog.querySelector("ol");
    const events = new AbortController();
    const options = { signal: events.signal };
    let drag;
    let marker;
    let frame;
    let submitting = false;

    function clearMarker() {
        if (marker) {
            delete marker.dataset.drop;
            marker = null;
        }
    }

    function reset() {
        cancelAnimationFrame(frame);
        clearMarker();
        if (drag) {
            const { row, handle, pointerId } = drag;
            drag = null;
            delete row.dataset.dragging;
            if (handle.hasPointerCapture(pointerId)) {
                handle.releasePointerCapture(pointerId);
            }
        }
    }

    function markTarget() {
        const row = document.elementFromPoint(drag.x, drag.y)?.closest("li");
        clearMarker();
        if (row?.parentElement !== list || row === drag.row) { return; }
        const bounds = row.getBoundingClientRect();
        const before = drag.y < bounds.top + bounds.height / 2;
        if ((before ? row.previousElementSibling : row.nextElementSibling) === drag.row) { return; }
        marker = row;
        marker.dataset.drop = before ? "before" : "after";
    }

    function trackEdge() {
        if (!drag || !dialog.open || !list.isConnected) { reset(); return; }
        const bounds = list.getBoundingClientRect();
        const edge = Math.min(48, bounds.height / 4);
        if (edge && drag.x >= bounds.left && drag.x <= bounds.right && drag.y >= bounds.top && drag.y <= bounds.bottom) {
            const proximity = Math.max(0, (drag.y - bounds.bottom + edge) / edge)
                - Math.max(0, (bounds.top + edge - drag.y) / edge);
            if (proximity) {
                list.scrollTop += Math.sign(proximity) * Math.ceil(9 * Math.abs(proximity));
                markTarget();
            }
        }
        frame = requestAnimationFrame(trackEdge);
    }

    async function move(row, destination) {
        if (submitting || destination < 0 || destination >= list.children.length) { return; }
        submitting = true;
        try {
            await receiver.invokeMethodAsync("Reorder", row.dataset.cardId, destination);
            const handle = row.querySelector(".handle");
            if (dialog.open && row.isConnected && (document.activeElement === document.body || document.activeElement === handle)) {
                handle.focus({ preventScroll: true });
                handle.scrollIntoView({ block: "nearest" });
            }
        } finally {
            submitting = false;
        }
    }

    list.addEventListener("pointerdown", event => {
        const handle = event.target.closest(".handle");
        if (drag || submitting || !event.isPrimary || event.button !== 0 || !handle || handle.disabled || handle.ariaDisabled === "true") { return; }
        handle.setPointerCapture(event.pointerId);
        drag = { handle, row: handle.closest("li"), pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    }, options);

    list.addEventListener("pointermove", event => {
        if (!drag || drag.pointerId !== event.pointerId) { return; }
        if (!drag.row.hasAttribute("data-dragging")) {
            if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) { return; }
            drag.row.dataset.dragging = "";
            frame = requestAnimationFrame(trackEdge);
        }
        drag.x = event.clientX;
        drag.y = event.clientY;
        markTarget();
    }, options);

    list.addEventListener("pointerup", event => {
        if (!drag || drag.pointerId !== event.pointerId) { return; }
        const { row } = drag;
        drag.x = event.clientX;
        drag.y = event.clientY;
        if (row.hasAttribute("data-dragging")) { markTarget(); }
        let destination = -1;
        if (marker) {
            const rows = Array.from(list.children);
            const insertion = rows.indexOf(marker) + (marker.dataset.drop === "after" ? 1 : 0);
            destination = insertion - (rows.indexOf(row) < insertion ? 1 : 0);
        }
        reset();
        if (destination >= 0) { void move(row, destination); }
    }, options);

    list.addEventListener("lostpointercapture", event => {
        if (drag?.pointerId === event.pointerId) { reset(); }
    }, options);

    dialog.addEventListener("keydown", event => {
        if (drag && event.key === "Escape") {
            event.preventDefault();
            reset();
            return;
        }
        const handle = event.target.closest(".handle");
        if (!handle || !["ArrowUp", "ArrowDown"].includes(event.key)) { return; }
        event.preventDefault();
        if (drag || handle.disabled || handle.ariaDisabled === "true") { return; }
        const row = handle.closest("li");
        const index = Array.from(list.children).indexOf(row);
        void move(row, index + (event.key === "ArrowUp" ? -1 : 1));
    }, options);

    dialog.addEventListener("close", () => {
        reset();
        events.abort();
    }, { once: true });
}
