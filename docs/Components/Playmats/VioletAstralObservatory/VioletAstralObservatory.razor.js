import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, traceConstellation, preview);
}

function traceConstellation(host, point) {
    const stars = [{ x: 0, y: 0, size: 2.5 }];
    const count = 4 + Math.floor(Math.random() * 4);
    const rotation = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
        const angle = rotation + (i + Math.random() * 0.45) * Math.PI * 2 / count;
        const radius = 17 + Math.random() * 35;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * 0.8;
        // Join a previously lit star so each new stroke extends the same constellation.
        const distance = star => Math.hypot(x - star.x, y - star.y);
        const from = stars.reduce((nearest, star) => distance(star) < distance(nearest) ? star : nearest);
        stars.push({ x, y, size: 1.3 + Math.random() * 1.2, from });
    }

    const strokeTime = 220;
    const duration = count * strokeTime + 1950;
    animateAt(host, point, 132, 112, duration, (ctx, elapsed) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (duration - elapsed) / 950);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#fff";
        ctx.fillStyle = "#fff";
        ctx.shadowColor = "#fff";
        ctx.shadowBlur = 6 * ctx.getTransform().a;
        for (const [index, star] of stars.entries()) {
            if (star.from) {
                const progress = Math.min(1, elapsed / strokeTime - (index - 1));
                if (progress <= 0) { break; }
                const x = star.from.x + (star.x - star.from.x) * progress;
                const y = star.from.y + (star.y - star.from.y) * progress;
                ctx.beginPath();
                ctx.moveTo(star.from.x, star.from.y);
                ctx.lineTo(x, y);
                ctx.stroke();
                if (progress < 1) {
                    ctx.beginPath();
                    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                }
            }
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
            if (star.size > 2) {
                ctx.beginPath();
                ctx.moveTo(star.x, star.y - star.size * 2.2);
                ctx.lineTo(star.x, star.y + star.size * 2.2);
                ctx.moveTo(star.x - star.size * 1.7, star.y);
                ctx.lineTo(star.x + star.size * 1.7, star.y);
                ctx.stroke();
            }
        }
        ctx.restore();
    });
}
