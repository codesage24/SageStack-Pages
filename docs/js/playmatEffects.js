export const playmatEffects = new Map([
    ["midnight-shuffle", midnightShuffle],
    ["enchanted-sapphire-spring", splashSpring],
    ["golden-meadow-cottage", scatterGrass],
    ["emberlit-caldera", kindleFlame],
    ["abandoned-arcane-foundry", imprintRunes],
    ["moonfen-under-a-silver-crescent", releaseFirefly],
    ["violet-astral-observatory", traceConstellation],
    ["aurora-reflections", glideAurora],
    ["sunlit-floating-gardens", scatterPetals]
]);

export function previewPlaymat(host, key, x, y, useCenter) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
    const point = useCenter ? { x: host.clientWidth / 2, y: host.clientHeight / 2 } : { x, y };
    playmatEffects.get(key)?.(host, point);
}

function animateAt(host, point, width, height, duration, paint) {
    const canvas = document.createElement("canvas");
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const ctx = canvas.getContext("2d");
    if (!ctx) { return; }
    canvas.className = "playmat-effect";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    canvas.style.left = point.x + "px";
    canvas.style.top = point.y + "px";
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.translate(width / 2, height / 2);

    // Keep effects in click order beneath the card canvas.
    const effects = host.querySelectorAll(".playmat-effect");
    const latest = effects[effects.length - 1];
    if (latest) { latest.after(canvas); }
    else { host.prepend(canvas); }
    if (effects.length >= 6) { effects[0].remove(); }

    const start = performance.now();
    function draw(now) {
        // The browser's frame timestamp can predate a click handled in the same frame.
        const elapsed = Math.max(0, now - start);
        if (!canvas.isConnected || elapsed >= duration) {
            canvas.remove();
            return;
        }
        ctx.clearRect(-width / 2, -height / 2, width, height);
        paint(ctx, elapsed);
        requestAnimationFrame(draw);
    }
    draw(start);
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

function gustDirection(host, point) {
    if (point.x < 100 || host.clientWidth - point.x < 100) {
        return point.x < host.clientWidth / 2 ? 1 : -1;
    }
    return Math.random() < 0.5 ? -1 : 1;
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

function glideAurora(host, point) {
    const hues = [146, 172, 192, 267, 310];
    const hue = hues[Math.floor(Math.random() * hues.length)];
    const phase = Math.random() * Math.PI * 2;
    const direction = gustDirection(host, point);
    const duration = 3600;
    animateAt(host, point, 240, 106, duration, (ctx, elapsed) => {
        const time = elapsed / duration;
        const unfurl = Math.min(1, elapsed / 600);
        const drift = 86 * time;
        const lift = 15 * time + 6 * (Math.sin(phase + time * 5) - Math.sin(phase));
        ctx.save();
        ctx.translate(direction * drift, -lift);
        ctx.scale(direction, 1);
        ctx.globalAlpha = Math.min(1, (duration - elapsed) / 1050);

        // Overlapping rays form a curtain with a bright folded hem and a feathered top.
        const width = 7 + 44 * unfurl;
        const rays = 36;
        for (let i = 0; i < rays; i++) {
            const u = (i + 0.5) / rays;
            const taper = Math.sin(Math.PI * u);
            const fold = Math.sin(u * 8 + phase - time * 6);
            const x = (u - 0.65) * width;
            const y = taper * fold * (1.5 + 4.5 * unfurl);
            const height = (5 + 13 * unfurl) * taper * (0.8 + 0.2 * fold);
            const crest = x - height * 0.28;
            const light = ctx.createLinearGradient(0, y, 0, y - height);
            light.addColorStop(0, `hsla(${hue}, 95%, 85%, ${0.85 * taper})`);
            light.addColorStop(0.22, `hsla(${hue}, 95%, 64%, ${0.65 * taper})`);
            light.addColorStop(1, `hsla(${hue + 13}, 92%, 68%, 0)`);
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + width / rays + 0.5, y);
            ctx.lineTo(crest + width / rays + 1, y - height);
            ctx.lineTo(crest, y - height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    });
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
