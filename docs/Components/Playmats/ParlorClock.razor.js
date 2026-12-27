import { bindParlorProp } from "../../js/parlorProps.js";

export function mount(host, preview, chimeUrl) {
    const hit = host.querySelector(".clock-hit");
    const chime = new Audio();
    chime.preload = "none";
    if (chimeUrl) chime.src = chimeUrl;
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
            if (chimeUrl) {
                chime.currentTime = 0;
                chime.play().catch(() => {});
            }
        }
    }

    const unbind = bindParlorProp(hit, preview, toggle);
    return { destroy() {
        unbind();
        chime.pause();
        chime.removeAttribute("src");
        chime.load();
    } };
}
