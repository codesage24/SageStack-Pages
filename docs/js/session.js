const storageKey = "SageStack.Session";
const ticketKey = "SageStack.AccessTicket";
const discordKey = "SageStack.DiscordFlow";
const expired = "expired";
let authRoot, receiver, sessionId, ticket, timer;

function locked(action) {
    return navigator.locks.request(storageKey, action);
}

function isCurrent(value) {
    return typeof value?.accessToken === "string" && value.accessToken.length > 0 &&
        Date.parse(value.expiresUtc) > Date.now();
}

async function post(action, body, bearer) {
    const headers = { "X-SageStack-Session": "1", "Content-Type": "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    return fetch(new URL(action, authRoot), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
        headers,
        body: JSON.stringify(body ?? {})
    });
}

async function apply(id, next) {
    clearTimeout(timer);
    sessionId = id;
    ticket = next;
    if (next) {
        sessionStorage.setItem(ticketKey, JSON.stringify({ id, ticket: next }));
        timer = setTimeout(() => getToken(), Math.max(1, Date.parse(next.expiresUtc) - Date.now()));
    } else {
        sessionStorage.removeItem(ticketKey);
    }
    await receiver.invokeMethodAsync("SessionUpdated", next?.account ?? null, next?.accessToken ?? null, id === expired);
}

async function readTicket(response, account) {
    const value = await response.json();
    account ??= value?.account;
    if (!response.ok || !isCurrent(value) || typeof account !== "string" || !account.trim()) {
        throw new Error("Invalid SageNet session");
    }
    return { account, accessToken: value.accessToken, expiresUtc: value.expiresUtc };
}

async function acceptSignIn(response, account) {
    const next = await readTicket(response, account);
    const id = JSON.stringify({ account: next.account, id: crypto.randomUUID() });
    localStorage.setItem(storageKey, id);
    await apply(id, next);
}

async function renew(rejectedToken) {
    const id = localStorage.getItem(storageKey);
    if (!id || id === expired) {
        if (sessionId !== id || ticket) {
            await apply(id, null);
        }
        return null;
    }
    if (id === sessionId && isCurrent(ticket) && ticket.accessToken !== rejectedToken) {
        return ticket.accessToken;
    }

    if (!ticket) {
        await receiver.invokeMethodAsync("SessionRestoring");
    }
    let next;
    try {
        const { account } = JSON.parse(id);
        const response = await post("refresh");
        if (response.status === 401 || response.status === 403) {
            localStorage.setItem(storageKey, expired);
            await apply(expired, null);
            return null;
        }
        next = await readTicket(response, account);
    } catch {
        await apply(id, null);
        return null;
    }
    await apply(id, next);
    return next.accessToken;
}

export function getToken(rejectedToken = null) {
    return locked(() => renew(rejectedToken));
}

export async function initialize(base, dotnet) {
    authRoot = new URL("api/auth/", base);
    receiver = dotnet;
    window.addEventListener("storage", event => {
        if (event.key === storageKey || event.key === null) {
            getToken();
        }
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            getToken();
        }
    });
    await locked(async () => {
        if (sessionStorage.getItem("SageStack.Auth")) {
            sessionStorage.removeItem("SageStack.Auth");
            if (!localStorage.getItem(storageKey)) {
                localStorage.setItem(storageKey, expired);
            }
        }
        const id = localStorage.getItem(storageKey);
        let cached;
        try {
            cached = JSON.parse(sessionStorage.getItem(ticketKey));
        } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
        }
        if (id && id !== expired && cached?.id === id && isCurrent(cached.ticket)) {
            await apply(id, cached.ticket);
        } else {
            sessionStorage.removeItem(ticketKey);
            await renew();
        }
    });
}

export function authenticate(account, password, email) {
    return locked(async () => {
        const registering = email !== null;
        if (!registering && sessionId === localStorage.getItem(storageKey) &&
            isCurrent(ticket) && ticket.account === account) {
            return null;
        }
        const body = registering ? { username: account, email, password } : { emailOrUsername: account, password };
        const response = await post(registering ? "register" : "login", body);
        if (registering && response.status === 409) {
            return "An account with this email already exists.";
        }
        if (registering && response.status === 400) {
            const reason = (await response.text()).replace(/^"|"$/g, "");
            return reason === "That username is already taken." ? reason : "Check your username, email and password (at least 8 characters).";
        }
        if (response.status === 401 || response.status === 403) {
            return "Check your email or username and password.";
        }
        if (!response.ok) {
            return "SageNet could not sign you in. Please try again.";
        }
        await acceptSignIn(response, account);
        return null;
    });
}

