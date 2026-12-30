import { animateAt, gustDirection, mountEffect } from "../PlaymatSurface.razor.js";

const fallMs = 460;
const growMs = 780;
const fadeStartMs = 2150; // Time since impact.
const fadeMs = 1550;
const maxApproachAngle = 65 * Math.PI / 180;
const clusterChance = 0.10;
const glassFaces = [
    [new Path2D("M-7 -16 L-2 -29 L1 -19 L0 1 L-6 -2 Z"), "#60704c"],
    [new Path2D("M-2 -29 L7 -20 L1 -19 Z"), "#ffe2a3"],
    [new Path2D("M1 -19 L7 -20 L6 -2 L0 1 Z"), "#263a30"],
    [new Path2D("M-7 -16 L-2 -29 L-4 -15 L-6 -2 Z"), "#c3ad6c"]
];
const glint = new Path2D("M-2 -28 L1 -19 L0 -5 M1 -19 L6 -20");
const fractures = new Path2D("M-6 -9 L-2 -13 L0 -12 L4 -16 M-2 -13 L-3 -17 M1 -7 L5 -10");
const core = new Path2D("M-6 -16 L-2 -25 L3 -19 L2 -9 L-2 -2 L-4 -5 Z");
const tail = new Path2D("M-5 1 Q-4 -17 1 -46 Q1 -23 5 -8 L5 1 Z");

export function mount(host, imageUrl, preview) {
    return mountEffect(host, strike, preview);
}

function drawGlass(ctx) {
    for (const [facet, color] of glassFaces) {
        ctx.fillStyle = color;
        ctx.fill(facet);
    }
    const light = ctx.createLinearGradient(-4, -23, 2, -2);
    light.addColorStop(0, "#ffdb7a08");
    light.addColorStop(0.5, "#e5a44880");
    light.addColorStop(1, "#192c2599");
    ctx.fillStyle = light;
    ctx.fill(core);
    ctx.strokeStyle = "#ebc47b99";
    ctx.lineWidth = 0.55;
    ctx.stroke(fractures);
    ctx.strokeStyle = "#ffe7af";
    ctx.lineWidth = 0.85;
    ctx.stroke(glint);
}

function drawMeteor(ctx, progress, drift, rise) {
    ctx.save();
    const remaining = 1 - progress ** 1.6;
    ctx.translate(drift * remaining, -rise * remaining);
    ctx.rotate(Math.atan2(drift, rise));
    const flame = ctx.createLinearGradient(0, 3, 0, -46);
    flame.addColorStop(0, "#fff2af");
    flame.addColorStop(0.28, "#ffb54d");
    flame.addColorStop(1, "#f5692500");
    ctx.fillStyle = flame;
    ctx.shadowColor = "#ff8433";
    ctx.shadowBlur = 6;
    ctx.fill(tail);
    ctx.rotate(progress * 2.4);
    ctx.scale(0.82, 0.4);
    ctx.translate(0, 13);
    drawGlass(ctx);
    ctx.restore();
}

function crystalsForStrike() {
    const crystals = [{ x: 0, y: 0, size: 0.82 + Math.random() * 0.25, lean: (Math.random() - 0.5) * 0.48, delay: 0 }];
    if (Math.random() >= clusterChance) { return crystals; }

    const companions = 2 + Math.floor(Math.random() * 3);
    const firstSide = Math.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < companions; i++) {
        const side = i % 2 === 0 ? firstSide : -firstSide;
        const outer = i < 2;
        crystals.push({
            x: side * ((outer ? 8 : 3) + Math.random() * 3),
            y: (outer ? -2 : 2) + Math.random(),
            size: (outer ? 0.58 : 0.37) + Math.random() * 0.18,
            lean: side * ((outer ? 0.38 : 0.16) + Math.random() * 0.25),
            delay: 60 + i * 45 + Math.random() * 50
        });
    }
    return crystals.sort((a, b) => a.y - b.y);
}

function drawCrystal(ctx, crystal, age) {
    if (age <= crystal.delay) { return; }
    const growth = 1 - (1 - Math.min((age - crystal.delay) / growMs, 1)) ** 3;
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    ctx.scale(crystal.size, crystal.size);
    const shadow = ctx.createRadialGradient(0, 0, 0.5, 3, 0, 13);
    shadow.addColorStop(0, "#1d1912ba");
    shadow.addColorStop(1, "#211c1600");
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(3 * growth, 1, 11 * growth, 3 * growth, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(crystal.lean);
    ctx.scale(0.25 + 0.75 * growth, growth);
    drawGlass(ctx);
    ctx.restore();
}

function strike(host, point) {
    const angle = gustDirection(host, point) * Math.random() * maxApproachAngle;
    const distance = Math.min(180, (point.y + 12) / Math.cos(angle));
    const drift = Math.sin(angle) * distance;
    const rise = Math.cos(angle) * distance;
    const crystals = crystalsForStrike();
    const splinters = Array.from({ length: 7 }, (_, i) => {
        const angle = (i + Math.random() * 0.6) * Math.PI * 2 / 7;
        return { dx: Math.cos(angle) * 28, dy: Math.sin(angle) * 10, lift: 9 + Math.random() * 11 };
    });

    // Center the canvas on the flight path with room at either end for the trail and impact.
    animateAt(host, { x: point.x + drift / 2, y: point.y - rise / 2 }, Math.abs(drift) + 110, rise + 110,
        fallMs + fadeStartMs + fadeMs, (ctx, elapsed) => {
            ctx.save();
            ctx.translate(-drift / 2, rise / 2);
            if (elapsed < fallMs) {
                drawMeteor(ctx, elapsed / fallMs, drift, rise);
            } else {
                const age = elapsed - fallMs;
                const opacity = 1 - Math.max(0, (age - fadeStartMs) / fadeMs);
                if (age < 490) { drawImpact(ctx, age / 490, splinters); }
                ctx.globalAlpha = opacity;
                for (const crystal of crystals) { drawCrystal(ctx, crystal, age); }
            }
            ctx.restore();
        });
}

function drawImpact(ctx, progress, splinters) {
    ctx.save();
    ctx.globalAlpha = (1 - progress) ** 2;
    ctx.strokeStyle = "#ffe2a1";
    ctx.lineWidth = 2 - progress;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3 + 24 * progress, 2 + 8 * progress, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffc26a";
    for (const { dx, dy, lift } of splinters) {
        const x = dx * progress;
        const y = dy * progress - 4 * lift * progress * (1 - progress);
        ctx.beginPath();
        ctx.moveTo(x, y - 2);
        ctx.lineTo(x + 1.5, y + 1);
        ctx.lineTo(x - 1, y + 1.5);
        ctx.fill();
    }
    ctx.restore();
}
