window.getElementRect = (element) => {
    if (!element) {
        return null;
    }
    const rect = element.getBoundingClientRect();
    return {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
    };
};



window.sageStack = {
    takePasswordResetToken() {
        const params = new URLSearchParams(location.hash.slice(1));
        const token = params.get("token");
        history.replaceState(history.state, "", location.pathname + location.search);
        return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
    },
    restoreAppearances(owner, choices) {
        for (const [category, id] of Object.entries(choices)) {
            const match = /^(Playmat|CardBack|Avatar|Pet|VictoryScreen|DefeatScreen-([a-zA-Z0-9-]+)|BattlefieldEntrance-(card|commander))$/.exec(category);
            if (!match) continue;
            const slot = match[2] ?? match[3];
            const kind = slot ? category.slice(0, category.indexOf("-")) : category;
            const key = "SageStack." + kind + "/" + encodeURIComponent(owner) + (slot ? "/" + encodeURIComponent(slot) : "");
            if (id === null) localStorage.removeItem(key);
            else localStorage.setItem(key, id);
        }
    },
    screenPreferences(victoryKey, defeatPrefix) {
        const screens = Object.create(null);
        const victory = localStorage.getItem(victoryKey);
        if (victory) screens.victory = victory;
        for (const key of Object.keys(localStorage)) {
            if (!key.startsWith(defeatPrefix)) continue;
            const id = localStorage.getItem(key);
            if (id) screens[key.slice(defeatPrefix.length)] = id;
        }
        return screens;
    },
    clearPreferenceIfEqual(key, previous) {
        if (localStorage.getItem(key) === previous) { localStorage.removeItem(key); }
    }
};

async function deckFingerprint(json) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(json));
    return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, "0")).join("");
}

window.sageDecks = {
    recoveries(prefix) {
        return Object.keys(localStorage).filter(key => key.startsWith(prefix))
            .map(key => localStorage.getItem(key)).filter(value => value !== null);
    },

    writeRecovery(key, json, previousKey) {
        // An acknowledgement from another tab can only remove its own snapshot.
        localStorage.setItem(key, json);
        if (previousKey) localStorage.removeItem(previousKey);
    },

    async openMenu(id, x, y) {
        const { showMenu } = await import("./contextMenu.js");
        const menu = document.getElementById(id);
        if (menu) showMenu(menu, x, y);
    },

    list(owner) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        return Object.keys(localStorage)
            .filter(key => key.startsWith(prefix))
            .map(key => localStorage.getItem(key))
            .filter(value => value !== null);
    },

    async migrate(owner, id, revision, json, upload) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        const key = prefix + id;
        return navigator.locks.request(prefix, async () => {
            const original = localStorage.getItem(key);
            if (original === null || (JSON.parse(original).revision ?? 0) !== revision) return "conflict";
            const pending = "SageStack.DeckMigration/" + encodeURIComponent(owner) + "/" + id;
            const previous = JSON.parse(localStorage.getItem(pending));
            const fingerprints = new Set(previous?.revision === revision ? previous.fingerprints : []);
            fingerprints.add(await deckFingerprint(json));
            localStorage.setItem(pending, JSON.stringify({ revision, fingerprints: [...fingerprints] }));
            if (!await upload.invokeMethodAsync("ConfirmUpload")) return "failed";
            if (localStorage.getItem(key) !== original) return "conflict";
            localStorage.removeItem(key);
            localStorage.removeItem(pending);
            return "saved";
        });
    },

    async finishMigration(owner, id, confirmedJson) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        const pending = "SageStack.DeckMigration/" + encodeURIComponent(owner) + "/" + id;
        return navigator.locks.request(prefix, async () => {
            const intent = JSON.parse(localStorage.getItem(pending));
            const local = JSON.parse(localStorage.getItem(prefix + id));
            if (!intent || !local || (local.revision ?? 0) !== intent.revision || !intent.fingerprints.includes(await deckFingerprint(confirmedJson))) return false;
            localStorage.removeItem(prefix + id);
            localStorage.removeItem(pending);
            return true;
        });
    },

    remoteVersion(owner) {
        return localStorage.getItem("SageStack.RemoteDeckChange/" + encodeURIComponent(owner));
    },

    notifyRemoteChange(owner) {
        const key = "SageStack.RemoteDeckChange/" + encodeURIComponent(owner);
        const previous = localStorage.getItem(key);
        const next = crypto.randomUUID();
        localStorage.setItem(key, next);
        return [previous, next];
    },

    async cacheAlchemyCount(owner, id, revision, count) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        const key = prefix + id;
        await navigator.locks.request(prefix, () => {
            const deck = JSON.parse(localStorage.getItem(key));
            if (deck && deck.revision === revision && deck.alchemyCount == null) {
                deck.alchemyCount = count;
                localStorage.setItem(key, JSON.stringify(deck));
            }
        });
    },

    async change(owner, id, revision, json, maxDecks) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        const key = prefix + id;
        return navigator.locks.request(prefix, () => {
            const saved = localStorage.getItem(key);
            const currentRevision = saved === null ? 0 : (JSON.parse(saved).revision ?? 0);
            if (currentRevision !== revision) {
                return "conflict";
            }
            if (saved === null && json !== null && Object.keys(localStorage).filter(k => k.startsWith(prefix)).length >= maxDecks) {
                return "limit";
            }

            if (json === null) {
                localStorage.removeItem(key);
            }
            else {
                localStorage.setItem(key, json);
            }
            localStorage.removeItem("SageStack.DeckMigration/" + encodeURIComponent(owner) + "/" + id);
            return "saved";
        });
    }
};
