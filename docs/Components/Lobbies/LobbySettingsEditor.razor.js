export function revealChangedTag(list, revision) {
    if (!list?.clientWidth || list.scrollWidth <= list.clientWidth) return;

    const changed = list.querySelectorAll(`[data-change="${revision}"]`);
    if (!changed.length) return;

    const bounds = list.getBoundingClientRect();
    const first = changed[0].getBoundingClientRect();
    const last = changed[changed.length - 1].getBoundingClientRect();
    const right = last.right - first.left <= bounds.width ? last.right : first.right;

    if (first.left < bounds.left) {
        list.scrollLeft += first.left - bounds.left;
    } else if (right > bounds.right) {
        list.scrollLeft += right - bounds.right;
    }
}
