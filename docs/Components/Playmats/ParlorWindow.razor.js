export function mount(glass) {
    const parlor = glass.closest(".parlor");
    // The tabletop's card canvas sits above the artwork and receives pointer events.
    const surface = parlor.parentElement;
    const panes = glass.querySelector(".glass-panes");
    let frame = 0;
    let pointer;

    function covers(shape, point) {
        const matrix = shape?.getScreenCTM();
        return matrix && shape.isPointInFill(point.matrixTransform(matrix.inverse()));
    }

    function update() {
        frame = 0;
        const onGlass = covers(panes, pointer) && !covers(parlor.querySelector(".chair-hit"), pointer);
        glass.toggleAttribute("data-fogging", Boolean(onGlass));
    }

    function move(event) {
        if (event.pointerType === "touch" || event.buttons) {
            leave();
            return;
        }
        pointer = new DOMPoint(event.clientX, event.clientY);
        if (!frame) frame = requestAnimationFrame(update);
    }

    function leave() {
        cancelAnimationFrame(frame);
        frame = 0;
        glass.removeAttribute("data-fogging");
    }

    surface.addEventListener("pointermove", move, { passive: true });
    surface.addEventListener("pointerleave", leave);
    surface.addEventListener("pointercancel", leave);
    window.addEventListener("blur", leave);
    return { destroy() {
        surface.removeEventListener("pointermove", move);
        surface.removeEventListener("pointerleave", leave);
        surface.removeEventListener("pointercancel", leave);
        window.removeEventListener("blur", leave);
        leave();
    } };
}
