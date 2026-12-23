export function animateAt(host, point, width, height, duration, paint) {
    const canvas = document.createElement("canvas");
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const ctx = canvas.getContext("2d");
    if (!ctx) { return; }
    canvas.className = "playmat-effect";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    canvas.style.left = point.x + "px";
    canvas.style.top = point.y + "px";
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.translate(width / 2, height / 2);

    // Keep effects in click order beneath the card canvas.
    const effects = host.querySelectorAll(".playmat-effect");
    const latest = effects[effects.length - 1];
    if (latest) { latest.after(canvas); }
    else { host.prepend(canvas); }
    if (effects.length >= 6) { effects[0].remove(); }

    const start = performance.now();
    function draw(now) {
        // The browser's frame timestamp can predate a click handled in the same frame.
        const elapsed = Math.max(0, now - start);
        if (!canvas.isConnected || elapsed >= duration) {
            canvas.remove();
            return;
        }
        ctx.clearRect(-width / 2, -height / 2, width, height);
        paint(ctx, elapsed);
        requestAnimationFrame(draw);
    }
    draw(start);
}

export function gustDirection(host, point) {
    if (point.x < 100 || host.clientWidth - point.x < 100) {
        return point.x < host.clientWidth / 2 ? 1 : -1;
    }
    return Math.random() < 0.5 ? -1 : 1;
}

export function mountEffect(host, paint, preview) {
    const eventName = preview ? "click" : "playmat-click";
    function activate(event) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
        const pointer = preview ? event : event.detail;
        const box = host.getBoundingClientRect();
        const keyboard = preview && event.detail === 0;
        const x = keyboard ? host.clientWidth / 2 : (pointer.clientX - box.left) * host.clientWidth / box.width;
        const y = keyboard ? host.clientHeight / 2 : (pointer.clientY - box.top) * host.clientHeight / box.height;
        paint(host, { x, y });
    }
    host.addEventListener(eventName, activate);
    return { destroy() {
        host.removeEventListener(eventName, activate);
        host.querySelectorAll(".playmat-effect").forEach(canvas => canvas.remove());
    } };
}
