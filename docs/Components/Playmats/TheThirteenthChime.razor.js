// Coordinates in the painted room, shared by the preview, tabletop hit tests and overlays.
const W = 1672, H = 941;
const props = [
    ["clock", "Grandfather clock", 223, 48, 122, 278],
    ["mirror", "Séance mirror", 730, 6, 222, 133],
    ["fire", "Fireplace", 747, 218, 197, 108],
    ["window", "Moonlit window", 1335, 4, 303, 205],
    ["chair", "Rocking chair", 1304, 210, 275, 278],
    ["record", "Gramophone", 60, 476, 243, 335],
    ["globe", "Crystal ball", 1521, 593, 57, 62],
    ["doll", "Porcelain doll", 1473, 670, 116, 190]
];
let sceneId = 0;
const clockCounts = new WeakMap();

function roomDrawing(id) {
    const art = `<use href="#${id}-art"/>`;
    const clip = (name, path) => `<clipPath id="${id}-${name}"><path d="${path}"/></clipPath>`;
    const cutout = (name, part = name) => `<g data-part="${part}"><g clip-path="url(#${id}-${name})">${art}</g></g>`;
    const chair = "M1303 425 Q1300 414 1316 414 L1334 388 1347 344 1353 317 Q1343 296 1361 297 L1417 307 1442 288 1460 239 Q1465 211 1494 213 L1520 213 Q1548 203 1558 226 Q1587 234 1576 267 L1550 333 1542 372 1518 445 1541 428 1548 435 Q1520 472 1454 486 L1393 474 1393 462 1424 463 1411 443 1375 443 Q1334 451 1303 425Z";
    const head = "M1529 705 Q1526 677 1549 674 Q1578 669 1582 698 L1577 725 1567 738 1539 732Z";
    return `<defs>
        <image id="${id}-art" width="${W}" height="${H}" preserveAspectRatio="none"/>
        ${clip("chair", chair)}${clip("head", head)}
        ${clip("cushion", "M1346 361 Q1367 330 1446 352 L1440 386 Q1380 385 1346 361Z")}
        ${clip("pendulum", "M292 170 L300 171 309 248 Q330 257 321 280 Q312 299 294 287 Q278 277 290 257 L299 250Z")}
        ${clip("crank", "M232 702 Q246 694 251 705 L259 724 271 725 Q293 710 298 725 Q298 738 276 736 L253 734 244 708 232 711Z")}
        <clipPath id="${id}-glass"><ellipse cx="840" cy="69" rx="103" ry="60"/></clipPath>
        <clipPath id="${id}-orb"><circle cx="1549" cy="621" r="14"/></clipPath>
        <linearGradient id="${id}-firelight" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="currentColor" stop-opacity=".12"/><stop offset=".38" stop-color="currentColor"/>
          <stop offset=".8" stop-color="#daf8dd"/><stop offset="1" stop-color="currentColor" stop-opacity=".35"/>
        </linearGradient>
        <radialGradient id="${id}-mist"><stop stop-color="#f9ffff"/><stop offset=".36" stop-color="#bbd9ff" stop-opacity=".8"/><stop offset="1" stop-color="#7373ac" stop-opacity="0"/></radialGradient>
    </defs>
    ${art}
    <path fill="#231b12" d="M291 171 L301 171 310 249 Q333 261 321 283 Q306 301 290 284 Q278 266 297 249Z"/>
    ${cutout("pendulum")}
    <g data-part="hands" opacity="0"><path d="M284 104 268 79 283 72 292 101Z" fill="#bd9a67"/>
      <g data-part="ticks" stroke="#21180f" stroke-linecap="round"><path d="M288 105 283 75 M288 105 287 83" stroke-width="3"/><circle cx="288" cy="105" r="3"/></g></g>
    <g clip-path="url(#${id}-glass)">
      <g data-part="wisp" opacity="0"><path d="M0 0 Q-10 22 -35 18 T-58 27" fill="none" stroke="#b9dcea" stroke-width="3" opacity=".65"/><circle r="15" fill="url(#${id}-mist)"/></g>
      <g data-part="print" opacity="0" fill="#cde5e9" transform="translate(845 78) rotate(-12)">
        <ellipse rx="11" ry="13"/><ellipse cx="-13" cy="-6" rx="3" ry="9" transform="rotate(-14)"/>
        <ellipse cx="-8" cy="-17" rx="2.6" ry="10"/><ellipse cx="-2" cy="-21" rx="2.6" ry="11"/>
        <ellipse cx="4" cy="-20" rx="2.6" ry="10"/><ellipse cx="10" cy="-14" rx="2.5" ry="8"/></g></g>
    <g data-part="flames" opacity="0" fill="currentColor">
      <ellipse cx="837" cy="288" rx="58" ry="23" opacity=".22"/>
      <path fill="url(#${id}-firelight)" d="M784 301 Q770 285 797 269 Q787 290 806 284 Q819 274 815 241 Q837 255 830 273 Q846 265 849 235 Q871 259 855 282 Q876 277 880 256 Q897 282 879 301Z"/>
      <g data-part="face" fill="#19212a"><path d="m819 272 12 4-3 4-8-2Zm29 0-12 4 3 4 8-2Z"/><ellipse cx="834" cy="288" rx="4" ry="6"/></g></g>
    <g data-part="sparks" opacity="0" fill="currentColor">${Array.from({length:14},(_,i)=>`<circle cx="${784+i*8}" cy="${271+13*Math.sin(i*3)}" r="${1.5+i%3}"/>`).join("")}</g>
    ${[[1438,112],[1462,102],[1486,109]].map(([x,y],i)=>`<g data-part="finger${i}" opacity="0" transform="translate(${x} ${y}) rotate(12)"><ellipse rx="7" ry="11" fill="#c8e5ed"/><path d="M-4 2q4-9 8-2M-4 5q4-9 8-3" fill="none" stroke="#6f8c9a"/></g>`).join("")}
    <g data-part="guest" opacity="0"><path d="${chair}" fill="#201920"/><g data-part="rock">${cutout("chair")}${cutout("cushion")}</g></g>
    <g data-part="platter" opacity="0" transform="translate(148 683) scale(1 .29)">
      <g data-part="spin"><circle r="51" fill="#211e20"/><circle r="42" stroke="#5a514a" stroke-width="4" stroke-dasharray="58 75" fill="none"/>
      <circle r="17" fill="#803e37"/><circle cx="7" cy="4" r="3" fill="#d2ae89"/></g></g>
    ${cutout("crank")}
    <g data-part="needle" opacity="0" stroke="#d3b991" stroke-linecap="round"><path d="m94 650 10 11 23 11" stroke-width="4"/><path d="m127 672 2 6" stroke-width="2"/></g>
    <g clip-path="url(#${id}-orb)"><g data-part="vision" opacity="0">
      <svg x="1534" y="609" width="30" height="23" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">${art}
        <g fill="#0d1017"><ellipse cx="1477" cy="270" rx="23" ry="29"/><path d="M1448 300q29-33 51 1l-14 65-61 3-38 48-14-7 27-65 43-11Z"/></g></svg></g>
      <g data-part="fog" opacity="0"><ellipse cx="1547" cy="620" rx="18" ry="10" fill="url(#${id}-mist)"/><path d="M1535 626q14-17 25-6t-21 5" fill="none" stroke="#d3d0ed" opacity=".7"/></g></g>
    <g data-part="portrait" opacity="0"><path d="${head}" fill="#34271f"/><g data-part="turnHead">${cutout("head")}
      <path data-part="blink" opacity="0" d="m1544 701 5 1m4 0 5 1" stroke="#d7baa0" stroke-width="3"/></g></g>`;
}

