import { bindGameSound } from "../../js/gameAudio.js";

class PetAnimationSound extends HTMLElement {
    connectedCallback() {
        this.sprite = this.parentElement;
        this.sprite.addEventListener("animationstart", this);
        this.sprite.addEventListener("animationcancel", this);
    }

    handleEvent(event) {
        // Only the lead animation is marked. Wingbeats, particles, and repeated cycles share its sound.
        if (event.pseudoElement || !event.target.hasAttribute("data-pet-greeting")) return;
        if (event.type === "animationcancel") {
            this.audio?.pause();
            return;
        }
        if (document.hidden) return;
        if (!this.audio) {
            this.audio = new Audio(this.dataset.src);
            this.stopVolume = bindGameSound(this.audio);
        }
        this.audio.currentTime = 0;
        this.audio.play().catch(() => {
            // The visual greeting also works when the browser blocks audio or the file is unavailable.
        });
    }

    disconnectedCallback() {
        this.sprite.removeEventListener("animationstart", this);
        this.sprite.removeEventListener("animationcancel", this);
        if (this.audio) {
            this.stopVolume();
            this.stopVolume = null;
            this.audio.pause();
            this.audio.removeAttribute("src");
            this.audio.load();
            this.audio = null;
        }
    }
}

customElements.define("pet-animation-sound", PetAnimationSound);
