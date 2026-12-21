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

window.sageDecks = {
    list(owner) {
        const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
        return Object.keys(localStorage)
            .filter(key => key.startsWith(prefix))
            .map(key => localStorage.getItem(key))
            .filter(value => value !== null);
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
            const currentRevision = saved === null ? 0 : JSON.parse(saved).revision;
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
            return "saved";
        });
    }
};