export function mount(host, imageUrl, preview = false) {
    const id = "parlor-" + (++sceneId);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("parlor-scene");
    svg.innerHTML = roomDrawing(id);
    svg.querySelector("image").setAttribute("href", imageUrl);
    host.prepend(svg);
    const parts = Object.fromEntries([...svg.querySelectorAll("[data-part]")].map(el => [el.dataset.part, el]));
    const sound = parlorAudio(), listeners = new AbortController();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Map(), buttons = [];
    const table = host.closest(".game-table");
    const seat = host.closest(".zone");
    const seatKey = seat?.dataset.seatId;
    if (table && !clockCounts.has(table)) { clockCounts.set(table, new Map()); }
    let clockClicks = clockCounts.get(table)?.get(seatKey) ?? 0;
    let playing = false, trackingMirror = false, trackingDoll = false, haunting = false;
    let swing;

    function later(key, delay, fn) {
        clearTimeout(timers.get(key));
        timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, delay));
    }
    function animate(part, frames, duration, origin, options = {}) {
        const el = parts[part];
        el.getAnimations().forEach(animation => animation.cancel());
        if (origin) { el.style.transformOrigin = origin; }
        return el.animate(frames, {duration, easing:"ease-in-out", ...options});
    }
    function show(part, yes) { parts[part].setAttribute("opacity", yes ? "1" : "0"); }
    function fade(part, duration, delay = 0) {
        animate(part, [{opacity:0},{opacity:.95,offset:.23},{opacity:.85,offset:.72},{opacity:0}], duration, null, {delay});
    }
    function rotate(part, angles, duration, origin, options) {
        return animate(part, angles.map(a => ({transform:`rotate(${a}deg)`})), duration, origin, options);
    }
    function startSwing() {
        swing?.cancel();
        if (!motion.matches) { swing = rotate("pendulum", [-3,3,-3], 1900, "296px 173px", {iterations:Infinity}); }
    }
    startSwing();
    motion.addEventListener("change", startSwing, {signal:listeners.signal});

    function fire(blue) {
        const color = blue ? "#58b9ff" : "#70ee8a";
        svg.style.color = parts.flames.style.color = parts.sparks.style.color = color;
        animate("flames", [{opacity:0,transform:"scaleY(.35)"},{opacity:.91,transform:"scaleY(1.14)",offset:.32},
            {opacity:.85,transform:"scaleY(.98)",offset:.68},{opacity:0,transform:"scaleY(.18)"}], 1550, "836px 303px");
        fade("face", 800, 330);
        animate("sparks", [{opacity:0},{opacity:.93,offset:.18},{opacity:0,transform:"translateY(-48px)"}], 730, null, {delay:1080});
    }
    function needleSkip() {
        animate("needle", [{opacity:1,transform:"rotate(0deg)"},{opacity:1,transform:"rotate(-17deg)"},
            {opacity:1,transform:"rotate(5deg)"},{opacity:1,transform:"rotate(0deg)"}], 370, "94px 650px");
        sound.skip();
    }
    function thirteenthClick() {
        clockClicks++;
        clockCounts.get(table)?.set(seatKey, clockClicks);
        return clockClicks % 13 === 0;
    }
    function clock() {
        sound.chime();
        swing?.pause();
        fade("hands", 1450);
        rotate("ticks", [0,-6,-12,-18], 1200, "288px 105px", {easing:"steps(3, end)"});
        later("clock", 1450, () => { if (!motion.matches) { swing?.play(); } });
        if (!thirteenthClick()) { return; }
        haunting = true;
        trackingDoll = false;
        fire(true);
        needleSkip();
        show("portrait", true);
        parts.turnHead.setAttribute("transform", "rotate(-13 1552 728)");
        sound.chime(1.55);
        later("haunt", 2550, () => { haunting = false; show("portrait", false); });
    }
    function stillMirror() {
        if (!trackingMirror) { return; }
        trackingMirror = false;
        show("wisp", false);
        fade("print", 2300);
    }
    function blink() {
        if (!trackingDoll || haunting) { return; }
        trackingDoll = false;
        animate("blink", [{opacity:0},{opacity:1},{opacity:1},{opacity:0}], 320);
        later("portrait", 340, () => { if (!trackingDoll && !haunting) { show("portrait", false); } });
    }
    function look(x, y) {
        const tilt = Math.max(-11, Math.min(11, (x - 1552) / 4 + (y - 704) / 22));
        parts.turnHead.setAttribute("transform", `rotate(${tilt} 1553 726)`);
    }
    function lift() {
        playing = false;
        sound.lift();
        parts.spin.getAnimations().forEach(a => a.cancel());
        show("platter", false);
        show("needle", false);
        animate("needle", [{opacity:1,transform:"rotate(0deg)"},{opacity:.9,transform:"rotate(-22deg)"},{opacity:0,transform:"rotate(-24deg)"}], 340, "94px 650px");
    }
    function record() {
        if (playing) { clearTimeout(timers.get("record")); lift(); return; }
        playing = true;
        sound.waltz();
        show("platter", true);
        show("needle", true);
        animate("crank", [{transform:"scaleY(1)"},{transform:"scaleY(-.8)"},{transform:"scaleY(1)"}], 400, "233px 705px", {iterations:2});
        rotate("spin", [0,360], 1050, "0px 0px", {iterations:Infinity,easing:"linear"});
        later("record", 5150, lift);
    }
    function activate(name, x, y) {
        if (name !== "doll") { blink(); }
        if (name !== "mirror") { stillMirror(); }
        if (motion.matches) {
            // Retain the existing motion preference while allowing the three sound-making props.
            if (name === "clock") { sound.chime(); if (thirteenthClick()) { sound.chime(1.55); } }
            if (name === "window") { sound.knock(); }
            if (name === "record") {
                if (playing) { sound.lift(); } else { sound.waltz(); later("record",5150,() => { playing = false; }); }
                playing = !playing;
            }
            return;
        }
        switch (name) {
            case "clock": clock(); break;
            case "mirror":
                trackingMirror = true; show("wisp", true);
                parts.wisp.setAttribute("transform", `translate(${x} ${y})`);
                later("mirror", 1800, stillMirror); break;
            case "fire": fire(haunting); break;
            case "window":
                sound.knock();
                for (let i=0; i<3; i++) { fade("finger"+i, 2300-i*240, i*410); }
                break;
            case "chair":
                show("guest", true);
                rotate("rock", [0,-2.6,2.1,-2.3,1.6,0], 2200, "1436px 468px");
                animate("cushion", [{transform:"translateY(0)"},{transform:"translateY(6px)",offset:.17},
                    {transform:"translateY(6px)",offset:.76},{transform:"translateY(0)"}], 2600);
                later("chair", 2620, () => show("guest", false)); break;
            case "record": record(); break;
            case "globe":
                fade("vision", 3300, 460);
                animate("fog", [{opacity:0},{opacity:.98,transform:"rotate(115deg)",offset:.28},{opacity:.16,offset:.56},
                    {opacity:.76,offset:.82},{opacity:0,transform:"rotate(265deg)"}], 3500, "1549px 621px"); break;
            case "doll":
                if (!haunting) { trackingDoll = true; show("portrait", true); look(x,y); }
                break;
        }
    }
    function position(clientX, clientY) {
        const box = svg.getBoundingClientRect();
        return [(clientX-box.left)*W/box.width, (clientY-box.top)*H/box.height];
    }
    function hit(x,y) {
        return props.find(([, ,left,top,width,height]) => x>=left && x<left+width && y>=top && y<top+height)?.[0];
    }
    const pointerSurface = preview ? host : seat;
    pointerSurface.addEventListener("pointermove", event => {
        if (!trackingDoll && !trackingMirror) { return; }
        const [x,y] = position(event.clientX,event.clientY), name = hit(x,y);
        if (trackingMirror && name === "mirror") {
            parts.wisp.setAttribute("transform", `translate(${x} ${y})`);
            later("mirror", 1800, stillMirror);
        }
        else { stillMirror(); }
        if (trackingDoll && name === "doll") { look(x,y); } else { blink(); }
    }, {signal:listeners.signal});
    pointerSurface.addEventListener("pointerleave", () => { stillMirror(); blink(); }, {signal:listeners.signal});
    if (preview) {
        for (const [name,label,x,y,w,h] of props) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "parlor-prop";
            button.title = label;
            button.setAttribute("aria-label", label);
            Object.assign(button.style, {left:x/W*100+"%", top:y/H*100+"%", width:w/W*100+"%", height:h/H*100+"%"});
            button.addEventListener("click", e => {
                activate(name, ...(e.detail ? position(e.clientX,e.clientY) : [x+w/2,y+h/2]));
                if (name === "doll" && e.pointerType === "touch") { later("touch-blink", 550, blink); }
            }, {signal:listeners.signal});
            button.addEventListener("blur", () => { stillMirror(); blink(); }, {signal:listeners.signal});
            host.append(button);
            buttons.push(button);
        }
    }
    if (!preview) {
        host.addEventListener("playmat-click", ({detail: {clientX, clientY, touch}}) => {
            const [x,y] = position(clientX,clientY), name = hit(x,y);
            if (name) { activate(name,x,y); }
            if (touch && name === "doll") { later("touch-blink", 550, blink); }
        }, {signal:listeners.signal});
    }
    return {
        destroy() {
            listeners.abort();
            timers.forEach(t => clearTimeout(t));
            svg.getAnimations({subtree:true}).forEach(a => a.cancel());
            buttons.forEach(b => b.remove());
            svg.remove();
            sound.destroy();
        }
    };
}

