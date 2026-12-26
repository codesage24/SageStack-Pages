(async function startSageStack() {
    const release = document.currentScript.dataset.release;
    if (!release) {
        await Blazor.start();
        return;
    }

    const notice = document.getElementById("release-notice");
    const parameter = "_sageRelease";
    const arrival = new URL(location.href);
    const attemptedRefresh = arrival.searchParams.has(parameter);
    if (attemptedRefresh) {
        arrival.searchParams.delete(parameter);
        history.replaceState(history.state, "", arrival);
    }

    async function latestRelease() {
        try {
            const url = new URL("release.txt", document.baseURI);
            url.searchParams.set("check", Date.now());
            const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(2000) });
            if (!response.ok) return null;
            const value = (await response.text()).trim();
            return /^[0-9a-f]{32}$/.test(value) ? value : null;
        } catch {
            return null;
        }
    }

    function refresh(version) {
        const url = new URL(location.href);
        url.searchParams.set(parameter, version + "-" + Date.now());
        location.replace(url);
    }

    // Only an arriving document may refresh automatically. A running table or editor stays open.
    function refreshStaleShell(version) {
        if (!version || version === release || attemptedRefresh) return false;
        refresh(version);
        return true;
    }

    if (refreshStaleShell(await latestRelease())) return;
    try {
        await Blazor.start();
    } catch (error) {
        // A publish can replace fingerprinted framework files between the check and startup.
        if (!refreshStaleShell(await latestRelease())) throw error;
        return;
    }

    let offered, dismissed, checking = false;
    let lastCheck = Date.now();
    async function checkWhileOpen() {
        if (document.hidden || checking || Date.now() - lastCheck < 30000) return;
        checking = true;
        lastCheck = Date.now();
        try {
            const version = await latestRelease();
            if (version) {
                offered = version;
                notice.hidden = version === release || version === dismissed;
            }
        } finally {
            checking = false;
        }
    }

    notice.querySelector("[data-update]").addEventListener("click", () => refresh(offered));
    notice.querySelector("[data-dismiss]").addEventListener("click", () => {
        dismissed = offered;
        notice.hidden = true;
    });
    document.addEventListener("visibilitychange", checkWhileOpen);
    window.addEventListener("focus", checkWhileOpen);
    window.addEventListener("pageshow", checkWhileOpen);
    window.setInterval(checkWhileOpen, 5 * 60000);
})();
