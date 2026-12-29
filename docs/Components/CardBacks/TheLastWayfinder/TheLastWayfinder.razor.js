import { tau } from "../CardBackCanvas.razor.js";

export function draw(ctx, t) {
    ctx.translate(49.5, 60.4);
    // The north tip swings broadly, overshoots, and settles onto its bearing.
    ctx.rotate(-1.3 * Math.cos(t * 9.5) * Math.exp(-3.5 * t) + .24);
    for (const [direction, color] of [[1,"#a5fff4"],[-1,"#df9548"]]) {
        ctx.beginPath();
        ctx.moveTo(0, -32 * direction);
        ctx.lineTo(1.9, -3 * direction);
        ctx.lineTo(0, 0);
        ctx.lineTo(-1.9, -3 * direction);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, tau);
    ctx.fillStyle = "#f6ce7e";
    ctx.fill();
}
