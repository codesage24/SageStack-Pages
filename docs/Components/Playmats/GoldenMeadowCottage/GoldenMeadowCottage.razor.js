import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, scatterGrass, preview);
}

function scatterGrass(host, point) {
    const wind = Math.random() < 0.5 ? -1 : 1;
    const colors = ["#819b32", "#99ab39", "#a6be46", "#b6c74f", "#c8d762", "#d5dc70", "#e1e789", "#eced9a"];
    const count = 3 + Math.floor(Math.random() * 6);
    const blades = Array.from({ length: count }, (_, index) => ({
        color: colors.splice(Math.floor(Math.random() * colors.length), 1)[0],
        spread: (index / (count - 1) - 0.5) * 40 + Math.random() * 4 - 2,
        lift: 32 + Math.random() * 18,
        length: 10 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        flight: 1750 + Math.random() * 600
    }));
    animateAt(host, point, 144, 144, Math.max(...blades.map(blade => blade.flight)), (ctx, elapsed) => {
        for (const blade of blades) {
            const time = elapsed / blade.flight;
            if (time >= 1) { continue; }
            // A quick lift gives way to a slower, swaying descent.
            const rise = Math.min(time / 0.22, 1);
            const fall = Math.max((time - 0.22) / 0.78, 0);
            const sway = Math.sin(blade.phase + fall * Math.PI * 2);
            const x = blade.spread * rise + fall * (wind * 22 + sway * 8);
            const y = -blade.lift * rise * (2 - rise) + (blade.lift + 5) * fall ** 1.3;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(blade.spread * 0.035 + 0.35 * Math.sin(blade.phase) + fall * (wind + sway * 0.8));
            ctx.globalAlpha = Math.min(1, (1 - time) * 5);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-3, -blade.length * 0.55, 4, -blade.length);
            ctx.quadraticCurveTo(1, -blade.length * 0.45, 1.4, 0);
            ctx.closePath();
            ctx.fillStyle = blade.color;
            ctx.fill();
            ctx.restore();
        }
    });
}
