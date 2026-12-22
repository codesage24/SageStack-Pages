export function watchDeckChanges(owner, lobby) {
    const prefix = "SageStack.Decks/" + encodeURIComponent(owner) + "/";
    const remoteChange = "SageStack.RemoteDeckChange/" + encodeURIComponent(owner);
    const onStorage = event => {
        if (event.storageArea === localStorage && (event.key === null || event.key === remoteChange || event.key.startsWith(prefix))) {
            lobby.invokeMethodAsync("DecksChanged");
        }
    };
    window.addEventListener("storage", onStorage);
    return {
        stop() { window.removeEventListener("storage", onStorage); }
    };
}

export function openDecksPage() {
    const page = window.open(new URL("decks", document.baseURI), "_blank");
    if (!page) {
        return false;
    }
    // The same-origin window inherits the signed-in tab's session storage.
    page.opener = null;
    return true;
}
