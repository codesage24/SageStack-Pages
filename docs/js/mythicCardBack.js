// Effects are drawn in card coordinates (100 by 140), over the original illustration.
const tau = Math.PI * 2;
function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) { ctx.lineTo(...point); }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}

function eclipse(ctx, t) {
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

function storm(ctx, t) {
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

function tide(ctx, t) {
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

function breath(ctx, t) {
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

function silk(ctx, t) {
    const cx = 49.8, cy = 47.3;
    // Follow the visible anchor spokes. A vibration travels outward, lighting dew along the way.
    const anchors = [[4,44],[14,19],[41,9],[60,8],[83,18],[95,43],[93,65],[83,85],[60,82],[40,80],[19,82],[8,66]];
    anchors.forEach(([ax, ay], i) => {
        const pulse = Math.min(1, Math.max(0, t * 1.22 - (i % 3) * .065));
        const behind = Math.max(0, pulse - .21);
        const point = d => [cx + (ax - cx) * d, cy + (ay - cy) * d];
        const [x,y] = point(pulse);
        line(ctx, [point(behind),[x,y]], "#f2cdff", .52);
        const size = .55 + Math.sin(pulse * Math.PI) * 1.25;
        line(ctx, [[x-size,y],[x+size,y]], "#fbecff", .38);
        line(ctx, [[x,y-size],[x,y+size]], "#fbecff", .38);
    });
}

function wayfinder(ctx, t) {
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

const designs = { eclipse, storm, tide, breath, silk, wayfinder };

// Both the DOM picker and the Konva field use the same pixels and timing.
export function playMythicBack(canvas, effect, width, height, redraw = () => {}, finish = () => {}) {
    const draw = designs[effect];
    const ctx = canvas.getContext("2d");
    if (!draw || !ctx || !width || !height) { return () => {}; }
    const scale = Math.min(window.devicePixelRatio || 1, 2, 600 / width);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    let frame;
    const start = performance.now();
    function paint(now) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const t = Math.min(1, (now - start) / 1700);
        if (t >= 1) {
            redraw();
            finish();
            return;
        }
        ctx.save();
        ctx.scale(canvas.width / 100, canvas.height / 140);
        ctx.globalAlpha = Math.max(0, Math.min(1, t / .08, (1 - t) / .18));
        ctx.lineCap = ctx.lineJoin = "round";
        draw(ctx, Math.max(0, t));
        ctx.restore();
        redraw();
        frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
}
