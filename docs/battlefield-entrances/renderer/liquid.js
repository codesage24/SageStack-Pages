export function tidalSurge(ctx, t, big, seed) {
    splash(ctx, t, big, seed, false);
}

export function venom(ctx, t, big, seed) {
    splash(ctx, t, big, seed, true);
}

function splash(c, t, big, seed, acid) {
    seed = seed | 0;
    if (t <= 0 || t >= 1) return;
    const {
            sin: S,
            cos: C,
            pow: P,
            PI,
            max,
            min
        } = Math,
        T = PI * 2;
    let state = (0xbaddad ^ seed) >>> 0;
    const rand = () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
    const clamp = x => max(0, min(1, x)),
        smooth = x => (x = clamp(x), x * x * (3 - 2 * x)),
        pop = x => 1 - P(1 - clamp(x), 3);
    const size = big ? 1 : .57,
        amount = big ? 1 : .67,
        rise = pop(t / (acid ? .44 : .32)),
        fall = smooth((t - (acid ? .46 : .32)) / (acid ? .5 : .52)),
        weight = rise * (1 - .77 * fall),
        vis = pop(t / .1) * (1 - smooth((t - .57) / .43)),
        baseOpacity = c.globalAlpha * vis,
        waver = seed % 43,
        white = acid ? '#ffffb4' : '#f3ffff',
        sun = acid ? '#d4ff4b' : '#91faff',
        light = acid ? '#96f51b' : '#27d6ff',
        mid = acid ? '#45b906' : '#087ee4',
        deep = acid ? '#16632a' : '#074684',
        dark = acid ? '#04131c' : '#031c44';
    function gradient(g, ...colors) {
        colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
        return g;
    }
    function fill(col, alpha = 1) {
        c.globalAlpha = baseOpacity * clamp(alpha);
        c.fillStyle = col;
        c.fill();
    }
    function stroke(col, width = 1, alpha = 1) {
        c.globalAlpha = baseOpacity * clamp(alpha);
        c.lineWidth = width;
        c.strokeStyle = col;
        c.stroke();
    }
    function ellipse(x, y, a, b, d = 0) {
        c.beginPath();
        c.ellipse(x, y, max(.01, a), max(.01, b), d, 0, T);
    }
    function bloom(x, y, r, col, alpha) {
        const grad = gradient(c.createRadialGradient(x, y, 0, x, y, r), col, col + '55', col + '00');
        c.globalAlpha = baseOpacity * clamp(alpha);
        c.fillStyle = grad;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function loc(a, h = 0) {
        const x = C(a),
            y = S(a),
            n = 1 + (P(P(x, 16) + P(y, 16), -1 / 16) - 1) * (1 - .83 * size * clamp(h));
        return [x * (73 * n + size * 120 * h), y * (103 * n + size * 87 * h)];
    }
    const stir = r => .55 * S(8 * r + waver - 5 * t) + .32 * S(19 * r - waver + 7 * t) + .2 * C(29 * r + 13 * t);
    const jitter = r => .55 * S(38 * r - waver + 15 * t) + .35 * C(62 * r - 21 * t) + .25 * S(89 * r + 9 * t);
    function pool(a) {
        return (.26 + .11 * stir(a) + .037 * jitter(a)) * rise * (1 - .48 * fall);
    }
    function trace(f, start = 0, end = T, steps = 192) {
        for (let i = 0; i <= steps; i++) {
            const p = f(start + (end - start) * i / steps);
            if (i) c.lineTo(...p);
            else c.moveTo(...p);
        }
    }
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // Reflected light, spreading shock wave, ripples.
    for (let i = 0; i < 12; i++) {
        const a = i * T / 12,
            [x, y] = loc(a, .12 * rise);
        bloom(x, y, (47 + 32 * size) * (1 + .21 * S(6 * a + 10 * t)), light, .47 * weight);
    }
    for (let i = 0; i < 3; i++) {
        const p = (t - .02 - i * .13) / .77;
        if (p <= 0 || p >= 1) continue;
        const h = (acid ? .55 : .94) * (1 - P(1 - p, 2));
        const f = a => loc(a, h * (1 + .049 * stir(a) + .015 * jitter(a)) + .013 * S(a * 3 - 7 * t));
        c.beginPath();
        trace(f);
        c.closePath();
        fill(mid, .11 * (1 - p));
        stroke(light, 5 * (1 - p) + .4, .15 * (1 - p));
        stroke(sun, 1.25, (acid ? .25 : .55) * (1 - p));
        for (let j = 0; j < 11; j++) {
            const a = j * T / 11 + .2 * S(j * 2 + 2 * t);
            c.beginPath();
            trace(f, a, a + .18 + .1 * C(5 * j), 14);
            stroke(white, .92, .64 * (1 - p));
        }
    }
    // Body of the splash
    c.beginPath();
    trace(a => loc(a, pool(a)));
    c.closePath();
    fill(dark, .86);
    stroke(mid, 3, .55);
    fill(gradient(c.createLinearGradient(-100, -140, 112, 140), mid, deep, light, mid, deep), .59);
    stroke(sun, 1.3, .88);
    // Sheets of foam roll across the deeper layer.
    for (let i = 0; i < 11 * amount; i++) {
        const a = i * T / (11 * amount) + .34 * rand(),
            w = .38 + rand() * .58,
            length = (.28 + .41 * rand()) * (acid ? .54 : .95) * weight;
        const curve = (u, m = 1) => loc(a + w * u, length * m * (.12 + .76 * S(PI * u) + .09 * stir(a + w * u) + .062 * jitter(a + w * u)));
        c.beginPath();
        trace(u => curve(u), 0, 1, 33);
        fill(gradient(c.createLinearGradient(...loc(a + w * .5), ...loc(a + w * .5, length)), deep + '54', mid, light), .72 * weight);
        stroke(sun, 1.6, .9 * weight);
        c.beginPath();
        trace(u => curve(u, .7 + .1 * S(u * 15)), .23, .86, 21);
        stroke(sun, 1.16, .59 * weight);
    }
    // Sculpted sheets fold over as the jet loses momentum.
    const count = big ? acid ? 13 : 19 : acid ? 9 : 15,
        offset = rand() * T;
    for (let i = 0; i < count; i++) {
        let a = offset + T * (i + rand() * .48) / count,
            spin = rand() < .5 ? 1 : -1;
        const arc = T * (.43 + rand() * .76) / count * spin,
            thick = rand();
        const delay = rand() * .118,
            l = (t - delay) * (acid ? 1.06 : 1.27),
            lift = pop(l / .34) * (1 - smooth((l - .39) / .48));
        let alpha = smooth(l / .15) * (1 - smooth((l - .43) / .42));
        let h = (.42 + .50 * thick + .095 * S(6 * a)) * lift * (acid ? .67 : 1),
            curl = rand() * .97,
            tail = .2 + .48 * rand();
        if (l <= 0 || alpha <= 0) continue;
        const q = (u, v) => loc(a + arc * (u * (.54 + .65 * curl) + v * (.22 * curl - .29 + .39 * l)), h * v);
        const grad = (...cols) => gradient(c.createLinearGradient(...q(0, .03), ...q(0, 1)), ...cols);
        const left = q(-1, .11),
            tip = q(.18 + .35 * curl, .99);
        const m = (x, y) => c.moveTo(...q(x, y)),
            bez = (u, v, x, y, z, w) => c.bezierCurveTo(...q(u, v), ...q(x, y), ...q(z, w));
        function lip() {
            c.moveTo(...left);
            bez(-.36, .34, -.62, .59, -.63, tail);
            bez(-.7, tail - .09, -.34, .19, -.23, .55);
            bez(-.17, .77, -.29 + .23 * curl, .97, .18 + .35 * curl, .99);
            bez(.36 + .48 * curl, 1.01, .24 + .4 * curl, .90, .17 + .32 * curl, .925);
            bez(-.04, .87, .22, .32, .57, .48);
            bez(.83, .61, .6, .19, 1, .08);
        }
        c.beginPath();
        lip();
        bez(.31, -.06, -.24, -.05, -1, .11);
        fill(grad(deep + '2a', deep, mid, light, sun), alpha * .98);
        c.beginPath();
        lip();
        stroke(light, 3 * size, .76 * alpha);
        stroke(white, 1.26 * size, .96 * alpha);
        c.beginPath();
        m(-.75, .08);
        bez(-.15, .25, -.27, .29, .01, .73);
        bez(.02, .33, .04, .12, -.75, .08);
        fill(grad(mid, light, white), .74 * alpha);
        c.beginPath();
        m(.09, .16);
        bez(.07, .47, -.03, .75, .18 + .27 * curl, .9);
        stroke(sun, 1.4 * size, .8 * alpha);
        c.beginPath();
        m(.13, .17);
        bez(.62, .63, .61, .26, .84, .18);
        stroke(light, 1.15 * size, .71 * alpha);
        if (acid) {
            ellipse(...tip, size * 4.6, size * 4.6);
            fill(light, .93 * alpha);
            stroke(sun, 1, .86 * alpha);
        }
        bloom(...tip, 19 * size, light, .36 * alpha);
        for (let j = 0; j < 8; j++) {
            const o = j * 2.399 + 2 * a;
            ellipse(...q(.22 + .35 * curl + .17 * S(o), .95 + .14 * C(7 * o) + .19 * l), size * (1.09 + .88 * C(o)), size * (1.46 + .66 * C(o)), a);
            fill(j % 2 ? sun : white, .85 * alpha);
        }
    }
    // Broken caustics radiate from the rim of the card.
    for (let i = 0; i < (acid ? 55 : 100) * amount; i++) {
        const a = rand() * T,
            r = .084 + .21 * rand(),
            d = .06 + rand() * .3,
            u = .07 * rand();
        const f = v => loc(a + d * v, (r + .04 * S(a * 29 + v * 2 - 11 * t) + u * 4 * v * (1 - v)) * weight);
        c.beginPath();
        trace(f, 0, 1, 8);
        stroke(i % 4 ? light : white, rand() * 1.8 + .4, (.28 + .37 * rand()) * weight);
        const [x, y] = f(1);
        ellipse(x, y, size * (rand() * 2 + .3), size * (rand() * 1.5 + .3));
        fill(sun, .86 * weight);
    }
    // Stretched ballistic droplets, followed by contact rings.
    for (let i = 0; i < (acid ? 73 : 142) * amount; i++) {
        const a = rand() * T,
            start = rand() * .22,
            flight = .38 + rand() * .46,
            p = (t - start) / flight,
            reach = (.36 + rand() * .70) * (acid ? .82 : 1),
            r = (.5 + P(rand(), 2.2) * (acid ? 4.7 : 2.7)) * size,
            drift = .3 * (rand() - .5);
        if (p < 0 || p > 1.33) continue;
        const v = min(1, p),
            h = reach * (.08 + .92 * pop(v / .98)),
            [x, ground] = loc(a + v * drift, h);
        const y = ground - (.8 + .25 * C(a)) * S(PI * v) * size * 11;
        if (p >= 1) {
            if (r < 1.9 || acid) continue;
            ellipse(x, y, (p - 1) * 42 * size, (p - 1) * 31 * size);
            stroke(sun, 1, .66 * (1 - (p - 1) * 3));
            continue;
        }
        const b = r * (acid ? 1.18 : 1.35 + 1.19 * P(C(v * PI), 4)),
            op = pop(p / .24) * (1 - .69 * smooth((p - .75) / .25));
        const axis = a + v * drift;
        ellipse(x, y, b, r, axis);
        fill(r > 1.3 ? mid : sun, .93 * op);
        if (r > 1.3) {
            stroke(sun, .91, op);
            ellipse(x - .23 * r, y - .33 * r, b * .66, r * .37, axis);
            fill(white, op * .95);
        }
    }
    // Round glossy bubbles with a bright meniscus, then a small crown as each pops.
    for (let i = 0; i < (acid ? 57 : 23) * amount; i++) {
        const a = (i + rand() * .68) * T / (acid ? 57 : 23) / amount,
            delay = rand() * (acid ? .42 : .31),
            age = (t - delay) / (.23 + rand() * (acid ? .41 : .29)),
            s = size * (acid ? 3 + P(rand(), 2) * 13.5 : 1 + rand() * 3.2),
            off = .1 + rand() * (acid ? .54 : .22);
        if (age < 0 || age > 1.24) continue;
        const p = min(1, age),
            [x, v] = loc(a + .05 * S(p * 6 + i), rise * off * (.46 + .89 * p));
        const y = v - p * p * size * (acid ? 29 * clamp((165 + v) / 51) : 9),
            r = max(.03, s * pop(p / .55) * (1 + .08 * S(p * 16))),
            alpha = pop(p / .4);
        if (age >= 1) {
            const k = (age - 1) / .24;
            ellipse(x, y, r * (1 + k), r * (1 + k));
            stroke(sun, 1.15, (1 - k) * .82);
            for (let j = 0; j < 6; j++) {
                const d = a + j * T / 6;
                ellipse(x + C(d) * r * (1 + k * 1.7), y + S(d) * r * (1 + k * 1.7), 1.3 * size, .86 * size, d);
                fill(white, 1 - k);
            }
            continue;
        }
        if (r > 3) bloom(x, y, r * 2.45, light, .45 * alpha);
        const g = gradient(c.createRadialGradient(x - r * .23, y - r * .27, 0, x, y, r), deep + 'ac', dark + 'dd', mid, light);
        ellipse(x, y, r, r);
        fill(g, alpha);
        stroke(sun, 1, .89 * alpha);
        c.beginPath();
        c.arc(x, y, r * .79, .54, 2.05);
        stroke(sun, r * .14, .75 * alpha);
        ellipse(x - r * .41, y - r * .48, r * .32, r * .15, -.57);
        fill(white, alpha);
        ellipse(x + r * .18, y - r * .65, r * .097, r * .086);
        fill(white, alpha * .81);
    }
    c.restore();
}
