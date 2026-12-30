import { animateAt, gustDirection, mountEffect } from "../PlaymatSurface.razor.js";

// Outline of the exposed stone, traced on a 1280 × 720 view of the artwork.
const slate = new Path2D(
    "M 258 141 Q 277 99 359 65 L 397 38 L 469 16 L 485 0 H 704 " +
    "L 715 55 Q 742 81 771 85 L 806 113 Q 852 172 908 168 " +
    "L 943 173 Q 982 248 1053 236 L 1092 242 Q 1135 299 1206 285 " +
    "L 1221 315 L 1211 371 L 1257 412 L 1280 450 L 1280 478 " +
    "Q 1200 529 1170 579 L 1096 626 L 1065 665 L 982 698 L 948 720 " +
    "H 538 L 512 681 L 499 665 L 505 643 L 488 664 " +
    "Q 460 642 437 586 L 401 506 Q 372 452 343 422 " +
    "L 299 384 Q 261 345 246 306 L 225 270 L 224 227 L 218 191 Z"
);

const caps = [
    { // Round button on a short stem.
        top: new Path2D("M-9 0 C-10 -13 9 -14 9 0 Q1 4 -9 0Z"),
        radius: 9, stem: 11
    },
    { // Tall, narrow bell with a slightly flared hem.
        top: new Path2D("M-8 0 C-5 -3 -5 -15 0 -15 C5 -15 4 -5 8 0 Q3 3 0 2 Q-4 3 -8 0Z"),
        radius: 8, stem: 17
    },
    { // Broad parasol with a low central peak.
        top: new Path2D("M-13 0 Q-9 -3 -3 -6 Q0 -10 3 -6 Q9 -4 13 0 Q5 3 0 2 Q-5 4 -13 0Z"),
        radius: 13, stem: 18
    },
    { // Shallow funnel with a folded lip.
        top: new Path2D("M-12 -3 Q-9 -7 -6 -4 Q0 0 7 -5 Q10 -8 12 -4 Q9 2 2 3 Q-4 4 -12 -3Z"),
        radius: 10, stem: 15
    }
];
const shades = [
    ["#f1dcf1", "#b99ac7", "#665373"],
    ["#e2daef", "#aa9cc5", "#655d83"],
    ["#e9decf", "#c9b5bc", "#807185"]
];

export function mount(host, imageUrl, preview) {
    const hit = document.createElement("canvas").getContext("2d");
    return mountEffect(host, (_, point) => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!hit || !width || !height) { return; }
        // The picker and focused view center-crop the art. Split view stretches it to the field.
        const cover = preview || getComputedStyle(host).getPropertyValue("--mat-sizing").trim() === "cover";
        const scale = Math.max(width / 1672, height / 941);
        const drawnWidth = cover ? 1672 * scale : width;
        const drawnHeight = cover ? 941 * scale : height;
        const artX = (point.x + (drawnWidth - width) / 2) * 1280 / drawnWidth;
        const artY = (point.y + (drawnHeight - height) / 2) * 720 / drawnHeight;
        if (!hit.isPointInPath(slate, artX, artY)) { return; }

        const passingMoth = Math.random() < 0.05;
        growMushroom(host, point);
        if (passingMoth) { flutterMoth(host, point); }
    }, preview);
}

