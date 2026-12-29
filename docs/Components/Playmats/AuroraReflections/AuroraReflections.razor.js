import { animateAt, gustDirection, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, glideAurora, preview);
}

function glideAurora(host, point) {
    const hues = [146, 172, 192, 267, 310];
    const hue = hues[Math.floor(Math.random() * hues.length)];
    const phase = Math.random() * Math.PI * 2;
    const direction = gustDirection(host, point);
    const duration = 3600;
    animateAt(host, point, 240, 106, duration, (ctx, elapsed) => {
        const time = elapsed / duration;
        const unfurl = Math.min(1, elapsed / 600);
        const drift = 86 * time;
        const lift = 15 * time + 6 * (Math.sin(phase + time * 5) - Math.sin(phase));
        ctx.save();
        ctx.translate(direction * drift, -lift);
        ctx.scale(direction, 1);
        ctx.globalAlpha = Math.min(1, (duration - elapsed) / 1050);

        // Overlapping rays form a curtain with a bright folded hem and a feathered top.
        const width = 7 + 44 * unfurl;
        const rays = 36;
        for (let i = 0; i < rays; i++) {
            const u = (i + 0.5) / rays;
            const taper = Math.sin(Math.PI * u);
            const fold = Math.sin(u * 8 + phase - time * 6);
            const x = (u - 0.65) * width;
            const y = taper * fold * (1.5 + 4.5 * unfurl);
            const height = (5 + 13 * unfurl) * taper * (0.8 + 0.2 * fold);
            const crest = x - height * 0.28;
            const light = ctx.createLinearGradient(0, y, 0, y - height);
            light.addColorStop(0, `hsla(${hue}, 95%, 85%, ${0.85 * taper})`);
            light.addColorStop(0.22, `hsla(${hue}, 95%, 64%, ${0.65 * taper})`);
            light.addColorStop(1, `hsla(${hue + 13}, 92%, 68%, 0)`);
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + width / rays + 0.5, y);
            ctx.lineTo(crest + width / rays + 1, y - height);
            ctx.lineTo(crest, y - height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    });
}
