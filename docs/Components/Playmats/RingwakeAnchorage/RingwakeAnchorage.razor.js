import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, signalBeacon, preview);
}

function signalBeacon(host, point) {
    const pulseDuration = 900;
    const echoDelay = 230;
    animateAt(host, point, 104, 64, pulseDuration + echoDelay, (ctx, elapsed) => {
        ctx.save();
        ctx.rotate(-0.18);
        ctx.scale(1, 0.5);
        ctx.shadowColor = "#f3a04d";
        ctx.shadowBlur = 3;
        ctx.strokeStyle = "#ffcc83";
        ctx.lineWidth = 1.8;

        for (const delay of [0, echoDelay]) {
            const progress = (elapsed - delay) / pulseDuration;
            if (progress < 0 || progress >= 1) { continue; }
            ctx.globalAlpha = (1 - progress) * (1 - progress);
            ctx.beginPath();
            ctx.arc(0, 0, 4 + 40 * progress, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.globalAlpha = Math.max(0, 1 - elapsed / pulseDuration);
        ctx.fillStyle = "#fff2cb";
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}