function base64Url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function returnPath(value) {
    // Preserve game invitations, but never replay a password reset or a callback.
    const url = new URL(value || "/", location.origin);
    if (url.origin !== location.origin || url.pathname.startsWith("//") ||
        /^\/(discord-callback|forgot-password|reset-password)\/?$/i.test(url.pathname)) return "/";
    return url.pathname + url.search + url.hash;
}

export function startDiscord(passwordForm = null) {
    return locked(async () => {
        const linking = passwordForm !== null;
        const id = localStorage.getItem(storageKey);
        let bearer;
        if (linking) {
            if (id !== sessionId || !(bearer = await renew())) {
                return "Sign in again before linking Discord.";
            }
        } else if (id !== sessionId || ticket) {
            return "Your sign-in session changed. Open the account menu and try again.";
        }
        const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
        const challenge = base64Url(new Uint8Array(digest));
        const body = { client: "sagestack", challenge };
        if (linking) body.password = new FormData(passwordForm).get("password");
        const response = await post(linking ? "discord/link" : "discord/start", body, bearer);
        if (linking && response.status === 401) return "Check your SageNet password and try again.";
        if (response.status === 409) return "This account already has a Discord connection.";
        if (response.status === 429) return "Too many attempts. Wait a few minutes and try again.";
        if (!response.ok) return "Discord sign-in is unavailable. Please try again later.";

        const { authorizeUrl } = await response.json();
        const url = new URL(authorizeUrl);
        if (url.origin !== "https://discord.com" || url.pathname !== "/oauth2/authorize" || url.username || url.password) {
            return "SageNet could not open Discord authorization.";
        }
        sessionStorage.setItem(discordKey, JSON.stringify({
            verifier, linking, id, returnPath: linking ? "/account" : returnPath(location.href)
        }));
        location.assign(url.href);
        return null;
    });
}

export function completeDiscord() {
    const result = new URLSearchParams(location.hash.slice(1));
    history.replaceState(history.state, "", location.pathname + location.search);
    const flow = JSON.parse(sessionStorage.getItem(discordKey));
    sessionStorage.removeItem(discordKey);
    const linking = flow?.linking === true;
    const destination = returnPath(flow?.returnPath);
    const finish = error => ({ error, returnPath: destination, linking });
    const expiredMessage = "This Discord request expired or was already used. Start again from SageStack.";
    if (!flow?.verifier) return finish(expiredMessage);
    if (result.has("error")) {
        switch (result.get("error")) {
            case "cancelled": return finish("Discord authorization was cancelled.");
            case "expired": return finish(expiredMessage);
            default: return finish("Discord sign-in is unavailable. Please try again later.");
        }
    }
    const code = result.get("ticket");
    if (!code) return finish(expiredMessage);

    return locked(async () => {
        if (flow.id !== localStorage.getItem(storageKey)) {
            return finish("Your SageNet session changed. Start the Discord connection again.");
        }
        const bearer = linking ? await renew() : null;
        if (linking && !bearer) return finish("Sign in again to finish linking Discord.");
        try {
            const response = await post("discord/complete", { ticket: code, verifier: flow.verifier }, bearer);
            if (linking && response.status === 204) return finish(null);
            if (!linking && response.status === 200) {
                await acceptSignIn(response);
                return finish(null);
            }
            if (!linking && response.status === 403) {
                return finish("This Discord account hasn't been linked yet. Sign in with your SageNet password, then link Discord in Account settings.");
            }
            if (response.status === 409) return finish("Could not link these accounts. Check your Discord connection in Account settings and confirm your SageNet password again.");
            if (response.status === 401) return finish("Sign in again and restart the Discord connection.");
            if (response.status === 400 || response.status === 410) return finish(expiredMessage);
            return finish("SageNet could not finish the Discord connection. Please try again.");
        } catch {
            return finish("Could not finish the Discord connection. Check your connection and try again.");
        }
    });
}

export function signOut() {
    return locked(async () => {
        try {
            await post("logout");
        } finally {
            localStorage.removeItem(storageKey);
            await apply(null, null);
        }
    });
}
