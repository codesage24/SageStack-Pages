import { lanternWisps, petalDrift, runeEcho } from "./accents.js";
import { earthshatter, overgrowth } from "./earth.js";
import { createFireEffects } from "./fire.js";
import { prism, shootingStars, stormcall } from "./light.js";
import { tidalSurge, venom } from "./liquid.js";

// Each painter expects a 150 × 210 card centered at the local origin.
// Pass normalized time from impact (0) to rest (1), and one seed per drop.
export function createEffects() {
    const { detonation, wildfire } = createFireEffects();
    return new Map([
        ["detonation",   { paint: detonation,   duration: 1230, still: .25 }],
        ["earthshatter", { paint: earthshatter, duration: 1460, still: .34 }],
        ["overgrowth",   { paint: overgrowth,   duration: 1640, still: .52 }],
        ["tidal-surge",  { paint: tidalSurge,    duration: 1380, still: .34 }],
        ["venom",        { paint: venom,         duration: 1450, still: .32 }],
        ["wildfire",     { paint: wildfire,      duration: 1460, still: .33 }],
        ["stormcall",    { paint: stormcall,     duration: 1190, still: .28 }],
        ["prism",        { paint: prism,         duration: 1440, still: .37 }],
        ["shooting-stars", { paint: shootingStars, duration: 1850, still: .42 }],
        ["petal-drift",   { paint: petalDrift,   duration: 1780, still: .44 }],
        ["rune-echo",     { paint: runeEcho,     duration: 1280, still: .42 }],
        ["lantern-wisps", { paint: lanternWisps, duration: 1850, still: .53 }]
    ]);
}
