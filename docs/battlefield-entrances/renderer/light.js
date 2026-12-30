export function arcRandom(seed) {
    let s = seed | 0;
    return function () {
        s = Math.imul(1664525, s) + 1013904223 >>> 0;
        return s / 4294967296;
    };
}

function sat(x) {
    return Math.min(1, Math.max(x, 0));
}

function ease(x) {
    let p = sat(x);
    return p * p * (3 - 2 * p);
}

export function glow(c, x, y, r, col, str = 1, inner = .24) {
    if (r <= 0 || str <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(.21, col + Math.floor(inner * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, col + '00');
    const a = c.globalAlpha;
    c.globalAlpha = a * sat(str);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalAlpha = a;
}

function star(c, x, y, w, h, tilt, color) {
    if (w <= .01) return;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(w, h);
    c.beginPath();
    c.moveTo(0, -1);
    c.quadraticCurveTo(.048, -.045, 1, 0);
    c.quadraticCurveTo(.048, .045, 0, 1);
    c.quadraticCurveTo(-.048, .045, -1, 0);
    c.quadraticCurveTo(-.048, -.045, 0, -1);
    c.fillStyle = color;
    c.fill();
    c.restore();
}

function atBorder(angle) {
    let x = Math.cos(angle),
        y = Math.sin(angle),
        k = Math.min(74 / Math.abs(x), 104 / Math.abs(y));
    return {
        x: k * x,
        y: k * y,
        dx: x,
        dy: y
    };
}

export function shootingStars(ctx, phase, commander, seed) {
    if (phase < 0 || phase >= 1) return;
    const count = commander ? 9 : 5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < count; i++) {
        const random = arcRandom(seed + 37199 + i * 7919);
        const lane = (Math.floor(i / 2) + .15 + .7 * random()) / Math.ceil(count / 2);
        const top = i % 2 === 0;
        const rimX = top ? -68 + 136 * lane : -79;
        const rimY = top ? -109 : 96 - 188 * lane;
        const angle = .48 + random() * .22;
        const distance = (commander ? 145 : 112) + 24 * random();
        const flight = .23 + .06 * random();
        const age = (phase - .53 * i / (count - 1)) / flight;
        const gold = commander && i === count - 1;
        const size = gold ? 6.2 : 2.8 + 1.8 * random();
        const color = gold ? '#ffc86a' : '#7bbaff';
        const core = gold ? '#fff4cc' : '#e3f6ff';
        if (age <= 0 || (age - 1) * flight >= .18) continue;

        ctx.save();
        ctx.translate(rimX, rimY);
        ctx.rotate(angle);
        if (age < 1) {
            const head = -distance * (1 - age);
            const length = Math.min(distance * age, size * 17);
            const tail = head - length;
            ctx.globalAlpha = ease(age / .12);
            const trail = ctx.createLinearGradient(tail, 0, head, 0);
            trail.addColorStop(0, color + '00');
            trail.addColorStop(.7, color + '9a');
            trail.addColorStop(1, core);
            ctx.fillStyle = trail;
            ctx.beginPath();
            ctx.moveTo(tail, 0);
            ctx.lineTo(head, -size * .45);
            ctx.lineTo(head, size * .45);
            ctx.fill();
            glow(ctx, head, 0, size * 4.8, color, .85);
            star(ctx, head, 0, size * 1.3, size * 1.8, -angle + .14, core);
        } else {
            const fade = sat(1 - (age - 1) * flight / .18);
            ctx.globalAlpha = fade;
            glow(ctx, 0, 0, size * 5, color, fade);
            star(ctx, 0, 0, size * 2.1 * fade, size * 3 * fade, -angle + .14, core);
            for (let mote = 0; mote < 5; mote++) {
                const direction = 2.35 + 1.65 * random();
                const drift = (1 - fade) * (10 + random() * 18);
                star(ctx, Math.cos(direction) * drift, Math.sin(direction) * drift,
                    1.3 * fade, 2.2 * fade, -angle, core);
            }
        }
        ctx.restore();
    }
    ctx.restore();
}

export function stormcall(c, t, big, seed) {
    if (t < 0 || t >= 1) return;
    const count = big ? 12 : 8,
        TAU = Math.PI * 2;
    const power = big ? 1 : .66,
        linger = ease((1 - t) / .45),
        spread = ease((t + .006) / .085);
    const rand = arcRandom(seed + 27501);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = spread * linger;
    for (let j = 0; j < 34; j++) {
        const p = atBorder(j * TAU / 34);
        glow(c, p.x, p.y, 60 * power, '#5018fc', .38 * (.7 + .3 * Math.sin(t * 14 + j * 1.7)));
    }
    // Fractal splintering, with a distinct, short-lived branch structure per discharge.
    function fork(x, y, X, Y, n, rough, rng, path) {
        if (n <= 0) {
            path.lineTo(X, Y);
            return;
        }
        const mx = (x + X) / 2 + (rng() - .5) * rough,
            my = (y + Y) / 2 + (rng() - .5) * rough;
        fork(x, y, mx, my, n - 1, rough * .53, rng, path);
        fork(mx, my, X, Y, n - 1, rough * .53, rng, path);
    }
    function stroke(path, w, col, alpha) {
        c.lineWidth = w;
        c.strokeStyle = col;
        c.globalAlpha = sat(alpha);
        c.stroke(path);
    }
    for (let i = 0; i < count * 2; i++) {
        const n = i % count,
            late = i >= count;
        const a = TAU * (n + .05 + rand() * .62 + (late ? .46 : 0)) / count;
        const {
                x,
                y,
                dx,
                dy
            } = atBorder(a),
            born = (late ? .34 : .006) + rand() * (late ? .23 : .18);
        const life = (late ? .28 : .34) + rand() * .19,
            age = (t - born) / life;
        const rng = arcRandom((seed ^ 8721) + 77771 * i + 489027);
        if (age < 0 || age >= 1) continue;
        const alpha = ease((1 - age) / .58) * ease((1 - t) / .18) * (.87 + .13 * Math.cos(24 * age + i));
        const l = power * (.72 + .25 * rng()) * (late ? .81 : 1);
        const extent = Math.min(136 / (Math.abs(dx) + .04), 99 / (Math.abs(dy) + .048));
        const dist = extent * l,
            tilt = (rng() - .5) * .58;
        const xEnd = x + (dx - dy * tilt) * dist,
            yEnd = y + (dy + dx * tilt) * dist;
        const path = new Path2D(),
            twigs = new Path2D();
        path.moveTo(x, y);
        let u = x,
            v = y;
        const f = 4.5 * sat(age / .15);
        const thick = (1.7 + rng()) * (big ? 1 : .83) * (late ? .78 : 1);
        const col = i % 3 === 1 ? '#325ffe' : '#7f2bff',
            core = i % 3 === 1 ? '#8ac3ff' : '#b77aff';
        for (let k = 1; k <= 5; k++) {
            let q = Math.min(k / 5, f / 4.5),
                b = (k === 5 ? 0 : (rng() - .5) * .32 * dist) + Math.sin(age * 11 + i * 2 + k) * 2.3 * power;
            let tx = x + (xEnd - x) * q + b * dy,
                ty = y + (yEnd - y) * q - b * dx;
            fork(u, v, tx, ty, 3, dist * .155, rng, path);
            const len = (.1 + rng() * .32) * dist,
                side = (k % 2 === 0 ? -1 : 1) * (.35 + .5 * rng());
            const bx = u + (dx - dy * side) * len,
                by = v + (dy + dx * side) * len;
            twigs.moveTo(u, v);
            fork(u, v, bx, by, 4, dist * .197, rng, twigs);
            u = tx;
            v = ty;
            if (q >= f / 4.5) break;
        }
        c.globalAlpha = alpha;
        glow(c, x, y, 48 * power, col, .98);
        glow(c, (u + 2 * x) / 3, (v + 2 * y) / 3, 56 * power, col, .56);
        stroke(twigs, 3.7, col, alpha * .23);
        stroke(twigs, .72, core, alpha * .88);
        stroke(path, thick * 7, col, alpha * .105);
        stroke(path, thick * 3.1, col, alpha * .265);
        stroke(path, thick * 1.46, core, alpha * .58);
        stroke(path, thick * .69, '#f4faff', alpha * .97);
        c.globalAlpha = alpha;
        glow(c, u, v, 18 * power, col, .7);
        glow(c, x, y, 15, '#c4aeff', .83);
        star(c, x, y, 3 + 11 * power, 5 + 15 * power, a, '#edf9ff');
        if (n % 2 == 0) {
            star(c, u, v, 4 * power, 9 * power, a, '#dbeaff');
        }
    }
    for (let j = 0; j < (big ? 109 : 56); j++) {
        const a = TAU * rand(),
            p = atBorder(a),
            v = rand(),
            u = (t - rand() * .48) / (.22 + .37 * rand()),
            size = .5 + rand() ** 2 * 2.2;
        if (u <= 0 || u >= 1) continue;
        const dist = (1 - (1 - u) ** 2) * power * (5 + v * 104);
        const x = p.x + dist * p.dx,
            y = p.y + dist * p.dy + u * u * 15;
        c.globalAlpha = Math.sin(Math.PI * u) * linger;
        glow(c, x, y, 8 * size, '#5a2aff', .8);
        star(c, x, y, size, size * (3.4 - 2 * u), a + 1.57, '#e1eaff');
    }
    c.restore();
}

export function prism(c, t, big, seed) {
    if (t < 0 || t >= 1) return;
    const tau = Math.PI * 2,
        k = big ? 1 : .68,
        sweep = ease(t / .32),
        glint = ease(t / .115) * ease((1 - t) / .54);
    const rand = arcRandom(seed + 34068);
    c.save();
    c.globalCompositeOperation = 'lighter';
    const tint = (a, s, l, v) => 'hsla(' + (a * 360 / tau + 245 + 96 * t) + ',' + s + '%,' + l + '%,' + sat(v) + ')';
    // A continuous spectrum around the rim, split into feathered fans of light.
    for (let j = 0; j < 104; j++) {
        const a = tau * j / 104,
            {
                x,
                y,
                dx,
                dy
            } = atBorder(a);
        const lx = x + dx * 8,
            ly = y + dy * 8,
            r = (54 + 37 * sweep) * k;
        const g = c.createRadialGradient(lx, ly, 0, lx, ly, r);
        g.addColorStop(0, tint(a, 100, 54, .23));
        g.addColorStop(.42, tint(a, 100, 50, .069));
        g.addColorStop(1, tint(a, 100, 48, 0));
        c.fillStyle = g;
        c.globalAlpha = glint;
        c.fillRect(lx - r, ly - r, 2 * r, 2 * r);
    }
    for (let j = 0; j < 226; j++) {
        const a = tau * (j + rand() * .96) / 226 + .16 * t,
            width = (j % 3 ? 1.2 : 3) + rand() ** 3 * 11.7;
        const base = (j % 4 === 1 ? .19 : .05) + rand() * .14,
            r = rand(),
            width2 = .69 + rand() * .22;
        const {
            x,
            y,
            dx,
            dy
        } = atBorder(a);
        const beamMax = Math.min(162 / Math.abs(dx), 114 / Math.abs(dy));
        let len = (.2 + .82 * r) * beamMax * k * (.2 + .8 * ease((t - r * .073) / .22)) * (.85 + Math.sin(j * 2 + 6 * t) * .15);
        const X = x + dx * len,
            Y = y + dy * len,
            alpha = base * glint * (.73 + .26 * Math.sin(11 * t + 5 * a + 3 * j));
        const g = c.createLinearGradient(x, y, X, Y);
        g.addColorStop(0, tint(a, 92, 76, 1));
        g.addColorStop(.23, tint(a, 100, 59, .85));
        g.addColorStop(.71, tint(a, 100, 56, .36));
        g.addColorStop(1, tint(a, 100, 49, 0));
        c.globalAlpha = alpha;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x - 6 * dx + dy * width * width2, y - 6 * dy - dx * width * width2);
        c.lineTo(X + dy * width * 1.75, Y - dx * width * 1.75);
        c.lineTo(X - dy * width * 1.75, Y + dx * width * 1.75);
        c.lineTo(x - 6 * dx - dy * width * width2, y - 6 * dy + dx * width * width2);
        c.fill();
    }
    const rim = c.createConicGradient(0, 0, 0);
    for (let j = 0; j <= 14; j++) rim.addColorStop(j / 14, tint(tau * j / 14, 93, 78, 1));
    for (let j = 0; j < 3; j++) {
        const u = (t - j * .112) / .53;
        if (u < 0 || u >= 1) continue;
        const d = (1 - (1 - u) ** 2) * (69 - j * 13) * k;
        c.globalAlpha = .72 * (1 - u) ** 1.7;
        c.strokeStyle = rim;
        c.lineWidth = 2.6 - j * .63;
        c.beginPath();
        c.roundRect(-75 - d, -105 - d, 150 + d * 2, 210 + d * 2, 9 + d * 1.7);
        c.stroke();
    }
    c.strokeStyle = '#fff6fd';
    c.lineWidth = 4;
    c.globalAlpha = glint;
    c.beginPath();
    c.roundRect(-75, -105, 150, 210, 9);
    c.stroke();
    for (let j = 0; j < (big ? 158 : 84); j++) {
        const a = rand() * tau,
            u = (t - rand() * .54) / (.34 + .3 * rand()),
            v = rand(),
            sz = rand(),
            tilt = (rand() - .5) * .72;
        if (u < 0 || u >= 1) continue;
        const p = atBorder(a),
            d = (.17 + .89 * v) * Math.min(148 / Math.abs(p.dx), 99 / Math.abs(p.dy)) * k * (1 - (1 - u) ** 2.5);
        const x = p.x + d * p.dx,
            y = p.y + d * p.dy - 10 * u;
        const size = (.65 + (j % 5 ? 2 : 9) * sz * sz) * Math.sin(Math.PI * u);
        c.globalAlpha = ease((1 - t) / .29) * Math.sin(Math.PI * u);
        let g = c.createRadialGradient(x, y, 0, x, y, size * 5);
        g.addColorStop(0, tint(a, 100, 89, .98));
        g.addColorStop(.2, tint(a, 100, 64, .45));
        g.addColorStop(1, tint(a, 100, 50, 0));
        c.fillStyle = g;
        c.fillRect(x - size * 5, y - size * 5, 10 * size, 10 * size);
        star(c, x, y, size, size * 1.68, tilt + u * .34, '#fffefa');
        if (j % 5 === 0) star(c, x, y, size * .6, size * .66, tilt + u * .34 + Math.PI / 4, '#ffffff');
    }
    c.restore();
}
