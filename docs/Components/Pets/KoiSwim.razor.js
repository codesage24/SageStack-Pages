function facePointer(event) {
    const preview = event.currentTarget.querySelector('[data-pet="sunveil-koi"]');
    if (!preview || event.pointerType !== "mouse") {
        return;
    }
    const bounds = preview.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    preview.style.setProperty("--koi-heading", Math.atan2(dy, dx) + "rad");
}

export function enablePointerGreeting(rig) {
    rig.closest("label")?.addEventListener("pointerenter", facePointer);
}
