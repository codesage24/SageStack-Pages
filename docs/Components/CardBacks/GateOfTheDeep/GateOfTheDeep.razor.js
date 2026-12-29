import { tau } from "../CardBackCanvas.razor.js";

export function draw(ctx, t) {
    // A current carries bubbles up through the open water inside the arch.
    ctx.beginPath();
    ctx.ellipse(50, 65, 30, 34, 0, 0, tau);
    ctx.clip();
    for (let i = 0; i < 20; i++) {
        const travel = (t * .92 + i * .173) % 1;
        const x = 30 + (i * 17 % 39) + Math.sin(travel * 7 + i) * 3;
        const y = 103 - travel * 78;
        const radius = .65 + (i % 4) * .46;
        ctx.strokeStyle = "#86eeff";
        ctx.lineWidth = .35;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, tau);
        ctx.stroke();
        ctx.fillStyle = "#deffff";
        ctx.beginPath();
        ctx.arc(x - radius * .32, y - radius * .47, radius * .28, 0, tau);
        ctx.fill();
    }
}
