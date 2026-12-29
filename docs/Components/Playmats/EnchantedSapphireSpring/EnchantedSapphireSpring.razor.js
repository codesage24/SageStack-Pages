import { animateAt, gustDirection, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    return mountEffect(host, splashSpring, preview);
}

function splashSpring(host, point) {
    const fishDirection = Math.random() < 0.05 ? gustDirection(host, point) : 0;
    const phase = Math.random() * Math.PI * 2;
    const drops = Array.from({ length: 9 }, (_, index) => {
        const angle = phase + (index + Math.random() * 0.4) * Math.PI * 2 / 9;
        const distance = 15 + Math.random() * 15;
        return {
            x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.42,
            height: 15 + Math.random() * 20, flight: 400 + Math.random() * 220,
            size: 1.1 + Math.random() * 0.9
        };
    });
    animateAt(host, point, 128, 96, 2600, (ctx, elapsed) => {
        for (let wave = 0; wave < 3; wave++) {
            const time = (elapsed - wave * 220) / 2160;
            if (time < 0 || time >= 1) { continue; }
            const radius = 2 + (57 - wave * 6) * (1 - (1 - time) ** 2);
            ctx.globalAlpha = (1 - time) ** 1.4 * (1 - wave * 0.18);
            ctx.beginPath();
            ctx.ellipse(0, 0, radius, radius * 0.42, 0, 0, Math.PI * 2);
            ctx.strokeStyle = "#186fa1";
            ctx.lineWidth = 3 - time;
            ctx.stroke();
            ctx.strokeStyle = "#bbfaff";
            ctx.lineWidth = 1.3 - time * 0.6;
            ctx.stroke();
        }
        for (const drop of drops) {
            const time = elapsed / drop.flight;
            if (time >= 1) { continue; }
            const x = drop.x * time;
            const y = drop.y * time - 4 * drop.height * time * (1 - time);
            ctx.globalAlpha = Math.min(1, (1 - time) * 4);
            ctx.beginPath();
            ctx.ellipse(x, y, drop.size, drop.size * 1.6, Math.atan2(drop.x, 4 * drop.height * (1 - 2 * time) - drop.y), 0, Math.PI * 2);
            ctx.fillStyle = "#72d8ff";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x - 0.4, y - 0.7, drop.size * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = "#efffff";
            ctx.fill();
        }
        if (fishDirection) { drawSpringFish(ctx, elapsed, fishDirection); }
    });
}

function drawSpringFish(ctx, elapsed, direction) {
    const flightMs = 820;
    const age = elapsed - 75;
    const flight = age / flightMs;
    if (flight < 0) { return; }
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.scale(direction, 1);
    if (flight < 1) {
        // Let the waterline mask the fish as it breaks the surface and dives back in.
        ctx.beginPath();
        ctx.rect(-60, -48, 120, 48);
        ctx.clip();
        ctx.translate(38 * flight, 9 - 152 * flight * (1 - flight));
        ctx.rotate(Math.atan2(152 * (2 * flight - 1), 38));
        const flick = 2 * Math.sin(flight * Math.PI * 5);
        ctx.fillStyle = "#53bcbf";
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-13, flick - 4.5);
        ctx.lineTo(-11, flick);
        ctx.lineTo(-13, flick + 4.5);
        ctx.closePath();
        ctx.fill();
        const scales = ctx.createLinearGradient(0, -4.5, 0, 4.5);
        scales.addColorStop(0, "#276c9c");
        scales.addColorStop(0.5, "#83d9de");
        scales.addColorStop(1, "#f2f6d9");
        ctx.fillStyle = scales;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.bezierCurveTo(-3, -6.5, 6, -5, 9, -0.5);
        ctx.bezierCurveTo(7, 5, -1, 6, -8, 0);
        ctx.fill();
        ctx.fillStyle = "#163b52";
        ctx.beginPath();
        ctx.arc(5, -1.2, 1, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const landing = (age - flightMs) / 850;
        if (landing < 1) {
            ctx.globalAlpha = (1 - landing) ** 1.4;
            ctx.strokeStyle = "#bffaff";
            ctx.lineWidth = 1.5 - landing;
            const radius = 2 + 17 * landing;
            ctx.beginPath();
            ctx.ellipse(38, 0, radius, radius * 0.4, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    ctx.restore();
}
