import { bindParlorProp } from "./TheThirteenthChime.razor.js";
import { bindGameSound, observeGameVolume } from "../../../js/gameAudio.js";

function bindTick(host, chimeUrl) {
    if (!chimeUrl || !window.AudioContext) return () => {};
    const hand = host.querySelector(".minute-hand");
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let context, sample, strikeOffset, masterGain, stopVolume;
    let visible = false;

    async function enable() {
        if (!visible || document.hidden || !navigator.userActivation?.hasBeenActive) return;
        try {
            if (context) {
                if (context.state === "suspended") await context.resume();
                return;
            }
            context = new AudioContext();
            masterGain = context.createGain();
            masterGain.connect(context.destination);
            stopVolume = observeGameVolume(volume => { masterGain.gain.value = volume; });
            // Take just the hammer attack from the playmat's SageNet chime.
            const response = await fetch(chimeUrl, { signal });
            if (!response.ok || signal.aborted) return;
            const decoded = await context.decodeAudioData(await response.arrayBuffer());
            if (signal.aborted) return;
            const onset = decoded.getChannelData(0).findIndex(value => Math.abs(value) > 0.025);
            if (onset >= 0) {
                strikeOffset = onset / decoded.sampleRate;
                sample = decoded;
            }
        } catch { /* The clock still keeps time when audio is unavailable. */ }
    }

    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !context) void enable();
    });
    observer.observe(hand);
    document.addEventListener("click", enable, { capture: true, signal });
    document.addEventListener("keydown", enable, { capture: true, signal });
    hand.addEventListener("animationiteration", event => {
        if (!event.animationName.startsWith("clock-beat") || !visible || document.hidden ||
            host.hasAttribute("data-paused") || !sample || context.state !== "running") return;
        const now = context.currentTime;
        const source = context.createBufferSource();
        source.buffer = sample;
        source.playbackRate.value = 1.6;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        source.connect(gain).connect(masterGain);
        source.start(now, strikeOffset);
        source.stop(now + 0.025);
    }, { signal });

    return () => {
        lifetime.abort();
        observer.disconnect();
        stopVolume?.();
        context?.close().catch(() => {});
    };
}

export function mount(host, preview, chimeUrl) {
    const hit = host.querySelector(".clock-hit");
    const pauseLabel = hit.getAttribute("aria-label");
    const chime = chimeUrl ? new Audio() : null;
    const stopVolume = chime ? bindGameSound(chime, 0.55) : null;
    if (chime) {
        chime.preload = "none";
        chime.src = chimeUrl;
    }
    let minutesRewound = 0;

    function toggle() {
        const paused = host.toggleAttribute("data-paused");
        hit.setAttribute("aria-pressed", String(paused));
        hit.setAttribute("aria-label", paused ? "Restart grandfather clock" : pauseLabel);
        if (paused) {
            minutesRewound++;
            host.style.setProperty("--minute-angle", `${-6 * minutesRewound}deg`);
            host.style.setProperty("--hour-angle", `${-0.5 * minutesRewound}deg`);
            if (chime) {
                chime.currentTime = 0;
                chime.play().catch(() => {});
            }
        }
    }

    const unbind = bindParlorProp(hit, preview, toggle);
    const stopTick = bindTick(host, chimeUrl);
    return { destroy() {
        unbind();
        stopTick();
        stopVolume?.();
        if (chime) {
            chime.pause();
            chime.removeAttribute("src");
            chime.load();
        }
    } };
}
