import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, releaseFirefly, preview);
}

function releaseFirefly(host, point) {
    const duration = 3900;
    const direction = Math.random() < 0.5 ? -1 : 1;
    const phase = Math.random() * Math.PI * 2;
    function position(seconds) {
        const lift = 1 - Math.exp(-3 * seconds);
        return {
            x: direction * (28 * Math.sin(2.4 * seconds) + lift * 8 * Math.sin(5 * seconds + phase)),
            y: lift * (-17 + 12 * Math.sin(3.7 * seconds + phase)) - 3 * Math.sin(6 * seconds)
        };
    }

    animateAt(host, point, 124, 112, duration, (ctx, elapsed) => {
        const seconds = elapsed / 1000;
        const bug = position(seconds);
        const ahead = position(seconds + 0.02);
        const pulse = ((1 + Math.cos(seconds * 6.1)) / 2) ** 2;
        const fade = Math.min(1, (duration - elapsed) / 650);
        const wingSpan = 2.6 + 1.6 * Math.sin(seconds * 42);
        ctx.save();
        ctx.translate(bug.x, bug.y);
        ctx.rotate(Math.atan2(ahead.y - bug.y, ahead.x - bug.x));
        ctx.globalAlpha = fade;

        const radius = 7 + 7 * pulse;
        const glow = ctx.createRadialGradient(-2, 0, 0, -2, 0, radius);
        glow.addColorStop(0, "#faff92");
        glow.addColorStop(0.35, `rgba(214, 255, 95, ${0.1 + 0.45 * pulse})`);
        glow.addColorStop(1, "rgba(177, 239, 75, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(-2 - radius, -radius, radius * 2, radius * 2);

        ctx.fillStyle = "#38442c";
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.7, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d7e9cbc4";
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(0, side * wingSpan / 2, 2.8, 1, side * 0.58, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = `rgba(252, 255, 154, ${0.4 + 0.6 * pulse})`;
        ctx.beginPath();
        ctx.ellipse(-2.4, 0, 1.9, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}
