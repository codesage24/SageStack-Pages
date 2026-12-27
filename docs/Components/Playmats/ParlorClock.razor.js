export function mount(host, preview, chimeUrl) {
    const hit = host.querySelector(".clock-hit");
    const chime = new Audio();
    chime.preload = "none";
    chime.src = chimeUrl;
    chime.volume = 0.55;
    let minutesRewound = 0;

    function toggle() {
        const paused = host.toggleAttribute("data-paused");
        hit.setAttribute("aria-pressed", String(paused));
        hit.setAttribute("aria-label", paused ? "Restart grandfather clock" : "Pause grandfather clock and ring chime");
        if (paused) {
            minutesRewound++;
            host.style.setProperty("--minute-angle", `${-6 * minutesRewound}deg`);
            host.style.setProperty("--hour-angle", `${-0.5 * minutesRewound}deg`);
            chime.currentTime = 0;
            chime.play().catch(() => {});
        }
    }

    function onFieldClick({ detail }) {
        // The field forwards only empty-table clicks. Undo the actual SVG transforms,
        // including the clock's tilt and the independently scaled field axes.
        const matrix = hit.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(detail.clientX, detail.clientY).matrixTransform(matrix.inverse());
        if (hit.isPointInFill(point)) toggle();
    }

    function onKeyDown(event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) toggle();
    }

    if (preview) hit.addEventListener("click", toggle);
    else host.addEventListener("playmat-click", onFieldClick);
    hit.addEventListener("keydown", onKeyDown);

    return { destroy() {
        hit.removeEventListener("click", toggle);
        host.removeEventListener("playmat-click", onFieldClick);
        hit.removeEventListener("keydown", onKeyDown);
        chime.pause();
        chime.removeAttribute("src");
        chime.load();
    } };
}