function growMushroom(host, point) {
    const cap = caps[Math.floor(Math.random() * caps.length)];
    const colors = shades[Math.floor(Math.random() * shades.length)];
    const size = Math.max(0.65, Math.min(1.1, host.clientWidth / 620)) * (0.75 + Math.random() * 0.52);
    const stemHeight = cap.stem * (0.85 + Math.random() * 0.3);
    const lean = (Math.random() - 0.5) * 5;
    const brim = cap.radius;

    animateAt(host, point, 64, 112, 5200, (ctx, elapsed) => {
        const growth = 1 - (1 - Math.min(1, elapsed / 750)) ** 2;
        const unfurl = Math.max(0, Math.min(1, (elapsed - 150) / 540));
        const height = 1 + stemHeight * growth;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (5200 - elapsed) / 1200);
        ctx.scale(size, size);

        ctx.fillStyle = "#211a363f";
        ctx.beginPath();
        ctx.ellipse(1, 0, 1 + 6 * growth, 0.8 + growth, -0.12, 0, Math.PI * 2);
        ctx.fill();

        const tip = lean * growth;
        const stalk = ctx.createLinearGradient(-3, 0, 3, -1);
        stalk.addColorStop(0, "#887988");
        stalk.addColorStop(0.5, "#e7dccc");
        stalk.addColorStop(1, "#bda9be");
        ctx.fillStyle = stalk;
        ctx.beginPath();
        ctx.moveTo(-2.6, 0);
        ctx.quadraticCurveTo(0, -height * 0.55, tip - 1.4, -height);
        ctx.lineTo(tip + 1.6, -height);
        ctx.quadraticCurveTo(1, -height * 0.45, 2.4, 0);
        ctx.quadraticCurveTo(0, 1.3, -2.6, 0);
        ctx.fill();

        ctx.translate(tip, -height);
        ctx.rotate(lean * 0.035);
        ctx.scale(0.16 + 0.84 * unfurl, 0.2 + 0.8 * growth);
        ctx.fillStyle = colors[2];
        ctx.beginPath();
        ctx.ellipse(0, 0, brim, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 0.55;
        ctx.strokeStyle = colors[0];
        ctx.beginPath();
        for (let i = -3; i <= 3; i++) {
            const x = brim * i / 4;
            ctx.moveTo(x * 0.35, 1);
            ctx.lineTo(x, 3 * Math.sqrt(1 - (x / brim) ** 2));
        }
        ctx.stroke();
        const silk = ctx.createLinearGradient(-3, -9, 4, 3);
        silk.addColorStop(0, colors[0]);
        silk.addColorStop(0.45, colors[1]);
        silk.addColorStop(1, colors[2]);
        ctx.fillStyle = silk;
        ctx.fill(cap.top);
        ctx.restore();
    });
}

function flutterMoth(host, point) {
    const duration = 1900;
    const direction = gustDirection(host, point);
    const lift = point.y < 28 ? 1 : -1;
    const phase = Math.random() * Math.PI * 2;

    animateAt(host, point, 216, 96, duration, (ctx, elapsed) => {
        const t = elapsed / duration;
        const angle = t * Math.PI * 3 + phase;
        const x = direction * (t - 0.5) * 172;
        const y = lift * (13 + 10 * Math.sin(t * Math.PI)) + 6 * Math.sin(angle);
        const rise = lift * 10 * Math.PI * Math.cos(t * Math.PI) + 18 * Math.PI * Math.cos(angle);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(rise, direction * 172));
        ctx.globalAlpha = Math.min(1, t / 0.12, (1 - t) / 0.2);
        const spread = 0.3 + 0.7 * (1 + Math.cos(elapsed * 0.032 + phase)) / 2;
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.scale(1, side * spread);
            ctx.beginPath();
            ctx.moveTo(1, 0);
            ctx.bezierCurveTo(4, -3, 6, -9, 7, -13);
            ctx.quadraticCurveTo(-2, -11, -5, -6);
            ctx.quadraticCurveTo(-7, -6, -11, -9);
            ctx.quadraticCurveTo(-8, -3, -3, -1);
            ctx.closePath();
            ctx.fillStyle = "#e6e4e8";
            ctx.fill();
            ctx.strokeStyle = "#a99db7";
            ctx.lineWidth = 0.65;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(1, -1);
            ctx.quadraticCurveTo(3, -5, 6, -11);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(-1.5, -6, 1.25, 0.95, -0.5, 0, Math.PI * 2);
            ctx.fillStyle = "#a68c79";
            ctx.fill();
            ctx.restore();
        }
        ctx.fillStyle = "#cbbbaf";
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.4, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f4ebd6";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(3, 0);
        ctx.quadraticCurveTo(5, -0.6, 6, -2.5);
        ctx.moveTo(3, 0);
        ctx.quadraticCurveTo(5, 0.6, 6, 2.5);
        ctx.stroke();
        ctx.restore();
    });
}
