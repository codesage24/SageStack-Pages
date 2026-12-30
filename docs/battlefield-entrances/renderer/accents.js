import { arcRandom, glow } from "./light.js";

const tau = Math.PI * 2;
const petalColors = ["#ea6e9c", "#ffacc4", "#d64d87"];

function fade(age) {
    return Math.min(1, age / .17, (1 - age) / .32);
}

export function petalDrift(ctx, phase, commander, seed) {
    if (phase <= 0 || phase >= 1) return;
    const count = commander ? 8 : 5;
    for (let i = 0; i < count; i++) {
        const random = arcRandom(seed + i * 7919);
        const age = (phase - i / count * .25) / .75;
        if (age <= 0 || age >= 1) continue;
        const side = i % 2 ? 1 : -1;
        const angle = random() * tau;
        const x = side * (86 + random() * 23) + 43 * age + 11 * Math.sin(angle + age * 5);
        const y = -119 + 130 * random() + 88 * age - 9 * Math.sin(age * tau + angle);
        const size = (commander ? 1.12 : .92) * (.82 + random() * .36);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + age * 3.4);
        ctx.scale(size, size * (.28 + .72 * Math.abs(Math.cos(angle + age * 4.5))));
        ctx.globalAlpha *= fade(age);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.bezierCurveTo(-6, -8, 6, -12, 10, -6);
        ctx.quadraticCurveTo(13, -2, 8, 0);
        ctx.quadraticCurveTo(13, 1, 10, 5);
        ctx.bezierCurveTo(5, 11, -5, 6, -12, 0);
        ctx.fillStyle = petalColors[i % petalColors.length];
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-11, 0);
        ctx.quadraticCurveTo(0, -4, 8, 0);
        ctx.quadraticCurveTo(1, -1, -11, 0);
        ctx.fillStyle = "#ffe4ec";
        ctx.fill();
        ctx.restore();
    }
}

const runePositions = [[-1, -1], [1, 1], [1, -1], [-1, 1], [-1, 0], [1, 0]];

function diamond(ctx, radius) {
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * .68, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * .68, 0);
    ctx.closePath();
    ctx.stroke();
}

export function runeEcho(ctx, phase, commander, seed) {
    if (phase <= 0 || phase >= 1) return;
    const count = commander ? 6 : 4;
    const random = arcRandom(seed + 2591);
    for (let i = 0; i < count; i++) {
        const [side, end] = runePositions[i];
        const tilt = side * (.12 + .2 * random());
        const age = (phase - i / count * .28) / .72;
        if (age <= 0 || age >= 1) continue;
        const radius = (commander ? 14 : 11) * (.65 + .35 * Math.min(1, age / .18));
        ctx.save();
        ctx.translate(side * (90 + 7 * age), end * (110 + 4 * age));
        ctx.rotate(tilt);
        ctx.globalAlpha *= fade(age);
        glow(ctx, 0, 0, radius * 2.5, "#26a99d", .88);
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#a3fff1";
        ctx.lineWidth = 2.5;
        diamond(ctx, radius);
        ctx.fillStyle = "#e6fff9";
        ctx.fillRect(-1.3, -radius * .5, 2.6, radius);

        ctx.globalAlpha *= 1 - age;
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#47e4c6";
        diamond(ctx, radius + 3 + age * 22);
        ctx.restore();
    }
}

export function lanternWisps(ctx, phase, commander, seed) {
    if (phase <= 0 || phase >= 1) return;
    const count = commander ? 5 : 3;
    for (let i = 0; i < count; i++) {
        const random = arcRandom(seed + 4903 + i * 7919);
        const age = (phase - i / count * .25) / .75;
        if (age <= 0 || age >= 1) continue;
        const side = i % 2 ? 1 : -1;
        const angle = random() * tau;
        const lane = 84 + Math.floor(i / 2) * 15;
        const startY = 115 - 48 * random();
        const rise = 100 + 34 * random();
        const radius = (commander ? 5.4 : 4.6) + random() * 1.7;
        const xAt = t => side * (lane + 24 * t + 10 * Math.sin(angle + 5 * t));
        const x = xAt(age), y = startY - rise * age;
        const tail = Math.max(0, age - .22);
        const tailY = startY - rise * tail;

        ctx.save();
        ctx.globalAlpha *= fade(age);
        const thread = ctx.createLinearGradient(0, y, 0, tailY);
        thread.addColorStop(0, "#ffcc70");
        thread.addColorStop(1, "#e9892900");
        ctx.strokeStyle = thread;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let step = 1; step <= 4; step++) {
            const t = age + (tail - age) * step / 4;
            ctx.lineTo(xAt(t), startY - rise * t);
        }
        ctx.stroke();
        glow(ctx, x, y, radius * 4.1, "#ffad40", .94);
        ctx.fillStyle = "#fff0b8";
        ctx.beginPath();
        ctx.ellipse(x, y, radius * .65, radius, side * .22, 0, tau);
        ctx.fill();
        ctx.restore();
    }
}
