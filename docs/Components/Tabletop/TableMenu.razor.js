export function open(pane) { pane.showModal(); }
export function close(pane) { pane.close(); }

export function openSettings(pane) {
    const settings = pane.closest(".game-table").querySelector("#table-settings");
    pane.close();
    settings.showModal();
}
