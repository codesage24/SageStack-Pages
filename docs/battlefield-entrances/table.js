import { createEffects } from "./renderer/effects.js";

const svgNamespace = "http://www.w3.org/2000/svg";
const width = 464, height = 525;

// Each active entrance owns a small transparent canvas under the card art.
// The same canvas follows the card between a full field and its sidebar preview.
export function createEntrancePlayback(table, fields) {
    const active = new Set();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let effects, frame;

    function align(play) {
        const { arrival, canvas } = play;
        for (const field of fields) {
            if (!field.seat.isConnected || field.seat.dataset.seatId !== arrival.playerId) continue;
            const matrix = field.entranceTransform(arrival);
            if (!matrix) continue;
            const host = field.stage.container();
            if (canvas.parentNode !== host) {
                host.insertBefore(canvas, field.stage.content);
                play.mini?.remove();
                play.mini = null;
            }
            canvas.style.transform = "matrix(" + matrix.join(",") + ") translate(-50%, -50%)";
            return Math.hypot(matrix[0], matrix[1]);
        }
        const preview = table.querySelector(`[data-preview-seat="${CSS.escape(arrival.playerId)}"]`);
        const layer = preview?.querySelector("[data-entrance-layer]");
        if (!layer) return 0;
        if (play.mini?.parentNode !== layer) {
            play.mini?.remove();
            play.mini = document.createElementNS(svgNamespace, "foreignObject");
            play.mini.setAttribute("width", width);
            play.mini.setAttribute("height", height);
            play.mini.setAttribute("x", -width / 2);
            play.mini.setAttribute("y", -height / 2);
            canvas.style.transform = "none";
            play.mini.append(canvas);
            layer.append(play.mini);
        }
        const card = preview.querySelector(`[data-preview-card="${CSS.escape(arrival.cardId)}"]`);
        const position = card?.getAttribute("transform") ??
            `translate(${8 + 144 * arrival.x} ${9 + 53 * arrival.y})`;
        play.mini.setAttribute("transform", position + " scale(" + 11 / 150 + " " + 15 / 210 + ")");
        return 11 / 150 * layer.ownerSVGElement.clientWidth / 160;
    }

    function remove(play) {
        play.canvas.remove();
        play.mini?.remove();
        active.delete(play);
    }

    function tick(now) {
        frame = null;
        for (const play of active) {
            const phase = (now - play.start) / play.duration;
            if (phase >= 1 || !table.isConnected) {
                remove(play);
                continue;
            }
            const scale = align(play);
            if (!scale) continue;
            const density = Math.min(1.5, Math.max(.2, scale * (devicePixelRatio || 1)));
            const pixelWidth = Math.round(width * density);
            const { canvas, ctx, effect, arrival } = play;
            if (canvas.width !== pixelWidth) {
                canvas.width = pixelWidth;
                canvas.height = Math.round(height * density);
                play.drawn = false;
            }
            if (reduced.matches && play.drawn) continue;
            const sx = canvas.width / width, sy = canvas.height / height;
            ctx.setTransform(sx, 0, 0, sy, canvas.width / 2, canvas.height / 2);
            ctx.clearRect(-width / 2, -height / 2, width, height);
            effect.paint(ctx, reduced.matches ? effect.still : phase, arrival.commander, play.seed);
            play.drawn = true;
        }
        if (active.size) frame = requestAnimationFrame(tick);
    }

    return {
        play(arrivals) {
            effects ??= createEffects();
            for (const arrival of arrivals) {
                const effect = effects.get(arrival.effect);
                if (!effect) continue;
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");
                if (!ctx) continue;
                canvas.setAttribute("aria-hidden", "true");
                canvas.dataset.entrance = arrival.effect;
                canvas.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px;pointer-events:none;transform-origin:0 0`;
                active.add({ arrival, canvas, ctx, effect, start: performance.now(),
                    duration: effect.duration * (arrival.commander ? 1 : .56),
                    seed: parseInt(arrival.cardId.slice(0, 8), 16) });
            }
            if (active.size && frame == null) frame = requestAnimationFrame(tick);
        },
        dispose() {
            cancelAnimationFrame(frame);
            for (const play of active) remove(play);
        }
    };
}
