const storageKey = "SageStack.Session";
const expired = "expired";
const renewalLead = 60000;
let authRoot, receiver, sessionId, ticket, timer;

function locked(action) {
    return navigator.locks.request(storageKey, action);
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
    if (ticket) {
        const remaining = Date.parse(ticket.expiresUtc) - Date.now();
        timer = setTimeout(() => getToken(), Math.max(1, remaining - Math.min(renewalLead, remaining / 2)));
    }
    await receiver.invokeMethodAsync("SessionUpdated", next?.account ?? null, next?.accessToken ?? null, id === expired);
}

async function readTicket(response, account) {
    const value = await response.json();
    if (!response.ok || !value?.accessToken || !(Date.parse(value.expiresUtc) > Date.now())) {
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
    if (id === sessionId && ticket && ticket.accessToken !== rejectedToken &&
        Date.parse(ticket.expiresUtc) - Date.now() > renewalLead) {
        return ticket.accessToken;
    }

    if (!ticket) {
        await receiver.invokeMethodAsync("SessionRestoring");
    }
    let next;
    try {
        const { account } = JSON.parse(id);
        next = await readTicket(await post("refresh"), account);
    } catch {
        localStorage.setItem(storageKey, expired);
        await apply(expired, null);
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
        await renew();
    });
}

export function authenticate(account, password, email) {
    return locked(async () => {
        const registering = email !== null;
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
