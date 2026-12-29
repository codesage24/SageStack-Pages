export const duration = 850;

const width = 100, height = 140, band = 48, skew = .32;
const shards = makeShards();

// Cut the foil once so its facets stay in place as the light moves across them.
function makeShards() {
    let seed = 0x166adb4d;
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    return Array.from({ length: 195 }, () => {
        const x = random() * width, y = random() * height;
        const size = .575 + random() ** 2 * 1.55;
        const angle = random() * Math.PI * 2;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const stretch = .45 + .55 * random();
        const path = new Path2D();
        for (let i = 0; i < 3; i++) {
            const corner = i * Math.PI * 2 / 3;
            const radius = size * (.68 + .35 * random());
            const dx = radius * Math.cos(corner), dy = radius * stretch * Math.sin(corner);
            const px = x + dx * cos - dy * sin, py = y + dx * sin + dy * cos;
            if (i === 0) { path.moveTo(px, py); }
            else { path.lineTo(px, py); }
        }
        path.closePath();

        const tilt = (random() - .5) * 18;
        const gain = .35 + random() * .65;
        return { path, lightPosition: x - skew * y - tilt, brightness: .38 + gain * .9, hue: 55 + random() * 260 };
    });
}

export function draw(ctx, t) {
    const start = -band - height * skew;
    const x = start + (width - start) * (1 - (1 - t) ** 2);
    ctx.save();
    ctx.transform(1, 0, skew, 1, x, 0);
    const shine = ctx.createLinearGradient(0, 0, band, 0);
    shine.addColorStop(0, "transparent");
    shine.addColorStop(.3, "#77dedd20");
    shine.addColorStop(.5, "#f1f2ff30");
    shine.addColorStop(.7, "#d6a8f923");
    shine.addColorStop(1, "transparent");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, band, height);
    ctx.restore();

    const center = x + band / 2;
    ctx.save();
    const fade = ctx.globalAlpha;
    for (const shard of shards) {
        const distance = shard.lightPosition - center;
        const reflection = Math.exp(-.5 * (distance / 19) ** 2);
        if (reflection < .008) { continue; }
        ctx.globalAlpha = fade * Math.min(1, reflection * shard.brightness);
        ctx.fillStyle = `hsl(${shard.hue + distance * 3.3} 88% ${60 + reflection * 15}%)`;
        ctx.fill(shard.path);
    }
    ctx.restore();
}
