import { bindParlorProp } from "./TheThirteenthChime.razor.js";

export function mount(chair, preview) {
    const hit = chair.querySelector(".chair-hit");
    let rocking;

    function rock(event) {
        if (preview) hit.toggleAttribute("data-pointer-activated", event?.detail > 0);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const transform = getComputedStyle(chair).transform;
        const pose = new DOMMatrixReadOnly(transform === "none" ? undefined : transform);
        const startAngle = Math.atan2(pose.b, pose.a) * 180 / Math.PI;
        rocking?.cancel();

        // Pivot at the near runner. Each return swing loses energy until the chair settles.
        const peaks = [startAngle, 5.5, -4.1, 3, -2.1, 1.4, -0.85, 0.45, -0.18, 0];
        rocking = chair.animate(peaks.map((angle, i) => ({
            transform: `rotate(${angle}deg)`,
            offset: i === 0 ? 0 : (i - 0.5) / (peaks.length - 1.5),
            easing: "ease-in-out"
        })), 4600);
    }

    const unbind = bindParlorProp(hit, preview, rock);
    function resetFocusIndicator() { hit.removeAttribute("data-pointer-activated"); }
    if (preview) hit.addEventListener("blur", resetFocusIndicator);
    return { destroy() {
        hit.removeEventListener("blur", resetFocusIndicator);
        unbind();
        rocking?.cancel();
    } };
}
