import { line } from "../CardBackCanvas.razor.js";

export function draw(ctx, t) {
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
