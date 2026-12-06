// MingBoat Sketchbook — Web Crypto Auth (PBKDF2-SHA256 + HMAC-SHA256 JWT + Cookies)

const SESSION_COOKIE = 'mb_session';
const PBKDF2_ITERATIONS = 100000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

export function base64ToBytes(b64) {
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
    }
    return out;
}

function base64UrlEncode(bytes) {
    return bytesToBase64(bytes)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

function base64UrlDecode(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    return base64ToBytes(padded);
}

function timingSafeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a[i] ^ b[i];
    }
    return diff === 0;
}

export async function hashPassword(password) {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(String(password)),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt,
            iterations: PBKDF2_ITERATIONS,
            hash: 'SHA-256'
        },
        keyMaterial,
        256
    );
    const hashBytes = new Uint8Array(derivedBits);
    return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(hashBytes)}`;
}

export async function verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
    const iterations = Number(parts[1]);
    if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 100000) return false;

    const salt = base64ToBytes(parts[2]);
    const expected = base64ToBytes(parts[3]);
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(String(password)),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt,
            iterations,
            hash: 'SHA-256'
        },
        keyMaterial,
        expected.length * 8
    );
    return timingSafeEqual(new Uint8Array(derivedBits), expected);
}

async function importHmacKey(secret) {
    return crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign', 'verify']
    );
}

export function getJwtSecret(env) {
    if (env.JWT_SECRET && env.JWT_SECRET.length >= 16) {
        return env.JWT_SECRET;
    }
    throw new Error('JWT_SECRET environment variable is not configured');
}

export async function signJwt(payload, secret, ttlSeconds = 60 * 60 * 24 * 14) {
    const now = Math.floor(Date.now() / 1000);
    const headerPart = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
    const payloadPart = base64UrlEncode(
        encoder.encode(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }))
    );
    const signingInput = `${headerPart}.${payloadPart}`;
    const key = await importHmacKey(secret);
    const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
    const sigPart = base64UrlEncode(new Uint8Array(sigBuf));
    return `${signingInput}.${sigPart}`;
}

export async function verifyJwt(token, secret) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    try {
        const key = await importHmacKey(secret);
        const signingInput = `${parts[0]}.${parts[1]}`;
        const sigBytes = base64UrlDecode(parts[2]);
        const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(signingInput));
        if (!valid) return null;
        const payload = JSON.parse(decoder.decode(base64UrlDecode(parts[1])));
        const now = Math.floor(Date.now() / 1000);
        if (!payload.exp || payload.exp <= now) return null;
        return payload;
    } catch (_) {
        return null;
    }
}

export function parseCookies(cookieHeader) {
    const map = {};
    if (!cookieHeader) return map;
    const pairs = cookieHeader.split(';');
    for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx <= 0) continue;
        const k = pair.slice(0, idx).trim();
        const v = pair.slice(idx + 1).trim();
        map[k] = decodeURIComponent(v);
    }
    return map;
}

export function buildSessionCookie(token, request, maxAgeSeconds = 60 * 60 * 24 * 14) {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';
    const parts = [
        `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${maxAgeSeconds}`
    ];
    if (isHttps) parts.push('Secure');
    return parts.join('; ');
}

export function buildClearSessionCookie(request) {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';
    const parts = [
        `${SESSION_COOKIE}=`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=0'
    ];
    if (isHttps) parts.push('Secure');
    return parts.join('; ');
}

export async function getCurrentUser(request, env) {
    let token = '';
    const cookies = parseCookies(request.headers.get('Cookie') || '');
    if (cookies[SESSION_COOKIE]) {
        token = cookies[SESSION_COOKIE];
    } else {
        const auth = request.headers.get('Authorization') || '';
        if (auth.startsWith('Bearer ')) {
            token = auth.slice(7).trim();
        }
    }
    if (!token) return null;

    let secret;
    try {
        secret = getJwtSecret(env);
    } catch (_) {
        return null;
    }

    const payload = await verifyJwt(token, secret);
    if (!payload || !payload.sub) return null;

    const row = await env.DB.prepare(
        'SELECT id, username, email, real_name, role, status FROM users WHERE id = ?'
    )
        .bind(payload.sub)
        .first();

    if (!row || row.status !== 'approved') return null;

    return {
        id: row.id,
        username: row.username,
        email: row.email,
        realName: row.real_name,
        role: row.role,
        status: row.status
    };
}

export function toPublicUser(user) {
    if (!user) return null;
    return {
        id: user.id,
        username: user.username,
        role: user.role
    };
}
