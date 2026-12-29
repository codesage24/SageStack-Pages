import { tau } from "../CardBackCanvas.razor.js";

export function draw(ctx, t) {
    ctx.translate(49.5, 67.4);
    ctx.scale(1, 1.09);
    ctx.shadowColor = "#ff9511";
    ctx.shadowBlur = 7;
    for (let i = 0; i < 5; i++) {
        const start = i * tau / 5 + t * 1.45;
        ctx.beginPath();
        ctx.arc(0, 0, 26.2, start, start + .54);
        ctx.strokeStyle = "#fff4aa";
        ctx.lineWidth = .85;
        ctx.stroke();
        ctx.save();
        ctx.rotate(start + .54);
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.quadraticCurveTo(36 + 4 * Math.sin(t * Math.PI), 2, 35, -5);
        ctx.quadraticCurveTo(32, 0, 26, -1.8);
        ctx.fillStyle = "#ffb333";
        ctx.fill();
        ctx.restore();
    }
}
