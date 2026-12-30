import { createEffects } from "./renderer/effects.js";

async function loadCard(file) {
    const image = new Image();
    image.src = new URL(file, import.meta.url).href;
    try {
        await image.decode();
    } catch (cause) {
        throw new Error(`Unable to load the entrance preview image ${file}.`, { cause });
    }
    return image;
}

// CSS supplies the size and playmat. Blazor owns the canvas and the controls.
export async function create(canvas) {
    const ctx = canvas?.getContext("2d");
    if (!ctx) throw new Error("The entrance preview requires a 2D canvas.");

    const cards = await Promise.all([loadCard("card.webp"), loadCard("commander.webp")]);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const effects = createEffects();
    const observer = new ResizeObserver(resize);
    let disposed = false;
    let frame = null;
    let current = null;
    let seed = 157;

    function render() {
        if (!current || !canvas.width || !canvas.height) return;
        const { effect, commander, phase } = current;
        const { width, height } = canvas;
        const scale = Math.min(width / 464, height / 525);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.translate(width / 2, height / 2);
        ctx.scale(scale, scale);

        // Negative phase is the approach. The impact is at zero.
        const air = phase < 0 ? 1 - (1 + phase) ** 2.3 : 0;
        const recoil = phase >= 0 ? Math.sin(phase * 46) * Math.exp(-phase * 25) : 0;
        const force = commander ? 1 : .65;
        const size = 1 + (air * .31 - .036 * recoil) * force;
        const x = air * 7;
        const y = (-39 * air + 3 * recoil) * force;

        ctx.save();
        ctx.translate(x + air * 18 * force, 7 + air * 37 * force);
        ctx.rotate(air * .058);
        ctx.scale(size, size);
        ctx.fillStyle = `rgba(0,0,12,${.56 - air * .37})`;
        ctx.shadowBlur = scale * (14 + 22 * air);
        ctx.shadowOffsetY = scale * 7;
        ctx.shadowColor = "#01010d";
        ctx.beginPath();
        ctx.roundRect(-76, -105, 152, 213, 10);
        ctx.fill();
        ctx.restore();

        if (effect && phase >= 0 && phase < 1) {
            ctx.save();
            effect.paint(ctx, phase, commander, seed);
            ctx.restore();
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(air * .058);
        ctx.scale(size, size);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(cards[Number(commander)], -75, -105, 150, 210);
        ctx.restore();
    }

    function resize() {
        if (disposed) return;
        if (!canvas.isConnected) return dispose();
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const density = Math.max(1.45, window.devicePixelRatio || 1);
        const ratio = Math.min(density, 2, 2048 / Math.max(rect.width, rect.height));
        const width = Math.round(rect.width * ratio);
        const height = Math.round(rect.height * ratio);
        if (canvas.width === width && canvas.height === height) return;
        canvas.width = width;
        canvas.height = height;
        render();
    }

    function tick(now) {
        frame = null;
        if (disposed) return;
        if (!canvas.isConnected) return dispose();
        current.start ??= now;
        const sinceImpact = now - current.start - current.approach;
        current.phase = Math.min(1, sinceImpact / (sinceImpact < 0 ? current.approach : current.duration));
        render();
        if (current.phase < 1) frame = requestAnimationFrame(tick);
    }

    function stop() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
    }

    function draw(id, commander, slow, replay) {
        if (disposed) return;
        stop();
        const effect = effects.get(id);
        const rate = slow ? 2.5 : 1;
        const animate = effect && (!reducedMotion.matches || replay);
        seed = (seed + 3571) % 100000;
        current = {
            effect,
            commander,
            start: null,
            approach: (commander ? 196 : 143) * rate,
            duration: (effect?.duration ?? 0) * (commander ? 1 : .56) * rate,
            // "none" and unknown saved IDs both show a plain, stationary card.
            phase: animate ? -1 : (effect?.still ?? 1)
        };
        render();
        if (animate) frame = requestAnimationFrame(tick);
    }

    function dispose() {
        if (disposed) return;
        disposed = true;
        stop();
        observer.disconnect();
        current = null;
        cards.length = 0;
        effects.clear();
        canvas.width = 0;
        canvas.height = 0;
    }

    observer.observe(canvas);
    resize();
    return { draw, dispose };
}
