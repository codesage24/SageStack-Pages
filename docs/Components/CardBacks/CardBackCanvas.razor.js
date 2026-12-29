// Effects draw in card coordinates (100 by 140) in both the picker and the Konva field.
export const tau = Math.PI * 2;

export function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) { ctx.lineTo(...point); }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}

export function playCardBack(canvas, design, width, height, redraw = () => {}, finish = () => {}) {
    let cancelled = false;
    let frame;

    async function start() {
        const { draw, duration = 1700 } = await import(`./${design}/${design}.razor.js`);
        if (cancelled) { return; }
        const ctx = canvas.getContext("2d");
        if (!ctx || !width || !height) { finish(); return; }

        const scale = Math.min(window.devicePixelRatio || 1, 2, 600 / width);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const startTime = performance.now();
        function paint(now) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const t = Math.max(0, Math.min(1, (now - startTime) / duration));
            if (t >= 1) {
                redraw();
                finish();
                return;
            }
            ctx.save();
            ctx.scale(canvas.width / 100, canvas.height / 140);
            ctx.globalAlpha = Math.min(1, t / .08, (1 - t) / .18);
            ctx.lineCap = ctx.lineJoin = "round";
            draw(ctx, t);
            ctx.restore();
            redraw();
            frame = requestAnimationFrame(paint);
        }
        frame = requestAnimationFrame(paint);
    }

    start().catch(() => { if (!cancelled) { finish(); } });
    return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
    };
}

class CardBackHover extends HTMLElement {
    connectedCallback() {
        const owner = this.closest("label, a") ?? this.parentElement;
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        this.active = false;
        this.events = new AbortController();
        const options = { signal: this.events.signal };
        const update = () => {
            const canvas = this.querySelector("canvas");
            if (!this.isConnected || !canvas) { return; }
            const active = !motion.matches && owner.matches(":hover, :focus-within");
            if (active === this.active) { return; }
            this.active = active;
            this.cancel?.();
            if (active) {
                this.cancel = playCardBack(canvas, this.dataset.design, this.clientWidth, this.clientHeight);
            } else {
                canvas.width = canvas.height = 1;
            }
        };
        for (const event of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
            owner.addEventListener(event, () => queueMicrotask(update), options);
        }
        motion.addEventListener("change", update, options);
        // Blazor inserts the host before its canvas child.
        queueMicrotask(update);
    }

    disconnectedCallback() {
        this.events?.abort();
        this.cancel?.();
        const canvas = this.querySelector("canvas");
        if (canvas) { canvas.width = canvas.height = 1; }
    }
}

if (!customElements.get("card-back-hover")) { customElements.define("card-back-hover", CardBackHover); }
