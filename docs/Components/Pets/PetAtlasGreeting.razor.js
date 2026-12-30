class PetAtlasGreeting extends HTMLElement {
    connectedCallback() {
        this.listeners = new AbortController();
        const options = { signal: this.listeners.signal };
        const label = this.closest("label");
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        let requested = !label || label.matches(":hover, :focus-within");

        const play = () => {
            requested = true;
            const atlas = this.querySelector(".atlas-frame");
            if (!atlas?.complete || !atlas.naturalWidth || motion.matches || !this.isConnected) return false;
            requested = false;
            if (this.hasAttribute("data-playing")) {
                this.removeAttribute("data-playing");
                // Flush the old CSS sequence so another click starts from the folded pose.
                void atlas.offsetWidth;
            }
            this.setAttribute("data-playing", "");
            return true;
        };

        this.addEventListener("load", event => {
            if (requested && event.target.matches(".atlas-frame")) play();
        }, { ...options, capture: true });
        this.addEventListener("animationend", event => {
            if (event.target.matches(".atlas-frame")) this.removeAttribute("data-playing");
        }, options);
        motion.addEventListener("change", () => {
            if (motion.matches) this.removeAttribute("data-playing");
        }, options);

        if (label) {
            label.addEventListener("pointerenter", event => {
                if (event.pointerType === "mouse") play();
            }, options);
            label.addEventListener("focusin", event => {
                if (event.target.matches(":focus-visible")) play();
            }, options);
            this.addEventListener("click", play, options);
        } else {
            const visit = this.closest(".turn-pet");
            this.addEventListener("pet-field-click", ({ detail: { clientX, clientY } }) => {
                if (!visit || motion.matches) return;
                const bounds = this.getBoundingClientRect();
                if (clientX < bounds.left || clientX >= bounds.right ||
                    clientY < bounds.top || clientY >= bounds.bottom) return;
                const style = getComputedStyle(visit);
                if (style.visibility !== "visible" || Number(style.opacity) < .1) return;
                if (!play()) return;
                // Resume just after the visit's fade-in so the entire replay can finish.
                const fade = visit.getAnimations().find(animation => animation.animationName?.startsWith("turn-pet-visit"));
                if (fade) fade.currentTime = fade.effect.getTiming().duration * .12;
            }, options);
        }
        // Blazor may connect the host before inserting its cached image.
        queueMicrotask(() => { if (requested) play(); });
    }

    disconnectedCallback() {
        this.listeners.abort();
        this.removeAttribute("data-playing");
    }
}

customElements.define("pet-atlas-greeting", PetAtlasGreeting);
