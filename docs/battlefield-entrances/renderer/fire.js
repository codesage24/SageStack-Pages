// Keep the reusable noise field and scratch canvas scoped to this renderer.
export function createFireEffects() {
    const tau = Math.PI * 2;
    const sat = v => Math.min(1, Math.max(0, v));
    function ramp(x) {
        x = sat(x);
        return x * x * (3 - 2 * x);
    }
    function stream(state) {
        return () => ((state = Math.imul(state, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
    }
    // Seamless turbulence texture shared by the two materials.
    function turbulence() {
        const a = new Float32Array(512 * 512),
            rnd = stream(43529);
        const row = new Float32Array(512),
            tiled = new Float32Array(256 * 512),
            blend = new Float32Array(64);
        for (let step = 64, weight = .72; step >= 2; step /= 2, weight *= .57) {
            const n = 512 / step;
            for (let x = 0; x < step; x++) blend[x] = ramp(x / step);
            let k = 0;
            for (let y = 0; y < n; y++) {
                for (let x = 0; x < n; x++) row[x] = (rnd() * 2 - 1) * weight;
                row[n] = row[0];
                for (let x = 0; x < n; x++) {
                    const left = row[x],
                        delta = row[x + 1] - left;
                    for (let i = 0; i < step; i++) tiled[k++] = left + blend[i] * delta;
                }
            }
            for (let y = 0; y < 512; y++) {
                const start = (y / step | 0) * 512,
                    end = start + 512 & n * 512 - 1,
                    f = blend[y & step - 1];
                for (let x = 0; x < 512; x++) a[y * 512 + x] += tiled[start + x] * (1 - f) + tiled[end + x] * f;
            }
        }
        return a;
    }
    function palette(stops) {
        const result = new Uint32Array(1024);
        for (let i = 0, j = 1; i < 1024; i++) {
            const x = i / 1023;
            while (x > stops[j][0]) j++;
            const a = stops[j - 1],
                b = stops[j],
                f = (x - a[0]) / (b[0] - a[0]);
            for (let c = 1; c <= 4; c++) result[i] |= Math.round(a[c] + (b[c] - a[c]) * f) << 8 * c - 8;
        }
        return result;
    }
    const ember = palette([[0, 64, 1, 1, 0], [.13, 150, 15, 2, 86], [.25, 232, 29, 4, 180], [.30, 255, 39, 5, 235], [.39, 255, 83, 9, 247], [.45, 255, 51, 5, 241], [.52, 255, 108, 6, 255], [.68, 255, 174, 17, 255], [.85, 255, 210, 43, 255], [1, 255, 247, 155, 255]]);
    const dust = palette([[0, 112, 94, 93, 0], [.13, 59, 40, 33, 90], [.3, 121, 73, 34, 174], [.48, 235, 138, 40, 211], [.64, 255, 202, 80, 255], [.83, 255, 244, 184, 255], [1, 255, 255, 252, 255]]);
    let field, plate, surface, frame, pix;
    const W = 304,
        H = 328;
    function plasma(ctx, t, big, seed, fire) {
        if (!field) {
            field = turbulence();
            plate = document.createElement('canvas');
            plate.width = W;
            plate.height = H;
            surface = plate.getContext('2d');
            frame = surface.createImageData(W, H);
            pix = new Uint32Array(frame.data.buffer);
        }
        const pal = fire ? ember : dust,
            rnd = stream(seed ^ 0x104bca),
            ix = rnd() * 512,
            iy = rnd() * 512;
        const on = ramp(t / .18),
            off = ramp((t - .48) / .48),
            grow = 1 - (1 - t) ** 4;
        const scale = big ? 1 : .61,
            fall = 1 / Math.max(.12, scale * ((fire ? on : grow) * .9 + .1));
        const heat = fire ? 1.12 - .2 * (1 - on) - 1.7 * off : 1.54 - 1.90 * t;
        const speed = fire ? big ? 218 : 142 : 0;
        const step = fire ? 1 : 1.75 - .9 * grow;
        const a = ix + 16 * t,
            b = iy + t * speed,
            c = iy - t * speed * .67,
            n = field;
        const fade = fire ? ramp((t - .58) / .42) * 75 : 0;
        let k = 0;
        for (let j = 0; j < H; j++) {
            const y = j * 1.25 - 205;
            const sy = y + fade;
            const fy = (y * .85 * step + b & 511) << 9,
                fy2 = (y * 1.47 + c & 511) << 9;
            const edgeY = Math.max(0, Math.abs(sy) - 97),
                dy = edgeY / (fire ? sy < 0 ? 91 : 47 : 93);
            const trimY = y < -146 ? (-y - 146) / 77 : y > 159 ? (y - 159) / 53 : 0;
            const wing = fire ? 1.63 + .14 * Math.max(0, -sy / 200) : 1.49;
            for (let i = 0; i < W; i++, k++) {
                const x = i * 1.25 - 190,
                    ax = Math.abs(x);
                if (ax < 70 && y > -100 && y < 100) {
                    pix[k] = 0;
                    continue;
                }
                const dx = Math.max(0, ax - 67) / (fire ? 77 : 120);
                let d = Math.sqrt(dx * dx + dy * dy) * fall;
                if (d > 2.23) {
                    pix[k] = 0;
                    continue;
                }
                const wx = n[fy + (a + x * 1.46 * step & 511)];
                const wy = n[fy2 + (a + 130 + x * 2.07 & 511)];
                const u = ix + x * step * wing + 17 * wx + 4 * wy;
                const v = b + y * step * (fire ? .525 : 1.44) + 8 * wy + 4 * wx;
                const flow = n[(u + 351 & 511) + ((v + 182 & 511) << 9)];
                const fine = n[(u * 2.75 + flow * 27 & 511) + ((v * 2.89 + 245 & 511) << 9)];
                const curl = n[(u * 1.9 + flow * 22 + 175 & 511) + ((v * 1.44 + ix + 35 & 511) << 9)];
                const f = flow * .86 + wx * .21 + fine * .22 + curl * .47;
                let z = heat - d * 1.28 + (fire ? f * 1.22 / (.76 + Math.abs(f) * .68) * Math.min(1, .4 + 1.15 * d) : f * .9);
                if (fire && y < -107) z -= (y + 107) * (wy * .19 + fine * .27 + wx * .95 - .23) / 62;
                if (fire) z = .75 * z + .092 + .167 * Math.max(0, 1 - Math.abs(f - .23) * 12) + .12 * Math.max(0, 1 - Math.abs(f + .03) * 14);
                const trim = trimY + (ax > 142 ? (ax - 142) / 48 : 0);
                z -= trim * trim * 1.92;
                if (y < -185) z -= (-y - 185) * .05;
                pix[k] = z <= 0 ? 0 : pal[z >= 1 ? 1023 : z * 1023 | 0];
            }
        }
        surface.putImageData(frame, 0, 0);
        ctx.drawImage(plate, -190, -205, 380, 410);
    }
    function flare(ctx, x, y, rx, ry, rgb, alpha) {
        if (alpha <= 0) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
        g.addColorStop(.32, 'rgba(' + rgb + ',' + alpha * .51 + ')');
        g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    }
    function streak(ctx, x, y, dx, dy, w, col) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(dy, dx));
        const L = Math.hypot(dx, dy);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-L, 0);
        ctx.lineTo(-w, w);
        ctx.lineTo(0, 0);
        ctx.lineTo(-w, -w);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    function kindle(ctx, t, big, seed) {
        const rand = stream(93992 ^ seed),
            reach = big ? 1 : .62;
        const force = ramp(t / .1) * ramp((.9 - t) / .43),
            heat = ramp(t / .14) * ramp((.86 - t) / .29);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let side = -1; side <= 1; side += 2) {
            flare(ctx, side * 76, -8, 112 * reach, 183, '248,47,5', force * .6);
            flare(ctx, 0, side * 101, 162, 100 * reach, '232,39,8', force * .63);
        }
        ctx.restore();
        plasma(ctx, t, big, seed, true);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) {
            const angle = (i + rand()) * tau / 26,
                sx = Math.cos(angle),
                sy = Math.sin(angle);
            const edge = Math.min(74 / Math.abs(sx), 103 / Math.abs(sy));
            const p = heat * (.52 + .25 * Math.sin(t * 36 + i * 21 + rand() * 3));
            flare(ctx, sx * (edge + 2), sy * (edge + 2), 47 * reach, 56 * reach, '255,83,3', p * .56);
        }
        for (let i = 0; i < (big ? 220 : 100); i++) {
            const side = rand() > .5 ? 1 : -1,
                wall = rand() > .4;
            const sx = wall ? side * 71 : rand() * 145 - 72,
                sy = wall ? rand() * 208 - 104 : side * 102;
            const start = rand() * .65,
                life = .17 + rand() * .32;
            const v = (t - start) / life;
            const drift = rand() * 30 - 15,
                length = rand(),
                steam = rand(),
                size = rand() ** 2 * 1.6 + .35;
            if (v < 0 || v > 1) continue;
            const dx = wall ? side * (26 + length * 95) * reach : drift * 2.2;
            const dy = (wall ? -125 * steam : side * (41 + steam * 55)) * reach;
            const u = 1 - (1 - v) ** 2;
            const x = sx + dx * u + drift * Math.sin(v * 5) * v;
            const y = sy + dy * v - 61 * v * v;
            const light = ramp((1 - v) * 2.7) * ramp(v * 9) * ramp((1 - t) * 5) * ramp((205 - Math.abs(y)) / 25) * ramp((214 - Math.abs(x)) / 25);
            if (light < .01) continue;
            ctx.globalAlpha = light;
            if (size > .99) flare(ctx, x, y, 7 * size, 7 * size, '255,56,0', .56);
            streak(ctx, x, y, .063 * (2 * (1 - v) * dx + 5 * drift * Math.cos(v * 5) * v), .063 * (dy - 122 * v), size * .78, '#ff9616');
            streak(ctx, x, y, .025 * dx * (1 - v), .026 * (dy - 122 * v), size * .42, '#fff392');
        }
    }
    function detonate(ctx, t, big, seed) {
        const rand = stream(seed ^ 339578),
            reach = big ? 1 : .63;
        const hit = ramp(t / .044) * ramp((.83 - t) / .45),
            u = 1 - (1 - t) ** 4;
        const r = 86 + u * 111 * reach;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        flare(ctx, 0, 0, 233, 218, '255,157,35', hit * .78);
        // Pressure front is faster than the ejected material.
        ctx.scale(1.065, .997);
        for (let j = 0; j < 3; j++) {
            const R = r - j * 7;
            const glow = ctx.createRadialGradient(0, 0, R - 35, 0, 0, R + 13);
            glow.addColorStop(0, '#f7851b00');
            glow.addColorStop(.6, '#ffaf3b21');
            glow.addColorStop(.72, '#ffd578ac');
            glow.addColorStop(.77, '#ffa92453');
            glow.addColorStop(1, '#ffa24500');
            ctx.globalAlpha = hit * (j === 0 ? .91 : .21);
            ctx.fillStyle = glow;
            ctx.fillRect(-R - 13, -R - 13, R * 2 + 26, R * 2 + 26);
        }
        for (let j = 0; j < 22; j++) {
            const a = rand() * tau,
                delta = .15 + rand() * .93,
                rr = r + rand() * 9 - 4;
            ctx.globalAlpha = hit * (.15 + rand() * .45);
            ctx.lineWidth = rand() * 1.5 + .4;
            ctx.beginPath();
            ctx.arc(0, 0, rr, a, a + delta);
            ctx.strokeStyle = '#ffe387';
            ctx.stroke();
        }
        ctx.restore();
        plasma(ctx, t, big, seed, false);
        const power = hit * ramp((.73 - t) / .42);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 8; i++) {
            const a = i * tau / 8,
                sx = Math.cos(a),
                sy = Math.sin(a),
                d = Math.min(75 / Math.abs(sx), 105 / Math.abs(sy));
            flare(ctx, d * sx, d * sy, 96 * reach, 95 * reach, '255,141,22', power * .67);
        }
        for (let i = 0; i < (big ? 140 : 84); i++) {
            const a = tau * rand(),
                sx = Math.cos(a),
                sy = Math.sin(a),
                d = Math.min(75 / Math.abs(sx), 105 / Math.abs(sy));
            const v = sat((t - .11 * rand()) / (.42 + rand() * .31));
            const L = (192 - d) * reach * (.32 + rand() * .82),
                w = rand() ** 3 * 8 + .27;
            const tip = d + L * (1 - (1 - v) ** 3),
                base = d - 11 + (tip - d) * v * v;
            ctx.globalAlpha = power * rand() * (1 - v * v);
            streak(ctx, sx * tip, sy * tip, sx * (tip - base), sy * (tip - base), w, '#ffd475');
            ctx.globalAlpha *= .64;
            streak(ctx, sx * tip, sy * tip, sx * (tip - base), sy * (tip - base), w * .22, '#ffffce');
        }
        ctx.restore();
        for (let i = 0; i < (big ? 242 : 130); i++) {
            const a = (i + .7 * rand()) / (big ? 242 : 130) * tau,
                sx = Math.cos(a),
                sy = Math.sin(a);
            const edge = Math.min(73 / Math.abs(sx), 103 / Math.abs(sy));
            const start = rand() * .17,
                life = .33 + rand() * .59;
            const v = (t - start) / life;
            const pop = rand(),
                scatter = rand(),
                width = rand() ** 3,
                spin = rand() * 12,
                grav = rand() * 78;
            if (v < 0 || v > 1) continue;
            const speed = (217 - edge) * (.26 + pop * .95) * reach;
            const l = edge + speed * (1 - (1 - v) ** 2.75);
            const x = l * sx + 12 * (scatter - .5) * v,
                y = l * sy + grav * v * v;
            const strength = ramp((1 - v) * 2.3) * ramp(v * 12) * ramp((1 - t) * 4) * ramp((208 - Math.abs(y)) / 25) * ramp((220 - Math.abs(x)) / 20);
            if (strength < .01) continue;
            ctx.globalAlpha = strength;
            if (i % 6 === 0) {
                const w = (1.6 + width * 6) * (.4 + .66 * strength);
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(a + spin * v);
                ctx.scale(w, w * .8);
                ctx.beginPath();
                ctx.moveTo(-1, .04);
                ctx.lineTo(-.42, -.9);
                ctx.lineTo(.17, -.69);
                ctx.lineTo(1, .04);
                ctx.lineTo(.52, .63);
                ctx.lineTo(-.56, 1.1);
                ctx.closePath();
                ctx.fillStyle = '#281d22';
                ctx.fill();
                ctx.strokeStyle = '#eb973e';
                ctx.lineWidth = .12;
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-1, .04);
                ctx.lineTo(-.42, -.9);
                ctx.lineTo(.17, -.69);
                ctx.lineTo(.04, .02);
                ctx.closePath();
                ctx.fillStyle = '#ffc068';
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(.04, .02);
                ctx.lineTo(.17, -.69);
                ctx.lineTo(1, .04);
                ctx.lineTo(.52, .63);
                ctx.closePath();
                ctx.fillStyle = '#98582d';
                ctx.fill();
                ctx.restore();
            } else {
                const w = .52 + width * 1.65;
                const tail = speed * (.049 + scatter * .27) * (1 - v) ** 2;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                if (w > .95) flare(ctx, x, y, w * 4.4, w * 4.4, '255,133,8', .76);
                streak(ctx, x, y, sx * tail, sy * tail + grav * v * .08, w, '#ffb533');
                streak(ctx, x, y, sx * tail * .81, sy * tail * .81 + grav * v * .066, w * .59, '#ffffde');
                ctx.restore();
            }
        }
    }
    function render(ctx, t, big, seed, fire) {
        if (t <= 0 || t >= 1) return;
        ctx.save();
        ctx.globalAlpha = ramp(t / .02) * ramp((1 - t) / .09);
        if (fire) kindle(ctx, t, big, seed);
        else detonate(ctx, t, big, seed);
        ctx.restore();
    }
    return {
        detonation(ctx, t, big, seed) {
            render(ctx, t, big, seed, false);
        },
        wildfire(ctx, t, big, seed) {
            render(ctx, t, big, seed, true);
        }
    };
}
