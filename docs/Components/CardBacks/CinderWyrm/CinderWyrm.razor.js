export function draw(ctx, t) {
    const reach = Math.sin(Math.PI * t) ** .6;
    ctx.translate(56, 55);
    ctx.rotate(.20);
    ctx.scale(reach || .001, reach || .001);
    for (let i = 0; i < 5; i++) {
        const sway = Math.sin(t * 19 + i * 1.5);
        const tip = 40 - i * 4;
        const y = sway * (5 - i * .55);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(11, -5, 20, -7 + y, tip, y - 3);
        ctx.quadraticCurveTo(tip - 6, y, tip + 2, y + 2);
        ctx.bezierCurveTo(24, 1 + y, 15, 8 - y, 0, 1);
        ctx.fillStyle = ["#ea3917bb","#ff6516db","#ffa91c","#ffd858","#fff7b0"][i];
        ctx.fill();
    }
}
