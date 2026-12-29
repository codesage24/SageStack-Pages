export function showMenu(menu, x, y, focusSelector = "button:not(:disabled)") {
    if (!x && !y) {
        const anchor = document.activeElement.getBoundingClientRect();
        x = anchor.left;
        y = anchor.bottom;
    }
    menu.showPopover();
    menu.style.left = Math.max(0, Math.min(x, innerWidth - menu.offsetWidth)) + "px";
    menu.style.top = Math.max(0, Math.min(y, innerHeight - menu.offsetHeight)) + "px";
    menu.querySelector(focusSelector)?.focus();
}

export function hideMenu(menu) { menu.hidePopover(); }
