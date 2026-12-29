import { line } from "../CardBackCanvas.razor.js";

export function draw(ctx, t) {
    const bolt = [[66,14],[49,29],[53,34],[47,40],[51,45],[48,52],[52,57],[49,63],[51,68],[50,79]];
    const count = Math.min(bolt.length, 2 + Math.floor(t * 32));
    ctx.shadowColor = "#689aff";
    ctx.shadowBlur = 7;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, t - .36) * 2.1);
    line(ctx, bolt.slice(0, count), "#6391ff", 2.4);
    line(ctx, bolt.slice(0, count), "#f1ffff", .75);
    if (count >= 7) { line(ctx, [[52,57],[59,54],[62,48],[69,46]], "#b9e9ff", .65); }
    ctx.restore();
    const impact = Math.max(0, (t - .27) / .73);
    if (impact > 0) {
        for (let i = 0; i < 13; i++) {
            const angle = Math.PI + i * Math.PI / 12;
            const reach = (12 + (i % 3) * 6) * impact;
            const x = 50 + Math.cos(angle) * reach;
            const y = 79 + Math.sin(angle) * reach + impact * impact * 6;
            line(ctx, [[x,y],[x - Math.cos(angle) * 2,y - Math.sin(angle) * 2]], "#c7f7ff", .65);
        }
    }
}
