// A single diagonal pass over the card, shared by every Rare back.
export const duration = 850;

export function draw(ctx, t) {
    const width = 100, height = 140, band = width * .48, skew = .32;
    const start = -band - height * skew;
    const x = start + (width - start) * (1 - (1 - t) ** 2);
    ctx.transform(1, 0, skew, 1, x, 0);
    const shine = ctx.createLinearGradient(0, 0, band, 0);
    shine.addColorStop(0, "transparent");
    shine.addColorStop(.3, "#9cefff40");
    shine.addColorStop(.5, "#fff2c780");
    shine.addColorStop(.7, "#d4a9ff40");
    shine.addColorStop(1, "transparent");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, band, height);
}
