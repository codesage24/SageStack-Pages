export function bindParlorProp(hit, preview, activate) {
    const surface = hit.closest(".parlor");
    function onFieldClick({ detail }) {
        // The field forwards only empty-table clicks. Undo the actual SVG transforms,
        // including the clock's tilt and the independently scaled field axes.
        const matrix = hit.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(detail.clientX, detail.clientY).matrixTransform(matrix.inverse());
        if (hit.isPointInFill(point)) activate();
    }

    function onKeyDown(event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) activate();
    }

    if (preview) hit.addEventListener("click", activate);
    else surface.addEventListener("playmat-click", onFieldClick);
    hit.addEventListener("keydown", onKeyDown);

    return () => {
        hit.removeEventListener("click", activate);
        surface.removeEventListener("playmat-click", onFieldClick);
        hit.removeEventListener("keydown", onKeyDown);
    };
}
