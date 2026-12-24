import { playMythicBack } from "../../js/mythicCardBack.js";

class MythicBackHover extends HTMLElement {
    connectedCallback() {
        const owner = this.closest("label, a") ?? this.parentElement;
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        this.events = new AbortController();
        const options = { signal: this.events.signal };
        const update = () => {
            const canvas = this.querySelector("canvas");
            if (!this.isConnected || !canvas) { return; }
            const active = !motion.matches && owner.matches(":hover, :focus-within");
            if (active === this.active) { return; }
            this.active = active;
            this.cancel?.();
            canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
            if (active) {
                this.cancel = playMythicBack(canvas, this.dataset.effect, this.clientWidth, this.clientHeight);
            }
        };
        for (const event of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
            owner.addEventListener(event, () => queueMicrotask(update), options);
        }
        motion.addEventListener("change", update, options);
        // Blazor inserts the host before its canvas child.
        queueMicrotask(update);
    }
    disconnectedCallback() {
        this.events?.abort();
        this.cancel?.();
        this.active = false;
    }
}
if (!customElements.get("mythic-back-hover")) { customElements.define("mythic-back-hover", MythicBackHover); }

export function decode(image) {
    return image.decode();
}
