import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, midnightShuffle, preview);
}

function midnightShuffle(host, point) {
    const card = new Path2D();
    card.roundRect(-5.5, -8, 11, 16, 1.6);
    const inlay = new Path2D("M0 -4 L2.6 0 L0 4 L-2.6 0 Z");
    const glint = new Path2D("M0 -5 Q0 -1 4 0 Q0 1 0 5 Q0 1 -4 0 Q0 -1 0 -5Z");
    const duration = 1800;

    animateAt(host, point, 58, 42, duration, (ctx, elapsed) => {
        const spread = Math.max(0, Math.min(1, (elapsed - 110) / 490, (1370 - elapsed) / 400));
        const fan = spread * spread * (3 - 2 * spread);
        const opacity = 0.88 * Math.max(0, Math.min(1, (elapsed + 35) / 140, (1690 - elapsed) / 320));
        for (let index = -1; index <= 1; index++) {
            ctx.save();
            ctx.translate(index * (1.1 + 10.2 * fan), -index * 0.8 + Math.abs(index) * 2 * fan);
            ctx.rotate(index * 0.46 * fan);
            ctx.globalAlpha = opacity;
            ctx.fillStyle = "#302963";
            ctx.fill(card);

            const shine = -19 + Math.min(1, elapsed / 830) * 38 - index * 3;
            const rim = ctx.createLinearGradient(shine - 9, -6, shine + 9, 6);
            rim.addColorStop(0, "#abaabf");
            rim.addColorStop(0.5, "#fcf8ff");
            rim.addColorStop(1, "#9c94c7");
            ctx.strokeStyle = rim;
            ctx.lineWidth = 1;
            ctx.stroke(card);
            ctx.strokeStyle = "#c9baf2";
            ctx.lineWidth = 0.75;
            ctx.stroke(inlay);
            ctx.restore();
        }
        if (elapsed > 1370) {
            const flash = Math.sin(Math.PI * (elapsed - 1370) / (duration - 1370));
            ctx.save();
            ctx.translate(5, -8);
            ctx.scale(flash, flash);
            ctx.globalAlpha = flash;
            ctx.shadowColor = "#af79ff";
            ctx.shadowBlur = 5;
            ctx.fillStyle = "#e0c6ff";
            ctx.fill(glint);
            ctx.restore();
        }
    });
}
