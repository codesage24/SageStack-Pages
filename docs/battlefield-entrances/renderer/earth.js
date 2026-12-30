export function earthshatter(ctx, t, big, seed) {
    if (t < 0 || t >= 1) return;
    let key = seed ^ 432525;
    const c = ctx,
        tau = Math.PI * 2,
        sin = Math.sin,
        cos = Math.cos;
    const rand = () => (key = Math.imul(key, 1664525) + 1013904223 >>> 0) / 4294967296;
    const clamp = x => Math.min(1, Math.max(0, x));
    const sm = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
    const k = big ? 1 : .65,
        impact = 1 - (1 - clamp(t / .16)) ** 4,
        alpha = c.globalAlpha * sm((1 - t) / .3);
    const rx = 72 + 62 * k * impact,
        ry = 104 + 47 * k * impact;
    const polar = (a, r) => [rx * r * cos(a), ry * r * sin(a)];
    const pick = a => a[Math.floor(rand() * a.length)];
    const mix = (a, b, r) => [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
    const mark = (pts, color, width = 0) => {
        c.beginPath();
        c.moveTo(...pts[0]);
        for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
        if (width) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.stroke();
        } else {
            c.closePath();
            c.fillStyle = color;
            c.fill();
        }
    };
    const glow = (x, y, r, color) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(.51, color.slice(0, 7) + "45");
        g.addColorStop(1, color.slice(0, 7) + "00");
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    const n = 36,
        pit = [],
        bed = [],
        edge = [],
        rim = [];
    const f = rand() * tau;
    for (let i = 0; i < n; i++) {
        const a = (i + rand() * .53) * tau / n;
        const w = (sin(5 * a + f) * .03 + sin(11 * a) * .025 + rand() * .089) * k;
        pit.push(polar(a + .03, .97 - k * .37 + w));
        bed.push(polar(a - .01, .95 - k * (.15 + rand() * .09) + w));
        edge.push(polar(a + .03, 1 - k * (.1 + rand() * .06) + w));
        rim.push(polar(a - .015, 1 - k * .065 + rand() * .07 + w));
    }
    c.save();
    c.lineJoin = "round";
    c.globalAlpha = alpha * sm(t / .07);
    mark(rim, "#070509");
    for (let i = 0; i < n; i++) {
        const a = (i + .4) * tau / n;
        const len = (i % 3 ? .1 + rand() * .27 : .43 + rand() * .24) * k;
        const reach = 1 - (1 - clamp((t - .012) / (.07 + len * .25))) ** 4;
        const points = [edge[i]];
        let [x, y] = rim[i];
        for (let j = 0; j < 6; j++) {
            const d = reach * len * (.68 + rand() * .6) / 6;
            const b = a + rand() * 1.66 - .83;
            x += 121 * cos(b) * d;
            y += 73 * sin(b) * d;
            points.push([x, y]);
        }
        const fork = points[2];
        const tip = [fork[0] + reach * len * 64 * cos(a + 1), fork[1] + reach * len * 50 * sin(a + 1)];
        const joint = mix(fork, tip, .55);
        joint[1] += rand() * 8 - 4;
        mark([fork, joint, tip], "#100e13", 1.4);
        const w = 2.5 + len * 8;
        for (let j = 0; j < 6; j++) {
            const p = points[j],
                q = points[j + 1],
                l = w * (6 - j) / 7;
            const o = [p[0] - sin(a) * l, p[1] + cos(a) * l];
            const z = [q[0] - sin(a) * l * .8, q[1] + cos(a) * l * .8];
            mark([o, z], "#c3a78194", 1.2 * (1 - j / 6) + .32);
            mark([p, o, z, q], "#08070c");
            mark([p, q], "#0e090d", .94);
            if (j < 3) mark([p, mix(p, q, .78)], "#b6632a", 1.3 - j * .4);
        }
    }
    const slab = ["#67625b", "#454248", "#514e50", "#817267", "#92806c", "#6e5e53", "#615854"];
    const cliff = ["#533823", "#332124", "#4b3226", "#57392b", "#76503c"];
    for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const A = pit[i],
            B = pit[j],
            C = bed[j],
            D = bed[i],
            E = edge[i],
            F = edge[j],
            G = rim[j],
            H = rim[i];
        const rock = pick(slab),
            top = pick(["#efcf99", "#ba986b", "#deb382", "#f9bc67"]);
        const r = mix(E, F, .22 + rand() * .6);
        mark([A, D, C, B], "#1d1515");
        mark([A, D, mix(D, C, .24)], "#261619");
        mark([D, C, F, E], pick(cliff));
        mark([D, C, r], pick(cliff));
        mark([D, r, E], "#1f151455");
        mark([D, E], "#221212", 2.7);
        mark([E, F, G, H], rock);
        mark([r, G, H], "#ffdeb431");
        mark([E, H, G], "#201b1d", 1.5);
        mark([E, F], top, 1.8);
        mark([r, mix(r, H, .7)], "#372a22", .9);
        mark([D, mix(C, D, .2)], "#ee8837", .9);
        const punch = mix(C, D, .5);
        c.globalAlpha = alpha * (1 - sm((t - .01) / .68)) * .7;
        glow(punch[0], punch[1], 29 * k, "#ff8122a0");
        c.globalAlpha = alpha * sm(t / .07);
    }
    for (let i = 0; i < 52; i++) {
        const a = rand() * tau,
            d = rand() * .28;
        const [x, y] = polar(a, .87 + k * d * (1 - (1 - t) ** 6));
        c.globalAlpha = alpha * (1 - sm((t - .06) / .67)) * (.35 + .56 * rand());
        glow(x, y - t * (13 + rand() * 24), k * (17 + 27 * rand()) * (.45 + t * 1.7), pick(["#d99f62ac", "#bb85588d", "#947856b2"]));
    }
    for (let i = 0; i < (big ? 116 : 75); i++) {
        const a = rand() * tau;
        const p = clamp((t - rand() * .064) / (.48 + rand() * .38)),
            travel = 1 - (1 - p) ** 2;
        const d = rand(),
            lift = sin(p * Math.PI) * (8 + 33 * rand()) * k;
        const b = i % 6 === 0;
        const size = k * (b ? 5 + rand() * 6 : .6 + rand() * 3.35) * (1 - p * .42);
        const x = cos(a) * (91 + k * travel * (32 + 86 * d));
        const y = sin(a) * (117 + k * travel * (22 + 39 * d)) - lift;
        const turn = rand() * tau + (p - .5) * (rand() * 9 - 4);
        const rock = pick(slab),
            tip = pick(["#f1d8a3", "#dbb180", "#e0a75c", "#ffd791"]);
        c.globalAlpha = alpha * sm(p / .064) * (1 - sm((p - .73) / .27));
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        c.scale(size, size);
        mark([[-1, -.58], [.15, -1], [1, -.27], [.76, .63], [-.2, 1], [-.84, .38]], "#231d1e");
        mark([[-1, -.58], [.15, -1], [1, -.27], [0, .21]], rock);
        mark([[.76, .63], [1, -.27], [0, .21], [-.2, 1]], "#644630");
        mark([[-.93, -.56], [.15, -1], [.65, -.6], [-.24, -.32]], tip);
        if (b) mark([[-.86, .34], [-.15, .23], [-.23, .79]], "#413834");
        c.restore();
    }
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = alpha * (1 - sm(t / .75));
    for (let i = 0; i < (big ? 55 : 30); i++) {
        const a = rand() * tau;
        const p = clamp(t / (.32 + .62 * rand()));
        const r = 1 - (1 - p) ** 3;
        const x = cos(a) * (76 + k * r * (18 + 110 * rand())),
            y = sin(a) * (105 + k * r * (24 + 49 * rand())) - sin(p * Math.PI) * 24;
        const s = 1.4 * (1 - p);
        mark([[x, y], [x - cos(a) * 11 * s, y - sin(a) * 8 * s]], "#ffc44e", s + .15);
        if (s > .04) glow(x, y, s * 6, "#ff9436b3");
    }
    c.restore();
}

