function lookAtPointer(event) {
    if (event.pointerType !== "mouse") {
        return;
    }
    const preview = event.currentTarget.querySelector('[data-pet="lanterncap-owl"]');
    if (!preview) {
        return;
    }
    const bounds = preview.getBoundingClientRect();
    if (bounds.width > 0) {
        const offset = (event.clientX - bounds.left) / bounds.width - .52;
        const tilt = Math.max(-7, Math.min(7, offset * 16));
        preview.style.setProperty("--owl-tilt", tilt.toFixed(1) + "deg");
    }
}

function resetGaze(event) {
    event.currentTarget.querySelector('[data-pet="lanterncap-owl"]')?.style.removeProperty("--owl-tilt");
}

export function enableGaze(rig) {
    const label = rig.closest("label");
    label?.addEventListener("pointermove", lookAtPointer);
    label?.addEventListener("pointerleave", resetGaze);
}
