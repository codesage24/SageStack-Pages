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
    const url = key => `url(#${id}-${key})`;
    const clip = (key, shape) => `<clipPath id="${id}-${key}">${shape}</clipPath>`;
    const path = d => `<path d="${d}" clip-rule="evenodd"/>`;
    const asset = (key, x, y, w, h) =>
        `<image data-asset="${key}.jpg" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
    const clipped = (key, content) => `<g clip-path="${url(key)}">${content}</g>`;
    const part = (key, content, hidden = false) => `<g data-part="${key}"${hidden ? ' opacity="0"' : ''}>${content}</g>`;
    const chair = "M1303 421Q1305 413 1314 416L1327 423Q1340 415 1344 386L1348 363Q1347 352 1356 346L1367 317Q1346 321 1352 305Q1358 294 1374 298Q1427 315 1447 297L1461 248Q1466 219 1491 214L1518 215Q1532 202 1547 217Q1586 224 1579 258L1553 320L1535 364L1520 439L1540 428Q1549 424 1546 435Q1519 473 1459 485Q1421 490 1393 474Q1387 462 1399 460L1417 465L1416 438Q1396 442 1372 439Q1333 450 1304 427Z M1378 318Q1405 323 1448 310L1436 338Q1404 345 1367 347Z M1353 394L1345 422Q1376 437 1414 426L1418 415Q1382 420 1353 394Z M1438 436L1434 465Q1461 469 1488 459L1502 427Q1471 442 1438 436Z";
    const head = "M1529 704Q1527 683 1544 677Q1564 671 1578 685Q1588 698 1579 711L1572 728L1563 735L1545 728L1535 722Z";
    const pendulum = "M289 173L298 171L306 229L312 229L314 248Q325 251 324 270Q322 290 306 292Q289 292 287 276Q283 260 301 253L298 234L294 233Z";
    return `<defs>
        <image id="${id}-art" width="${W}" height="${H}" preserveAspectRatio="none"/>
        ${clip("seat",path(chair))}${clip("head",path(head))}${clip("bob",path(pendulum))}
        ${clip("glass",'<ellipse cx="839" cy="66" rx="101" ry="60"/>')}
        ${clip("orb",'<circle cx="1549" cy="621" r="14"/>')}
        ${clip("disc",'<circle r="56"/>')}
        ${clip("arm",path("M76 649Q91 653 105 651Q110 643 118 652Q125 668 108 671Q104 666 105 663L83 667L82 685L75 685Z"))}
        ${clip("handle",path("M232 703Q248 696 254 703L258 723L268 728Q288 716 296 722Q304 734 287 737L267 735L254 731L248 706L234 712Z"))}
        ${clip("dial",'<ellipse cx="288" cy="105" rx="23" ry="28"/>')}
        <radialGradient id="${id}-feather"><stop offset=".45" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
        <mask id="${id}-light" maskUnits="userSpaceOnUse" x="575" y="190" width="532" height="255">
          <ellipse cx="837" cy="292" rx="116" ry="100" fill="${url("feather")}"/><ellipse cx="839" cy="345" rx="235" ry="65" fill="${url("feather")}"/></mask>
        <radialGradient id="${id}-cloud"><stop stop-color="#0d1925" stop-opacity=".73"/><stop offset="1" stop-color="#14202c" stop-opacity="0"/></radialGradient>
        <mask id="${id}-velvet"><ellipse cx="1396" cy="367" rx="53" ry="21" fill="${url("feather")}"/></mask>
        <mask id="${id}-silver"><ellipse cx="855" cy="59" rx="53" ry="41" fill="${url("feather")}"/></mask>
        <filter id="${id}-jade" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".15 .17 .05 0 0  .85 .18 .09 0 0  .38 .40 .13 0 0  0 0 0 1 0"/></filter>
        <filter id="${id}-ice" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".20 .13 .05 0 0  .56 .31 .10 0 0  .92 .16 .09 0 0  0 0 0 1 0"/></filter>
    </defs>
    ${art}
    ${part("moonshade",`<ellipse cx="1540" cy="102" rx="360" ry="270" fill="${url("cloud")}"/><ellipse cx="1280" cy="402" rx="270" ry="120" transform="rotate(-26 1280 402)" fill="${url("cloud")}"/>`,true)}
    ${clipped("bob",asset("clock-plate",277,163,59,138))}
    ${part("pendulum",clipped("bob",art))}
    ${part("hands",clipped("dial",part("ticks",art)),true)}
    ${clipped("glass",part("mirrorPlate",asset("mirror-plate",731,5,218,126),true)
        + part("wisp",`<g mask="${url("silver")}">${art}</g>`,true)
        + part("print",asset("contact",814,43,52,62),true))}
    <g mask="${url("light")}">${part("flames",`<g data-part="temperature" filter="${url("jade")}">${art}</g>`,true)}</g>
    ${part("face",asset("apparition",802,219,76,76),true)}
    ${part("sparks",Array.from({length:7},(_,i)=>`<path d="M${794+i*12} ${273+7*Math.sin(i*2)}l-1.2 2.3" stroke="#ffe8b6" stroke-width="1.2"/>`).join(""),true)}
    ${[[1430,101],[1450,90],[1470,104]].map(([x,y],i)=>part("finger"+i,`<g transform="rotate(${i*9-9} ${x} ${y})">${asset("finger",x,y,15,23)}</g>`,true)).join("")}
    ${part("guest",clipped("seat",asset("chair-plate",1290,200,305,298))
        + part("rock",clipped("seat",art)+`<g mask="${url("velvet")}">${part("cushion",art)}</g>`),true)}
    ${part("platter",`<g transform="translate(148 683) scale(1 .32)">${clipped("disc",part("spin",`<g transform="scale(1 3.125) translate(-148 -683)">${art}</g>`))}</g>`,true)}
    ${part("crank",clipped("handle",art))}
    ${part("needle",clipped("arm",art),true)}
    ${clipped("orb",part("vision",asset("vision",1533,604,32,33),true)+part("fog",asset("apparition",1534,598,26,36),true))}
    ${part("portrait",clipped("head",asset("shelf-plate",1520,669,70,74)) + part("turnHead",clipped("head",art)
       + '<path data-part="blink" opacity="0" d="M1544.8 699.1q2.2-1.4 4.6 1.1m4.0.3q2.5-.6 4.9 1.0" fill="none" stroke="#bc9178" stroke-width="1.8"/>'),true)}`;
}


export function mount(host, imageUrl, preview = false, assets = null) {
    const id = "parlor-" + (++sceneId);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("parlor-scene");
    svg.innerHTML = roomDrawing(id);
    svg.querySelector("image").setAttribute("href", imageUrl);
    for (const image of svg.querySelectorAll("image[data-asset]")) {
        const source = assets?.[image.dataset.asset];
        if (source) { image.setAttribute("href", source); }
    }
    host.prepend(svg);
    const parts = Object.fromEntries([...svg.querySelectorAll("[data-part]")].map(el => [el.dataset.part, el]));
    const sound = parlorAudio(assets), listeners = new AbortController();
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
        if (!motion.matches) { swing = rotate("pendulum", [-1.8,1.8,-1.8], 2180, "296px 173px", {iterations:Infinity}); }
    }
    startSwing();
    motion.addEventListener("change", () => {
        if (motion.matches) {
            timers.forEach(clearTimeout);
            timers.clear();
            svg.getAnimations({subtree:true}).forEach(a => a.cancel());
            for (const name of ["wisp","mirrorPlate","guest","portrait","platter","needle"]) { show(name, false); }
            playing = trackingMirror = trackingDoll = haunting = false;
            sound.lift();
        }
        startSwing();
    }, {signal:listeners.signal});

    function fire(blue) {
        parts.temperature.setAttribute("filter", `url(#${id}-${blue ? "ice" : "jade"})`);
        animate("flames", [{opacity:0},{opacity:.83,offset:.22},{opacity:.7,offset:.39},
            {opacity:.96,offset:.53},{opacity:.77,offset:.68},{opacity:0}], 2450);
        animate("face", [{opacity:0,transform:"translateY(5px)"},{opacity:.72,offset:.48},
            {opacity:.38,offset:.73},{opacity:0,transform:"translateY(-9px)"}], 2150);
        animate("sparks", [{opacity:0},{opacity:.65,offset:.15},{opacity:0,transform:"translate(4px,-28px)"}],
            890, null, {delay:1250});
    }
    function needleSkip() {
        animate("needle", [{opacity:1,transform:"rotate(0deg)"},{opacity:1,transform:"rotate(-4deg)"},
            {opacity:1,transform:"rotate(2deg)"},{opacity:1,transform:"rotate(0deg)"}], 370, "94px 650px");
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
        fade("hands", 1850);
        rotate("ticks", [0,-6,-12,-18], 1000, "288px 105px", {easing:"steps(1, end)", fill:"forwards"});
        later("clock", 1450, () => { if (!motion.matches) { swing?.play(); } });
        if (!thirteenthClick()) { return; }
        haunting = true;
        trackingDoll = false;
        fade("moonshade", 3100);
        fire(true);
        later("skip", 320, needleSkip);
        show("portrait", true);
        parts.turnHead.style.transform = "rotate(0deg)";
        later("turn-toward-clock", 480, () => { parts.turnHead.style.transform = "rotate(-7deg) skewX(-3deg)"; });
        later("extra-chime", 1550, sound.chime);
        later("haunt", 2550, () => { haunting = false; show("portrait", false); });
    }
    function stillMirror() {
        if (!trackingMirror) { return; }
        trackingMirror = false;
        show("wisp", false);
        show("mirrorPlate", false);
        fade("print", 3600);
    }
    function blink() {
        if (!trackingDoll || haunting) { return; }
        trackingDoll = false;
        animate("blink", [{opacity:0},{opacity:1},{opacity:1},{opacity:0}], 320);
        later("portrait", 340, () => { if (!trackingDoll && !haunting) { show("portrait", false); } });
    }
    function look(x, y) {
        const lean = Math.max(-1, Math.min(1, (x - 1552) / 39 + (y - 704) / 155));
        parts.turnHead.style.transform = `rotate(${lean * 4.8}deg) skewX(${lean * 2.6}deg)`;
    }
    function followReflection(x, y) {
        const dx = Math.max(-94, Math.min(32, x - 876)) * .72;
        const dy = Math.max(-26, Math.min(55, y - 42)) * .64;
        parts.wisp.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    function lift() {
        playing = false;
        sound.lift();
        parts.spin.getAnimations().forEach(a => a.cancel());
        show("platter", false);
        show("needle", false);
        animate("needle", [{opacity:1,transform:"rotate(0deg)"},{opacity:.9,transform:"rotate(-5deg)"},{opacity:0,transform:"rotate(-7deg)"}], 340, "94px 650px");
    }
    function record() {
        if (playing) { clearTimeout(timers.get("record")); lift(); return; }
        playing = true;
        sound.waltz();
        show("platter", true);
        show("needle", true);
        animate("crank", [{transform:"scaleY(1)"},{transform:"scaleY(.56)"},{transform:"scaleY(1)"}], 400, "233px 705px", {iterations:2});
        rotate("spin", [0,360], 1050, "0px 0px", {iterations:Infinity,easing:"linear"});
        later("record", 5150, lift);
    }
    function activate(name, x, y) {
        if (name !== "doll") { blink(); }
        if (name !== "mirror") { stillMirror(); }
        if (motion.matches) {
            // Retain the existing motion preference while allowing the three sound-making props.
            if (name === "clock") { sound.chime(); if (thirteenthClick()) { later("extra-chime", 1550, sound.chime); } }
            if (name === "window") { sound.knock(); }
            if (name === "record") {
                if (playing) { clearTimeout(timers.get("record")); sound.lift(); } else { sound.waltz(); later("record",5150,() => { playing = false; }); }
                playing = !playing;
            }
            return;
        }
        switch (name) {
            case "clock": clock(); break;
            case "mirror":
                trackingMirror = true; show("mirrorPlate", true); show("wisp", true);
                followReflection(x, y);
                later("mirror", 1800, stillMirror); break;
            case "fire": fire(haunting); break;
            case "window":
                sound.knock();
                for (let i=0; i<3; i++) { fade("finger"+i, 3300-i*260, i*460); }
                break;
            case "chair":
                show("guest", true);
                rotate("rock", [0,-1.55,.9,-.55,.18,0], 2860, "1436px 468px");
                animate("cushion", [{transform:"translateY(0)"},{transform:"translateY(3px)",offset:.17},
                    {transform:"translateY(3px)",offset:.76},{transform:"translateY(0)"}], 2600);
                later("chair", 2900, () => show("guest", false)); break;
            case "record": record(); break;
            case "globe":
                fade("vision", 3600, 350);
                animate("fog", [{opacity:0},{opacity:.56,transform:"translateY(4px)",offset:.28},{opacity:.16,offset:.56},
                    {opacity:.76,offset:.82},{opacity:0,transform:"translateY(-7px)"}], 3500, "1549px 621px"); break;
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
            followReflection(x, y);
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
function parlorAudio(assets) {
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
    // Load the two room recordings on their first user gesture.
    const recordings = new Map();
    function playRecording(name, volume) {
        const source = assets?.[name + ".wav"];
        if (!source) { return; }
        let clip = recordings.get(name);
        if (!clip) {
            clip = new Audio(source);
            clip.volume = volume;
            recordings.set(name, clip);
        }
        clip.currentTime = 0;
        clip.play().catch(() => {});
    }
    function chime() { playRecording("clock", .55); }
    function knock() { playRecording("window", .62); }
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
    return { chime, knock, waltz, lift, skip, destroy() { lift(); recordings.forEach(clip => clip.pause()); context?.close().catch(() => {}); } };
}