export function overgrowth(ctx, t, big, seed) {
    if (t < 0 || t >= 1) return;
    const c = ctx,
        tau = Math.PI * 2,
        cos = Math.cos,
        sin = Math.sin;
    let key = seed ^ 8951;
    const rnd = () => (key = Math.imul(key, 1664525) + 1013904223 >>> 0) / 4294967296;
    const sat = x => Math.min(1, Math.max(0, x));
    const smooth = x => sat(x) ** 2 * (3 - 2 * sat(x));
    const k = big ? 1 : .68,
        fade = smooth((1 - t) / .27),
        alpha = c.globalAlpha * fade;
    const glow = (x, y, r, color) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, "#47942800");
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    function line(color, width) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
    }
    function leaf(x, y, ang, l, s, tone) {
        if (l < .1) return;
        const palette = [["#cbe65c", "#509527", "#155a2e", "#95cb45"], ["#f7ee7c", "#80a82a", "#38712b", "#cfe758"], ["#81dc8a", "#178453", "#064e37", "#48c268"], ["#b0f35a", "#41a73e", "#0b693d", "#7cdb41"]][tone];
        c.save();
        c.translate(x, y);
        c.rotate(ang);
        c.scale(l / 25, s * l / 25);
        const g = c.createLinearGradient(1, 2, 23, -3);
        g.addColorStop(0, palette[2]);
        g.addColorStop(.55, palette[1]);
        g.addColorStop(1, palette[0]);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(4, -10, 16, -6, 25, -10);
        c.bezierCurveTo(19, -1, 13, 9, 0, 0);
        line("#09281d", 2.4);
        c.fillStyle = g;
        c.fill();
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(4, -10, 16, -6, 25, -10);
        c.quadraticCurveTo(16, -1, 0, 0);
        const h = c.createLinearGradient(0, -7, 1, 0);
        h.addColorStop(0, palette[0]);
        h.addColorStop(1, palette[1]);
        c.fillStyle = h;
        c.fill();
        c.beginPath();
        c.moveTo(2, 0);
        c.quadraticCurveTo(16, -1, 25, -10);
        c.moveTo(7, -1);
        c.lineTo(9, -5);
        c.moveTo(13, -3);
        c.lineTo(16, -6);
        c.moveTo(7, -1);
        c.lineTo(11, 2);
        c.moveTo(13, -3);
        c.lineTo(16, -2);
        line(palette[3], .85);
        c.beginPath();
        c.moveTo(4, -4);
        c.quadraticCurveTo(6, -6, 14, -6.4);
        line(palette[0], 1.1);
        c.restore();
    }
    function bloom(x, y, angle, r) {
        if (r < .5) return;
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        glow(0, 0, r * 2.3, '#ffe28e80');
        c.scale(r / 11, r / 11);
        const g = c.createLinearGradient(0, 0, 11, 0);
        g.addColorStop(0, "#b83550");
        g.addColorStop(.4, "#f99169");
        g.addColorStop(1, "#fff2c7");
        for (let i = 0; i < 5; i++) {
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(9, -10, 17, 2, 4, 3);
            c.closePath();
            line("#743333", 1.1);
            c.fillStyle = g;
            c.fill();
            c.beginPath();
            c.moveTo(4, 0);
            c.lineTo(8, -1);
            line("#fffbca", 1);
            c.rotate(tau / 5);
        }
        c.beginPath();
        c.arc(0, 0, 3.8, 0, tau);
        line("#a45315", 1.5);
        c.fillStyle = "#ffce30";
        c.fill();
        c.beginPath();
        c.arc(-1, -1, 1.8, 0, tau);
        c.fillStyle = "#fffdd3";
        c.fill();
        c.restore();
    }
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    c.globalAlpha = alpha * smooth(t / .1);
    for (let i = 0; i < 16; i++) {
        const a = i * tau / 16;
        glow(cos(a) * 72, sin(a) * 104, 85 * k, "#4cf45166");
    }
    const count = big ? 16 : 12;
    const branches = [];
    for (let i = 0; i < count; i++) {
        const side = i % 4,
            horizontal = side < 2,
            sign = side % 2 ? 1 : -1;
        const slots = (count >> 2) + (horizontal ? 1 : -1);
        const index = i >> 2;
        if (!horizontal && index === slots) continue;
        const add = n => {
            const q = (n + .34 + rnd() * .32) / slots * 2 - 1;
            const ox = horizontal ? sign * 69 : q * 76,
                oy = horizontal ? q * 108 : sign * 100;
            const a = horizontal ? sign === 1 ? 0 : Math.PI : sign * Math.PI / 2;
            const drift = rnd() * .35 - .17 + q * (horizontal ? sign : -sign) * .18;
            const length = k * (horizontal ? n % 2 ? 96 : 80 : 66) * (.9 + rnd() * .23);
            const spin = (n + side) % 2 ? 1 : -1,
                phase = rnd() * tau;
            const bend = spin * k * (10 + rnd() * 7);
            const cycle = 4.7 + rnd() * 1.4;
            const tilt = tau * t + phase;
            const speed = .31 + rnd() * .14;
            const p = sat((t - rnd() * .065) / speed);
            const progress = 1 - (1 - p) ** 2;
            const loc = u => {
                const v = Math.min(1, u / .66);
                let x = length * v,
                    y = length * drift * v + bend * (1 - cos(cycle * v)) * .72 + sin(tilt) * k * 3 * v * v;
                if (u > .66) {
                    const f = (u - .66) / .34,
                        rad = k * (horizontal ? 15 : 11),
                        arc = spin * f * 7.95;
                    const sc = rad * (1 - .86 * f);
                    const tangent = Math.atan(drift + .72 * bend * cycle * sin(cycle) / length);
                    const dx = spin * sc * sin(arc),
                        dy = spin * (rad - sc * cos(arc));
                    x += dx * cos(tangent) - dy * sin(tangent);
                    y += dy * cos(tangent) + dx * sin(tangent);
                }
                return [ox + x * cos(a) - y * sin(a), oy + y * cos(a) + x * sin(a)];
            };
            const pts = [];
            for (let j = 0; j <= 45; j++) pts.push(loc(j / 45));
            const leaves = [];
            for (let j = 0; j < 7; j++) {
                const u = .09 + j * .087 + rnd() * .025,
                    node = loc(u),
                    after = loc(u + .01);
                const side = (j % 2 ? 1 : -1) * spin;
                const scale = smooth((progress - u) * 4.9);
                const angle = Math.atan2(after[1] - node[1], after[0] - node[0]) + side * (.45 + rnd() * .43 + .11 * sin(tilt + j) + .18 * scale);
                const size = (20 + rnd() * 14) * (1.12 - u * .52) * k * scale;
                leaves.push([...node, angle, size, -side, Math.floor(rnd() * 4)]);
            }
            const flower = big && (n * 2 + side) % 3 === 1 ? [...loc(.54), phase + sin(tilt) * .2, (9 + 3 * rnd()) * smooth((progress - .58) * 2.8)] : null;
            branches.push({
                pts,
                progress,
                leaves,
                flower
            });
        };
        add(index);
        if (horizontal && index === slots - 2) add(index + 1);
    }
    c.globalAlpha = alpha;
    for (const {
        pts,
        progress
    } of branches) {
        for (const [tone, size, shift] of [["#0d1d0b", 1.32, .8], ["#488224", 1, 0], ["#c6e85d", .32, -.9]]) {
            for (let j = 0; j < 45 * progress; j += 3) {
                c.beginPath();
                c.moveTo(pts[j][0], pts[j][1] + shift);
                for (let m = j + 1; m <= j + 3 && m <= 45 * progress; m++) c.lineTo(pts[m][0], pts[m][1] + shift);
                line(tone, Math.max(.45, (5.1 - 4.6 * j / 45) * k * size));
            }
        }
    }
    for (const b of branches) for (const l of b.leaves) leaf(...l);
    for (const b of branches) if (b.flower) bloom(...b.flower);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < (big ? 86 : 49); i++) {
        const a = tau * rnd(),
            p = sat((t - rnd() * .25) / (.45 + rnd() * .43));
        const d = k * (18 + rnd() * 103) * (1 - (1 - p) ** 3);
        const x = cos(a) * (90 + d) + sin(a + 6 * p) * 8;
        const y = sin(a) * (114 + .68 * d) - p * 10;
        const r = (.5 + 1.45 * rnd()) * sin(p * Math.PI);
        if (r < .1) continue;
        glow(x, y, r * 6, "#d1ff5788");
        c.fillStyle = "#fff4a7";
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fill();
    }
    c.restore();
}
