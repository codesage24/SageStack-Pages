import { animateAt, gustDirection, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, scatterPetals, preview);
}

function scatterPetals(host, point) {
    const direction = gustDirection(host, point);
    const hues = [343, 17, 44, 286];
    const outline = new Path2D("M-5 0 Q-2 -1 -1 -3 C2 -6 6 -4 5 -1 Q7 3 3 4 Q-1 5 -5 0Z");
    const crease = new Path2D("M-3 0 Q0 1 3 -1");
    const count = 6 + Math.floor(Math.random() * 4);
    const petals = Array.from({ length: count }, (_, i) => ({
        delay: i * (45 + Math.random() * 30),
        life: 2100 + Math.random() * 750,
        distance: 70 + Math.random() * 44,
        lift: 14 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        size: 0.65 + Math.random() * 0.55,
        hue: hues[Math.floor(Math.random() * hues.length)]
    }));
    const duration = Math.max(...petals.map(petal => petal.delay + petal.life));
    animateAt(host, point, 252, 118, duration, (ctx, elapsed) => {
        for (const petal of petals) {
            const t = (elapsed - petal.delay) / petal.life;
            if (t < 0 || t >= 1) { continue; }
            const breeze = Math.sin(Math.PI * t);
            const flutter = petal.phase + t * 9;
            const x = direction * petal.distance * (t + 0.45 * t * (1 - t));
            const y = breeze * (-petal.lift + 8 * Math.sin(flutter)) + 9 * t;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(petal.phase + direction * t * 4 + 0.35 * Math.sin(flutter));
            ctx.scale(petal.size, petal.size * (0.2 + 0.8 * Math.abs(Math.cos(flutter))));
            ctx.globalAlpha = Math.min(1, (1 - t) * 4);
            ctx.fillStyle = `hsl(${petal.hue} 78% 81%)`;
            ctx.fill(outline);
            ctx.strokeStyle = `hsl(${petal.hue} 53% 57%)`;
            ctx.lineWidth = 0.65;
            ctx.stroke(outline);
            ctx.stroke(crease);
            ctx.restore();
        }
    });
}
