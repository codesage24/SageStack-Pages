export function afterStarted() {
    // HeadOutlet owns metadata once the interactive router starts.
    document.head.querySelectorAll("[data-prerendered-meta]").forEach(element => element.remove());
}