// One output per parlor. Short envelopes let a lifted needle cut off scheduled notes cleanly.
function parlorAudio() {
    let context, record;
    function output() {
        if (!window.AudioContext) { return null; }
        context ??= new AudioContext();
        if (context.state === "suspended") { context.resume().catch(() => {}); }
        return context;
    }
    function tone(bus, time, frequency, duration, level, type = "sine") {
        const source = context.createOscillator(), envelope = context.createGain();
        source.type = type;
        source.frequency.value = frequency;
        envelope.gain.setValueAtTime(.0001, time);
        envelope.gain.exponentialRampToValueAtTime(level, time + .012);
        envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
        source.connect(envelope).connect(bus);
        source.start(time);
        source.stop(time + duration);
        source.onended = () => { source.disconnect(); envelope.disconnect(); };
    }
    function chime(delay = 0) {
        const ctx = output();
        if (!ctx) { return; }
        const time = ctx.currentTime + delay;
        for (const [hz, tail, level] of [[262, 2.3, .12], [523, 1.4, .065], [704, .9, .045], [1113, .45, .025]]) {
            tone(ctx.destination, time, hz, tail, level);
        }
    }
    function knock() {
        const ctx = output();
        if (!ctx) { return; }
        for (const offset of [0, .41, .82]) {
            tone(ctx.destination, ctx.currentTime + offset, 126, .095, .22, "triangle");
            tone(ctx.destination, ctx.currentTime + offset, 810, .036, .055);
        }
    }
    function lift() {
        if (record) { record.disconnect(); record = null; }
    }
    function waltz() {
        const ctx = output();
        if (!ctx) { return; }
        lift();
        record = ctx.createBiquadFilter();
        record.type = "lowpass";
        record.frequency.value = 1850;
        record.connect(ctx.destination);
        const start = ctx.currentTime + .28, beat = .38;
        // Four bars in A minor, with bass on one and soft chords on two and three.
        const bars = [[45, 60, 64, 69, 72, 71], [50, 62, 65, 69, 65, 62],
            [40, 59, 64, 68, 71, 74], [45, 60, 64, 72, 71, 69]];
        const hz = midi => 440 * 2 ** ((midi - 69) / 12);
        bars.forEach(([bass, third, fifth, ...melody], i) => {
            const bar = start + i * 3 * beat;
            tone(record, bar, hz(bass), .46, .085, "triangle");
            melody.forEach((note, j) => {
                const time = bar + j * beat;
                tone(record, time, hz(note), .47, .075, "triangle");
                if (j) {
                    tone(record, time, hz(third), .21, .044);
                    tone(record, time, hz(fifth), .21, .04);
                }
            });
        });
        const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
            samples[i] = (Math.random() - .5) * (Math.random() < .0009 ? .32 : .015);
        }
        const surface = ctx.createBufferSource();
        surface.buffer = noise;
        surface.connect(record);
        surface.start();
        surface.onended = () => surface.disconnect();
    }
    function skip() {
        const ctx = output();
        if (!ctx) { return; }
        const t = ctx.currentTime;
        for (const offset of [0, .13]) { tone(ctx.destination, t + offset, 742, .09, .045, "sawtooth"); }
        if (record) {
            record.frequency.setValueAtTime(370, t);
            record.frequency.setValueAtTime(1850, t + .26);
        }
    }
    return { chime, knock, waltz, lift, skip, destroy() { lift(); context?.close().catch(() => {}); } };
}
