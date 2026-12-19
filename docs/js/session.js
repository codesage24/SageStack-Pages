const storageKey = "SageStack.Session";
const ticketKey = "SageStack.AccessTicket";
const expired = "expired";
let authRoot, receiver, sessionId, ticket, timer;

function locked(action) {
    return navigator.locks.request(storageKey, action);
}

function isCurrent(value) {
    return typeof value?.accessToken === "string" && value.accessToken.length > 0 &&
        Date.parse(value.expiresUtc) > Date.now();
}

async function post(action, body) {
    return fetch(new URL(action, authRoot), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
        headers: { "X-SageStack-Session": "1", "Content-Type": "application/json" },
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
    if (!response.ok || !isCurrent(value)) {
        throw new Error("Invalid SageNet session");
    }
    return { account, accessToken: value.accessToken, expiresUtc: value.expiresUtc };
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
        const next = await readTicket(response, account);
        const id = JSON.stringify({ account, id: crypto.randomUUID() });
        localStorage.setItem(storageKey, id);
        await apply(id, next);
        return null;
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
