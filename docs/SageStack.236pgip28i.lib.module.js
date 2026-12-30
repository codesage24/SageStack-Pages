import "./Components/CardBacks/CardBackCanvas.razor.js";
import "./Components/Pets/PetSprite.razor.js";
import "./Components/Pets/PetAtlasGreeting.razor.js";

export function afterStarted() {
    // HeadOutlet owns metadata once the interactive router starts.
    document.head.querySelectorAll("[data-prerendered-meta]").forEach(element => element.remove());
}
