import { animateAt, mountEffect } from "../PlaymatSurface.razor.js";

export function mount(host, imageUrl, preview) {
    const scene = host.querySelector(".bayou-scene");
    const ripples = host.querySelector(".bayou-ripples");
    const water = scene.querySelector(".water");
    const outline = scene.querySelector(".alligator-outline");
    const space = scene.querySelector(".alligator-space");
    const animal = scene.querySelector(".swimming-alligator");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let swimmer, wakeTimer;

    function fitArtwork() {
        const cover = getComputedStyle(host).getPropertyValue("--mat-sizing").trim() === "cover";
        // The picker centers its thumbnail. The focused table keeps the alligator's bank in view.
        scene.setAttribute("preserveAspectRatio", preview ? "xMidYMid slice" : cover ? "xMaxYMid slice" : "none");
    }

    function resetDive() {
        clearTimeout(wakeTimer);
        if (swimmer) {
            swimmer.onfinish = null;
            swimmer.cancel();
            swimmer = null;
        }
    }

    function onMotionChange() {
        if (motion.matches) {
            resetDive();
            ripples.replaceChildren();
        }
    }

    function dive() {
        if (swimmer) return;
        const timing = { duration: 4600, easing: "linear" };
        const submerged = { opacity: 0, transform: "translate(-32px, 19px) rotate(-3deg) scale(.89)" };
        swimmer = animal.animate([
            { opacity: 1, transform: "none", easing: "ease-in" },
            { opacity: .82, transform: "translate(-11px, 7px) rotate(-1deg) scale(.97)", offset: .065 },
            { ...submerged, offset: .19 },
            { ...submerged, offset: .78, easing: "ease-out" },
            { opacity: 1, transform: "none" }
        ], timing);
        swimmer.onfinish = resetDive;
        wakeTimer = setTimeout(() => {
            const matrix = space.getCTM();
            if (matrix && !motion.matches) ripple(ripples, new DOMPoint(16, 182).matrixTransform(matrix));
        }, timing.duration * .78);
    }

    fitArtwork();
    const resize = new ResizeObserver(fitArtwork);
    resize.observe(host);
    const interaction = mountEffect(host, (_, point) => {
        fitArtwork();
        const location = new DOMPoint(point.x, point.y);
        const onAnimal = outline && !swimmer && outline.isPointInFill(location.matrixTransform(space.getCTM().inverse()));
        if (onAnimal || water.isPointInFill(location.matrixTransform(scene.getCTM().inverse()))) {
            ripple(ripples, point);
        }
        if (onAnimal) dive();
    }, preview);
    motion.addEventListener("change", onMotionChange);

    return { destroy() {
        interaction.destroy();
        motion.removeEventListener("change", onMotionChange);
        resize.disconnect();
        resetDive();
    } };
}

function ripple(layer, point) {
    const radius = Math.max(16, Math.min(58, layer.clientWidth * .08));
    const size = radius * 2 + 8;
    animateAt(layer, point, size, size, 1850, (ctx, elapsed) => {
        for (let ring = 0; ring < 3; ring++) {
            const age = (elapsed - ring * 135) / 1580;
            if (age < 0 || age >= 1) continue;
            const r = 1 + radius * (1 - (1 - age) ** 1.7);
            ctx.globalAlpha = (1 - age) ** 1.3 * (1 - ring * .15);
            ctx.beginPath();
            ctx.ellipse(0, 0, r, r * .78, -.12, 0, 2 * Math.PI);
            ctx.strokeStyle = "#173b32";
            ctx.lineWidth = 3 - age;
            ctx.stroke();
            ctx.strokeStyle = "#c1d8b9";
            ctx.lineWidth = 1.2 - age * .6;
            ctx.stroke();
        }
    });
}
