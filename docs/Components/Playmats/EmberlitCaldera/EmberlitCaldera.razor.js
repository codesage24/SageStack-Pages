import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, kindleFlame, preview);
}

function kindleFlame(host, point) {
    const duration = 4300;
    const flameScale = 0.65 + Math.random() * 0.85;
    const tilt = (Math.random() - 0.5) * 0.7;
    const ash = new Path2D();
    for (let i = 0; i < 36; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 7 + Math.random() * 15;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const size = 0.5 + Math.random() * 1.7;
        ash.moveTo(x + size, y);
        ash.arc(x, y, size, 0, Math.PI * 2);
    }
    const sparks = Array.from({ length: 7 }, (_, i) => ({
        drift: (i - 3) * 6 + Math.random() * 4,
        rise: 19 + Math.random() * 20,
        life: 350 + Math.random() * 390
    }));

    animateAt(host, point, 104, 128, duration, (ctx, elapsed) => {
        // The soot stays in place as the embers cool, then dissolves into the mat.
        ctx.save();
        ctx.rotate(tilt);
        const spread = 0.35 + 0.65 * Math.min(1, elapsed / 300);
        ctx.scale(spread, spread * 0.54);
        ctx.globalAlpha = Math.min(1, (duration - elapsed) / 1800);
        const soot = ctx.createRadialGradient(0, 0, 1, 0, 0, 23);
        soot.addColorStop(0, "#191314f2");
        soot.addColorStop(0.57, "#322521e6");
        soot.addColorStop(0.78, "#59413199");
        soot.addColorStop(1, "#59413100");
        ctx.fillStyle = soot;
        ctx.fillRect(-23, -23, 46, 46);
        ctx.fillStyle = "#21181585";
        ctx.fill(ash);
        ctx.restore();

        if (elapsed < 680) {
            const time = elapsed / 680;
            const rise = Math.min(1, elapsed / 95);
            const height = flameScale * (5 + rise * 30) * (1 - time ** 1.7);
            const width = flameScale * (3 + rise * 5) * (1 - time);
            const tip = Math.sin(elapsed / 75 + tilt) * height * 0.18;
            const flame = ctx.createLinearGradient(0, 2, 0, -height);
            flame.addColorStop(0, "#fff5ab");
            flame.addColorStop(0.4, "#ffb22d");
            flame.addColorStop(1, "#f04714");
            ctx.save();
            ctx.globalAlpha = Math.min(1, (1 - time) * 3);
            ctx.shadowColor = "#ff741e";
            ctx.shadowBlur = 7;
            ctx.fillStyle = flame;
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.bezierCurveTo(-width * 1.6, 0, -width * 0.6, -height * 0.52, -width, -height * 0.67);
            ctx.quadraticCurveTo(-width * 0.2, -height * 0.57, tip, -height);
            ctx.bezierCurveTo(tip - width * 0.3, -height * 0.6, width * 1.9, -height * 0.18, width * 0.6, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        for (const spark of sparks) {
            const time = elapsed / spark.life;
            if (time >= 1) { continue; }
            const x = spark.drift * time;
            const y = -spark.rise * time * (2 - time);
            ctx.strokeStyle = `rgba(255, 192, 74, ${1 - time})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - spark.drift * 0.05, y + 2.8 * (1 - time));
            ctx.stroke();
        }
    });
}
