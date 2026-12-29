export function mount(glass) {
    const parlor = glass.closest(".parlor");
    const stopLightning = mountLightning(glass.querySelector(".landscape"), parlor.querySelector(".window-light"));
    const panes = glass.querySelector(".glass-panes");
    if (!panes) return { destroy: stopLightning };

    // The tabletop's card canvas sits above the artwork and receives pointer events.
    const surface = parlor.parentElement;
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
        stopLightning();
        surface.removeEventListener("pointermove", move);
        surface.removeEventListener("pointerleave", leave);
        surface.removeEventListener("pointercancel", leave);
        window.removeEventListener("blur", leave);
        leave();
    } };
}

function mountLightning(landscape, floor) {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let timer;
    let animations = [];

    function schedule() {
        clearTimeout(timer);
        if (!inView || document.hidden || reducedMotion.matches) {
            for (const animation of animations) animation.cancel();
            animations = [];
            return;
        }
        timer = setTimeout(strike, 12000 + Math.random() * 18000);
    }

    function strike() {
        const strength = .72 + Math.random() * .28;
        const timing = { duration: 250, easing: "ease-out" };
        // Both layers peak together, then fade back to their underlying styles.
        animations = [
            landscape.animate([{ offset: .12, filter: `brightness(${1 + 1.4 * strength})` }], timing),
            floor.animate([{ offset: .12, opacity: strength }], timing)
        ];
        schedule();
    }

    const visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        schedule();
    });
    visibility.observe(landscape);
    reducedMotion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    return () => {
        visibility.disconnect();
        reducedMotion.removeEventListener("change", schedule);
        document.removeEventListener("visibilitychange", schedule);
        inView = false;
        schedule();
    };
}
