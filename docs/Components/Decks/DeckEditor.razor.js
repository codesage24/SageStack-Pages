export function scrollResult(id) {
    document.getElementById(id)?.scrollIntoView({ block: "nearest" });
}

export function openDialog(dialog) { dialog.showModal(); }

export function closeDialog(dialog) { dialog.close(); }

// Delegate to the editor so rerendered piles need no listeners of their own.
export function enableStackDragging(editor, callback) {
    let source, highlighted;

    function highlight(target) {
        if (target === highlighted) return;
        highlighted?.classList.remove("drop-hover");
        highlighted = target;
        highlighted?.classList.add("drop-hover");
    }

    function finish() {
        highlight(null);
        source = null;
        editor.classList.remove("stack-dragging");
    }

    editor.addEventListener("dragstart", event => {
        const face = event.target.closest(".board .face[draggable=true]");
        if (!face || editor.disabled) return;
        source = { name: face.dataset.cardName, category: face.closest(".pile").dataset.category };
        event.dataTransfer.setData("text/plain", source.name);
        event.dataTransfer.effectAllowed = "move";

        const nativeDrop = editor.querySelector("[data-native-drop]");
        const native = face.dataset.typeCategory;
        nativeDrop.hidden = Array.from(editor.querySelectorAll(".board .pile")).some(pile => pile.dataset.category === native);
        nativeDrop.dataset.dropCategory = native;
        nativeDrop.textContent = native;
        editor.classList.add("stack-dragging");
    });

    function destination(event) {
        const target = event.target.closest("[data-drop-category], [data-new-category]");
        return target && target.dataset.dropCategory !== source.category ? target : null;
    }

    editor.addEventListener("dragover", event => {
        if (!source) return;
        const target = destination(event);
        highlight(target);
        if (!target) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
    });
    editor.addEventListener("dragleave", event => {
        if (highlighted && !highlighted.contains(event.relatedTarget)) highlight(null);
    });
    editor.addEventListener("drop", event => {
        if (!source) return;
        const target = destination(event);
        const card = source;
        finish();
        if (!target) return;
        event.preventDefault();
        callback.invokeMethodAsync("DropStackCard", card.name, card.category, target.dataset.dropCategory ?? null);
    });
    editor.addEventListener("dragend", finish);
}

export { showMenu, hideMenu } from "../../js/contextMenu.js";
