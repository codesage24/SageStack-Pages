export function scrollResult(id) {
    document.getElementById(id)?.scrollIntoView({ block: "nearest" });
}

export function openDialog(dialog) { dialog.showModal(); }

export function closeDialog(dialog) { dialog.close(); }

export { showMenu, hideMenu } from "../../js/contextMenu.js";
