const storageKey = "SageStack.GameVolume";
const beforeMuteKey = "SageStack.GameVolumeBeforeMute";
const listeners = new Set();

function readVolume(key = storageKey, minimum = 0) {
    try {
        const saved = localStorage.getItem(key);
        const percent = Number(saved);
        if (saved?.trim() && Number.isInteger(percent) && percent >= minimum && percent <= 100) return percent;
    } catch { /* Browser storage may be unavailable. */ }
    return 50;
}

let volumePercent = readVolume();
let beforeMute = readVolume(beforeMuteKey, 1);

function applyVolume(percent) {
    volumePercent = percent;
    for (const apply of listeners) apply(percent / 100);
}

function setVolume(percent) {
    if (percent === volumePercent) return;
    if (percent === 0) beforeMute = volumePercent;
    applyVolume(percent);
    try {
        if (percent === 0) localStorage.setItem(beforeMuteKey, String(beforeMute));
        localStorage.setItem(storageKey, String(percent));
    } catch { /* Keep the setting for this visit. */ }
}

// Supply a linear gain to both media elements and Web Audio effects.
export function observeGameVolume(apply) {
    listeners.add(apply);
    apply(volumePercent / 100);
    return () => listeners.delete(apply);
}

export function bindGameSound(audio, level = 1) {
    return observeGameVolume(volume => {
        audio.volume = level * volume;
        audio.muted = volume === 0;
    });
}

export function bindGameVolumeControls(settings, signal) {
    const input = settings.querySelector("#game-volume");
    const output = settings.querySelector('output[for="game-volume"]');
    const mute = settings.querySelector(".game-mute");
    const stop = observeGameVolume(() => {
        input.value = volumePercent;
        output.value = volumePercent + "%";
        input.setAttribute("aria-valuetext", output.value);
        mute.textContent = volumePercent === 0 ? "Unmute" : "Mute";
    });
    signal.addEventListener("abort", stop, { once: true });
    input.addEventListener("input", () => setVolume(input.valueAsNumber), { signal });
    mute.addEventListener("click", () => setVolume(volumePercent === 0 ? beforeMute : 0), { signal });
}

window.addEventListener("storage", event => {
    if (event.key === beforeMuteKey || event.key === null) beforeMute = readVolume(beforeMuteKey, 1);
    if (event.key === storageKey || event.key === null) applyVolume(readVolume());
});
