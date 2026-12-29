import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, imprintRunes, preview);
}

function imprintRunes(host, point) {
    const glyphs = [
        "M0 -10 L5 -5 L0 0 L-5 -5 Z M0 0 V10 M-6 0 L0 5 L6 0",
        "M-6 7 L0 -9 L6 7 M-4 2 H4 M0 2 V10",
        "M-5 -8 L5 -4 L-3 1 L5 4 L-5 10 M-5 -8 V-3",
        "M-6 -7 L0 -2 L6 -7 M0 -2 V9 M-5 5 L0 9 L5 5",
        "M-6 -4 L0 -10 L6 -4 L0 2 Z M-6 2 L0 8 L6 2",
        "M-6 -8 V3 L0 9 L6 3 V-8 M-6 -2 H6 M0 -6 V3"
    ];
    const hues = [215, 270, 0, 327];
    const count = 3 + Math.floor(Math.random() * 2);
    const rotation = Math.random() * Math.PI * 2;
    const runes = Array.from({ length: count }, (_, i) => {
        const angle = rotation + i * Math.PI * 2 / (count - 1);
        const radius = i === 0 ? 0 : 25 + Math.random() * 4;
        const [glyph] = glyphs.splice(Math.floor(Math.random() * glyphs.length), 1);
        const [hue] = hues.splice(Math.floor(Math.random() * hues.length), 1);
        return {
            path: new Path2D(glyph), hue,
            x: radius * Math.cos(angle), y: radius * Math.sin(angle) * 0.75,
            size: i === 0 ? 1.1 : 0.8 + Math.random() * 0.15,
            tilt: (Math.random() - 0.5) * 0.4,
            delay: i * 95
        };
    });

    const duration = 4200;
    animateAt(host, point, 110, 94, duration, (ctx, elapsed) => {
        const fade = Math.min(1, (duration - elapsed) / 900);
        const density = ctx.getTransform().a;
        for (const rune of runes) {
            const age = elapsed - rune.delay;
            if (age < 0) { continue; }
            const pulse = (1 - Math.cos(age * 2 * Math.PI / 1050)) / 2;
            ctx.save();
            ctx.translate(rune.x, rune.y);
            ctx.scale(rune.size, rune.size * 0.85);
            ctx.rotate(rune.tilt);
            ctx.globalAlpha = fade * (0.7 + 0.3 * pulse);
            ctx.lineJoin = "round";
            ctx.lineCap = "round";
            ctx.shadowColor = ctx.strokeStyle = `hsl(${rune.hue} 100% 59%)`;
            ctx.shadowBlur = (4 + 4 * pulse) * density;
            ctx.lineWidth = 2.8;
            ctx.stroke(rune.path);
            ctx.strokeStyle = `hsl(${rune.hue} 100% 85%)`;
            ctx.lineWidth = 1.15;
            ctx.stroke(rune.path);
            ctx.restore();
        }
    });
}
