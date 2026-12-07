// MingBoat Sketchbook — Cloudflare Worker Backend API + Static Assets Handler

import {
    bytesToBase64,
    base64ToBytes,
    hashPassword,
    verifyPassword,
    getJwtSecret,
    signJwt,
    buildSessionCookie,
    buildClearSessionCookie,
    getCurrentUser,
    toPublicUser
} from './auth.js';
import { sendApprovalNotification } from './mailer.js';
import { ensureInitialized, resetDemoContent, DEFAULT_PROFILE } from './seed.js';

const CHUNK_BYTES = 384 * 1024; // 384 KB binary -> ~512 KB base64 text per D1 row
const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

function safeJsonParse(raw, fallback) {
    if (!raw) return fallback;
    try {
        return JSON.parse(raw);
    } catch (_) {
        return fallback;
    }
}

function makeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function corsHeadersFor(request, env) {
    const origin = request.headers.get('Origin');
    if (!origin) return {};
    const allowed = String(env.ALLOWED_ORIGIN || '').trim();
    const selfOrigin = new URL(request.url).origin;
    if (origin === selfOrigin || (allowed && allowed.split(',').map(s => s.trim()).includes(origin))) {
        return {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Credentials': 'true',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Vary': 'Origin'
        };
    }
    return {};
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...extraHeaders
        }
    });
}

async function readJsonBody(request) {
    try {
        return await request.json();
    } catch (_) {
        return null;
    }
}

function encodeContentDisposition(disposition, filename) {
    const clean = String(filename || 'download').replace(/[\r\n"]/g, '_');
    const asciiFallback = clean.replace(/[^\x20-\x7E]/g, '_') || 'note';
    return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(clean)}`;
}

function mapNoteRow(row) {
    return {
        id: row.id,
        type: row.type,
        category: row.category,
        title: row.title,
        summary: row.summary || '',
        formula: row.formula || '',
        tags: safeJsonParse(row.tags_json, []),
        date: row.date,
        fileName: row.file_name || '',
        size: Number(row.size || 0),
        content: row.type === 'md' ? (row.content || '') : ''
    };
}

function mapThoughtRow(row) {
    return {
        id: row.id,
        title: row.title || '',
        content: row.content || '',
        mood: row.mood || 'tea',
        tags: safeJsonParse(row.tags_json, []),
        pinned: Boolean(row.pinned),
        images: safeJsonParse(row.images_json, []),
        createdAt: row.created_at
    };
}

function mapLifeRow(row) {
    return {
        id: row.id,
        title: row.title || '',
        category: row.category || 'daily',
        date: row.date || '',
        location: row.location || '',
        caption: row.caption || '',
        imageDataUrl: row.image_data_url || '',
        sketchKey: row.sketch_key || 'sketchDesk'
    };
}

function mapCommentRow(row, currentUser) {
    return {
        id: row.id,
        targetType: row.target_type,
        targetId: row.target_id,
        authorUsername: row.author_username,
        authorRole: row.author_role,
        content: row.content,
        createdAt: row.created_at,
        canDelete: Boolean(
            currentUser && (currentUser.role === 'admin' || currentUser.id === row.user_id)
        )
    };
}

async function savePdfChunks(env, noteId, bytes) {
    await env.DB.prepare('DELETE FROM note_pdf_chunks WHERE note_id = ?').bind(noteId).run();
    const stmts = [];
    let chunkIndex = 0;
    for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
        const slice = bytes.subarray(offset, Math.min(offset + CHUNK_BYTES, bytes.length));
        const b64 = bytesToBase64(slice);
        stmts.push(
            env.DB.prepare(
                'INSERT INTO note_pdf_chunks (note_id, chunk_index, data_b64) VALUES (?, ?, ?)'
            ).bind(noteId, chunkIndex, b64)
        );
        chunkIndex++;
        if (stmts.length >= 10) {
            await env.DB.batch(stmts.splice(0, stmts.length));
        }
    }
    if (stmts.length) {
        await env.DB.batch(stmts);
    }
}

async function loadPdfBytes(env, noteId) {
    const res = await env.DB.prepare(
        'SELECT data_b64 FROM note_pdf_chunks WHERE note_id = ? ORDER BY chunk_index ASC'
    )
        .bind(noteId)
        .all();
    const rows = res.results || [];
    if (!rows.length) return null;

    const parts = rows.map(r => base64ToBytes(r.data_b64));
    const total = parts.reduce((sum, arr) => sum + arr.length, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
        merged.set(part, offset);
        offset += part.length;
    }
    return merged;
}

async function getProfileData(env) {
    const row = await env.DB.prepare("SELECT value FROM kv WHERE key = 'profile'").first();
    return row ? safeJsonParse(row.value, DEFAULT_PROFILE) : DEFAULT_PROFILE;
}

async function getAdminSummary(env) {
    const [pendingRow, errataRow] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS cnt FROM users WHERE status = 'pending'").first(),
        env.DB.prepare("SELECT COUNT(*) AS cnt FROM errata WHERE status = 'open'").first()
    ]);
    return {
        pendingUsers: Number((pendingRow && pendingRow.cnt) || 0),
        openErrata: Number((errataRow && errataRow.cnt) || 0),
        mailConfigured: Boolean(String(env.GAS_MAIL_WEBHOOK_URL || '').trim())
    };
}

function requireLoggedIn(user, cors) {
    if (!user) {
        return jsonResponse({ error: '请先登录账号', code: 'LOGIN_REQUIRED' }, 401, cors);
    }
    return null;
}

function requireAdminUser(user, cors) {
    if (!user) {
        return jsonResponse({ error: '请先登录管理员账号', code: 'LOGIN_REQUIRED' }, 401, cors);
    }
    if (user.role !== 'admin') {
        return jsonResponse({ error: '仅管理员可执行此操作', code: 'ADMIN_REQUIRED' }, 403, cors);
    }
    return null;
}

async function handleApi(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const cors = corsHeadersFor(request, env);

    if (method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: cors });
    }

    await ensureInitialized(env);

    // ------------------------------------------------------------------
    // Health & Bootstrap
    // ------------------------------------------------------------------
    if (path === '/api/health' && method === 'GET') {
        return jsonResponse({ ok: true, version: '0.1beta' }, 200, cors);
    }

    const currentUser = await getCurrentUser(request, env);

    if (path === '/api/bootstrap' && method === 'GET') {
        const [profile, notesRes, thoughtsRes, lifeRes, commentsRes] = await Promise.all([
            getProfileData(env),
            env.DB.prepare('SELECT * FROM notes ORDER BY date DESC, created_at DESC').all(),
            env.DB.prepare('SELECT * FROM thoughts ORDER BY pinned DESC, created_at DESC').all(),
            env.DB.prepare('SELECT * FROM life_items ORDER BY date DESC, created_at DESC').all(),
            env.DB.prepare('SELECT * FROM comments ORDER BY created_at ASC').all()
        ]);

        const adminSummary = currentUser && currentUser.role === 'admin'
            ? await getAdminSummary(env)
            : null;

        return jsonResponse({
            user: toPublicUser(currentUser),
            profile,
            notes: (notesRes.results || []).map(mapNoteRow),
            thoughts: (thoughtsRes.results || []).map(mapThoughtRow),
            life: (lifeRes.results || []).map(mapLifeRow),
            comments: (commentsRes.results || []).map(r => mapCommentRow(r, currentUser)),
            adminSummary
        }, 200, cors);
    }

    // ------------------------------------------------------------------
    // Auth Routes
    // ------------------------------------------------------------------
    if (path === '/api/auth/me' && method === 'GET') {
        const adminSummary = currentUser && currentUser.role === 'admin'
            ? await getAdminSummary(env)
            : null;
        return jsonResponse({ user: toPublicUser(currentUser), adminSummary }, 200, cors);
    }

    if (path === '/api/auth/register' && method === 'POST') {
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的请求数据', code: 'BAD_JSON' }, 400, cors);

        const username = String(body.username || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const realName = String(body.realName || '').trim();
        const preferredLang = body.lang === 'en' ? 'en' : 'zh';

        if (username.length < 2 || username.length > 32 || /\s/.test(username)) {
            return jsonResponse({ error: '用户名需为 2-32 个字符且不能包含空格', code: 'INVALID_USERNAME' }, 400, cors);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
            return jsonResponse({ error: '请输入有效的邮箱地址', code: 'INVALID_EMAIL' }, 400, cors);
        }
        if (password.length < 6 || password.length > 128) {
            return jsonResponse({ error: '密码长度需在 6 到 128 位之间', code: 'INVALID_PASSWORD' }, 400, cors);
        }
        if (realName.length < 1 || realName.length > 80) {
            return jsonResponse({ error: '请填写身份信息（姓名），以便管理员确认身份', code: 'INVALID_REAL_NAME' }, 400, cors);
        }

        const existing = await env.DB.prepare(
            'SELECT username_lower, email FROM users WHERE username_lower = ? OR email = ? LIMIT 1'
        )
            .bind(username.toLowerCase(), email)
            .first();

        if (existing) {
            if (existing.username_lower === username.toLowerCase()) {
                return jsonResponse({ error: '该用户名已被使用，请更换一个', code: 'USERNAME_TAKEN' }, 409, cors);
            }
            return jsonResponse({ error: '该邮箱已提交过注册申请或已存在', code: 'EMAIL_TAKEN' }, 409, cors);
        }

        const passwordHash = await hashPassword(password);
        const now = new Date().toISOString();
        const userId = makeId('usr');

        await env.DB.prepare(
            `INSERT INTO users
             (id, username, username_lower, email, password_hash, real_name, role, status, preferred_lang, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'user', 'pending', ?, ?)`
        )
            .bind(userId, username, username.toLowerCase(), email, passwordHash, realName, preferredLang, now)
            .run();

        return jsonResponse({
            ok: true,
            code: 'PENDING_APPROVAL',
            message: '注册申请已提交，请等待管理员 MingBoat 审核通过后即可登录（通过后将自动发送邮件通知）。'
        }, 201, cors);
    }

    if (path === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的请求数据', code: 'BAD_JSON' }, 400, cors);

        const identifier = String(body.identifier || body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!identifier || !password) {
            return jsonResponse({ error: '请输入用户名/邮箱和密码', code: 'MISSING_CREDENTIALS' }, 400, cors);
        }

        const row = await env.DB.prepare(
            'SELECT * FROM users WHERE username_lower = ? OR email = ? LIMIT 1'
        )
            .bind(identifier, identifier)
            .first();

        if (!row) {
            return jsonResponse({ error: '用户名或密码错误', code: 'INVALID_CREDENTIALS' }, 401, cors);
        }

        const matched = await verifyPassword(password, row.password_hash);
        if (!matched) {
            return jsonResponse({ error: '用户名或密码错误', code: 'INVALID_CREDENTIALS' }, 401, cors);
        }

        if (row.status === 'pending') {
            return jsonResponse({
                error: '您的注册申请正在等待管理员 MingBoat 审核，审批通过后将自动发送 Gmail 通知。',
                code: 'ACCOUNT_PENDING'
            }, 403, cors);
        }
        if (row.status === 'rejected') {
            return jsonResponse({
                error: '该注册申请未通过管理员审核。',
                code: 'ACCOUNT_REJECTED'
            }, 403, cors);
        }

        const token = await signJwt({ sub: row.id, role: row.role }, getJwtSecret(env));
        const cookie = buildSessionCookie(token, request);
        const userObj = { id: row.id, username: row.username, role: row.role };
        const adminSummary = row.role === 'admin' ? await getAdminSummary(env) : null;

        return jsonResponse(
            { ok: true, user: userObj, adminSummary },
            200,
            { ...cors, 'Set-Cookie': cookie }
        );
    }

    if (path === '/api/auth/logout' && method === 'POST') {
        return jsonResponse(
            { ok: true },
            200,
            { ...cors, 'Set-Cookie': buildClearSessionCookie(request) }
        );
    }

    // ------------------------------------------------------------------
    // Profile (Admin Write)
    // ------------------------------------------------------------------
    if (path === '/api/profile' && method === 'GET') {
        const profile = await getProfileData(env);
        return jsonResponse({ profile }, 200, cors);
    }

    if (path === '/api/profile' && method === 'PUT') {
        const denied = requireAdminUser(currentUser, cors);
        if (denied) return denied;
        const body = await readJsonBody(request);
        if (!body || typeof body !== 'object') {
            return jsonResponse({ error: '无效的个人简介数据' }, 400, cors);
        }
        const now = new Date().toISOString();
        await env.DB.prepare(
            `INSERT INTO kv (key, value, updated_at) VALUES ('profile', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        )
            .bind(JSON.stringify(body), now)
            .run();
        return jsonResponse({ ok: true, profile: body }, 200, cors);
    }

    // ------------------------------------------------------------------
    // Study Notes CRUD + View + Authenticated Download
    // ------------------------------------------------------------------
    if (path === '/api/notes' && method === 'GET') {
        const res = await env.DB.prepare('SELECT * FROM notes ORDER BY date DESC, created_at DESC').all();
        return jsonResponse({ notes: (res.results || []).map(mapNoteRow) }, 200, cors);
    }

    if (path === '/api/notes' && method === 'POST') {
        const denied = requireAdminUser(currentUser, cors);
        if (denied) return denied;

        const now = new Date().toISOString();
        const today = now.slice(0, 10);
        const contentType = request.headers.get('Content-Type') || '';

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const file = form.get('file');
            if (!file || typeof file === 'string') {
                return jsonResponse({ error: '请选择要上传的 PDF 文件' }, 400, cors);
            }
            const buf = await file.arrayBuffer();
            const bytes = new Uint8Array(buf);
            if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) {
                return jsonResponse({ error: 'PDF 文件大小需在 1B 到 20MB 之间' }, 400, cors);
            }

            const id = makeId('note');
            const title = String(form.get('title') || file.name.replace(/\.pdf$/i, '')).trim() || 'PDF Note';
            const category = String(form.get('category') || 'other').trim() || 'other';
            const summary = String(form.get('summary') || '').trim();
            const formula = String(form.get('formula') || '').trim();
            const tagsRaw = String(form.get('tags') || '');
            const tags = tagsRaw ? tagsRaw.split(/[,，]/).map(s => s.trim()).filter(Boolean) : ['PDF'];
            const date = String(form.get('date') || today).trim() || today;
            const fileName = String(file.name || `${title}.pdf`).trim();

            await env.DB.prepare(
                `INSERT INTO notes
                 (id, type, category, title, summary, formula, tags_json, date, file_name, size, content, created_at, updated_at)
                 VALUES (?, 'pdf', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
            )
                .bind(id, category, title, summary, formula, JSON.stringify(tags), date, fileName, bytes.length, now, now)
                .run();

            await savePdfChunks(env, id, bytes);

            const row = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
            return jsonResponse({ ok: true, note: mapNoteRow(row) }, 201, cors);
        }

        // JSON Markdown note creation
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的笔记数据' }, 400, cors);
        const title = String(body.title || '').trim();
        const content = String(body.content || '');
        if (!title && !content.trim()) {
            return jsonResponse({ error: '请填写笔记标题或内容' }, 400, cors);
        }
        const id = makeId('note');
        const category = String(body.category || 'other').trim() || 'other';
        const summary = String(body.summary || '').trim();
        const formula = String(body.formula || '').trim();
        const tags = Array.isArray(body.tags) ? body.tags.map(s => String(s).trim()).filter(Boolean) : [];
        const date = String(body.date || today).trim() || today;
        const fileName = String(body.fileName || `${(title || 'note').replace(/[^\w\u4e00-\u9fa5-]+/g, '-').toLowerCase()}.md`);
        const size = new TextEncoder().encode(content).length;

        await env.DB.prepare(
            `INSERT INTO notes
             (id, type, category, title, summary, formula, tags_json, date, file_name, size, content, created_at, updated_at)
             VALUES (?, 'md', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(id, category, title || 'Untitled Note', summary, formula, JSON.stringify(tags), date, fileName, size, content, now, now)
            .run();

        const row = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
        return jsonResponse({ ok: true, note: mapNoteRow(row) }, 201, cors);
    }

    const noteSubMatch = path.match(/^\/api\/notes\/([^/]+)\/(pdf-view|download)$/);
    if (noteSubMatch && method === 'GET') {
        const noteId = decodeURIComponent(noteSubMatch[1]);
        const action = noteSubMatch[2];
        const note = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(noteId).first();
        if (!note) return jsonResponse({ error: '笔记不存在' }, 404, cors);

        if (action === 'download') {
            // Strictly enforce: Guests CANNOT download notes!
            const denied = requireLoggedIn(currentUser, cors);
            if (denied) return denied;

            if (note.type === 'pdf') {
                const bytes = await loadPdfBytes(env, note.id);
                if (!bytes) return jsonResponse({ error: 'PDF 数据不存在' }, 404, cors);
                const fname = note.file_name || `${note.title}.pdf`;
                return new Response(bytes, {
                    status: 200,
                    headers: {
                        'Content-Type': 'application/pdf',
                        'Content-Disposition': encodeContentDisposition('attachment', fname),
                        'Cache-Control': 'private, no-store',
                        ...cors
                    }
                });
            }

            const fname = note.file_name || `${note.title}.md`;
            return new Response(note.content || '', {
                status: 200,
                headers: {
                    'Content-Type': 'text/markdown; charset=utf-8',
                    'Content-Disposition': encodeContentDisposition('attachment', fname),
                    'Cache-Control': 'private, no-store',
                    ...cors
                }
            });
        }

        if (action === 'pdf-view') {
            if (note.type !== 'pdf') {
                return jsonResponse({ error: '该笔记不是 PDF 文件' }, 400, cors);
            }
            const bytes = await loadPdfBytes(env, note.id);
            if (!bytes) return jsonResponse({ error: 'PDF 数据不存在' }, 404, cors);
            return new Response(bytes, {
                status: 200,
                headers: {
                    'Content-Type': 'application/pdf',
                    'Content-Disposition': 'inline',
                    'X-Content-Type-Options': 'nosniff',
                    'Cache-Control': 'private, no-store',
                    ...cors
                }
            });
        }
    }

    const noteIdMatch = path.match(/^\/api\/notes\/([^/]+)$/);
    if (noteIdMatch) {
        const noteId = decodeURIComponent(noteIdMatch[1]);

        if (method === 'GET') {
            const row = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(noteId).first();
            if (!row) return jsonResponse({ error: '笔记不存在' }, 404, cors);
            return jsonResponse({ note: mapNoteRow(row) }, 200, cors);
        }

        if (method === 'PUT') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            const existing = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(noteId).first();
            if (!existing) return jsonResponse({ error: '笔记不存在' }, 404, cors);

            const now = new Date().toISOString();
            const contentType = request.headers.get('Content-Type') || '';

            if (contentType.includes('multipart/form-data')) {
                const form = await request.formData();
                const file = form.get('file');
                const title = String(form.get('title') || existing.title).trim() || existing.title;
                const category = String(form.get('category') || existing.category).trim() || existing.category;
                const summary = form.has('summary') ? String(form.get('summary') || '').trim() : existing.summary;
                const formula = form.has('formula') ? String(form.get('formula') || '').trim() : existing.formula;
                const tagsRaw = form.has('tags') ? String(form.get('tags') || '') : null;
                const tagsJson = tagsRaw !== null
                    ? JSON.stringify(tagsRaw.split(/[,，]/).map(s => s.trim()).filter(Boolean))
                    : existing.tags_json;

                let fileName = existing.file_name;
                let size = existing.size;

                if (file && typeof file !== 'string' && file.size > 0) {
                    const bytes = new Uint8Array(await file.arrayBuffer());
                    if (bytes.length > MAX_PDF_BYTES) {
                        return jsonResponse({ error: 'PDF 文件大小不能超过 20MB' }, 400, cors);
                    }
                    await savePdfChunks(env, noteId, bytes);
                    fileName = file.name || fileName;
                    size = bytes.length;
                }

                await env.DB.prepare(
                    `UPDATE notes
                     SET title = ?, category = ?, summary = ?, formula = ?, tags_json = ?, file_name = ?, size = ?, updated_at = ?
                     WHERE id = ?`
                )
                    .bind(title, category, summary, formula, tagsJson, fileName, size, now, noteId)
                    .run();
            } else {
                const body = await readJsonBody(request);
                if (!body) return jsonResponse({ error: '无效的更新数据' }, 400, cors);
                const title = String(body.title ?? existing.title).trim() || existing.title;
                const category = String(body.category ?? existing.category).trim() || existing.category;
                const summary = String(body.summary ?? existing.summary).trim();
                const formula = String(body.formula ?? existing.formula).trim();
                const tagsJson = Array.isArray(body.tags)
                    ? JSON.stringify(body.tags.map(s => String(s).trim()).filter(Boolean))
                    : existing.tags_json;
                const content = existing.type === 'md' && typeof body.content === 'string'
                    ? body.content
                    : existing.content;
                const size = existing.type === 'md'
                    ? new TextEncoder().encode(content).length
                    : existing.size;

                await env.DB.prepare(
                    `UPDATE notes
                     SET title = ?, category = ?, summary = ?, formula = ?, tags_json = ?, content = ?, size = ?, updated_at = ?
                     WHERE id = ?`
                )
                    .bind(title, category, summary, formula, tagsJson, content, size, now, noteId)
                    .run();
            }

            const updated = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(noteId).first();
            return jsonResponse({ ok: true, note: mapNoteRow(updated) }, 200, cors);
        }

        if (method === 'DELETE') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            await env.DB.batch([
                env.DB.prepare('DELETE FROM note_pdf_chunks WHERE note_id = ?').bind(noteId),
                env.DB.prepare('DELETE FROM notes WHERE id = ?').bind(noteId)
            ]);
            return jsonResponse({ ok: true }, 200, cors);
        }
    }

    // ------------------------------------------------------------------
    // Study Notes Errata (Open to ALL users to submit; Admin manages)
    // ------------------------------------------------------------------
    if (path === '/api/errata' && method === 'POST') {
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的勘误数据' }, 400, cors);

        const noteId = String(body.noteId || '').trim();
        const content = String(body.content || '').trim();
        const locationHint = String(body.locationHint || '').trim().slice(0, 120);
        const guestName = String(body.reporterName || '').trim().slice(0, 60);

        if (!noteId) return jsonResponse({ error: '请选择要勘误的笔记' }, 400, cors);
        if (!content || content.length > 2000) {
            return jsonResponse({ error: '请填写勘误具体内容（最多 2000 字）' }, 400, cors);
        }

        const note = await env.DB.prepare('SELECT id, title FROM notes WHERE id = ?').bind(noteId).first();
        if (!note) return jsonResponse({ error: '所选笔记不存在' }, 404, cors);

        const reporterUserId = currentUser ? currentUser.id : null;
        const reporterName = currentUser
            ? `@${currentUser.username}`
            : (guestName || '访客 / Guest');

        const id = makeId('err');
        const now = new Date().toISOString();

        await env.DB.prepare(
            `INSERT INTO errata
             (id, note_id, note_title, reporter_user_id, reporter_name, location_hint, content, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
        )
            .bind(id, note.id, note.title, reporterUserId, reporterName, locationHint, content, now)
            .run();

        return jsonResponse({
            ok: true,
            errata: {
                id,
                noteId: note.id,
                noteTitle: note.title,
                reporterName,
                locationHint,
                content,
                status: 'open',
                createdAt: now
            }
        }, 201, cors);
    }

    // ------------------------------------------------------------------
    // Thoughts CRUD (Admin Write)
    // ------------------------------------------------------------------
    if (path === '/api/thoughts' && method === 'POST') {
        const denied = requireAdminUser(currentUser, cors);
        if (denied) return denied;
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的随想数据' }, 400, cors);

        const title = String(body.title || '').trim();
        const content = String(body.content || '').trim();
        if (!title && !content) return jsonResponse({ error: '请填写标题或正文内容' }, 400, cors);

        const id = makeId('th');
        const now = new Date().toISOString();
        const mood = String(body.mood || 'tea');
        const tags = Array.isArray(body.tags) ? body.tags.map(s => String(s).trim()).filter(Boolean) : [];
        const pinned = body.pinned ? 1 : 0;
        const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];

        await env.DB.prepare(
            `INSERT INTO thoughts (id, title, content, mood, tags_json, pinned, images_json, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(id, title, content, mood, JSON.stringify(tags), pinned, JSON.stringify(images), now, now)
            .run();

        const row = await env.DB.prepare('SELECT * FROM thoughts WHERE id = ?').bind(id).first();
        return jsonResponse({ ok: true, thought: mapThoughtRow(row) }, 201, cors);
    }

    const thoughtIdMatch = path.match(/^\/api\/thoughts\/([^/]+)$/);
    if (thoughtIdMatch) {
        const thoughtId = decodeURIComponent(thoughtIdMatch[1]);
        if (method === 'PUT') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            const existing = await env.DB.prepare('SELECT * FROM thoughts WHERE id = ?').bind(thoughtId).first();
            if (!existing) return jsonResponse({ error: '随想不存在' }, 404, cors);
            const body = await readJsonBody(request);
            if (!body) return jsonResponse({ error: '无效的更新数据' }, 400, cors);

            const now = new Date().toISOString();
            const title = body.title !== undefined ? String(body.title).trim() : existing.title;
            const content = body.content !== undefined ? String(body.content).trim() : existing.content;
            const mood = body.mood !== undefined ? String(body.mood) : existing.mood;
            const tagsJson = Array.isArray(body.tags) ? JSON.stringify(body.tags) : existing.tags_json;
            const pinned = body.pinned !== undefined ? (body.pinned ? 1 : 0) : existing.pinned;
            const imagesJson = Array.isArray(body.images) ? JSON.stringify(body.images.slice(0, 4)) : existing.images_json;

            await env.DB.prepare(
                `UPDATE thoughts
                 SET title = ?, content = ?, mood = ?, tags_json = ?, pinned = ?, images_json = ?, updated_at = ?
                 WHERE id = ?`
            )
                .bind(title, content, mood, tagsJson, pinned, imagesJson, now, thoughtId)
                .run();

            const updated = await env.DB.prepare('SELECT * FROM thoughts WHERE id = ?').bind(thoughtId).first();
            return jsonResponse({ ok: true, thought: mapThoughtRow(updated) }, 200, cors);
        }

        if (method === 'DELETE') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            await env.DB.batch([
                env.DB.prepare("DELETE FROM comments WHERE target_type = 'thought' AND target_id = ?").bind(thoughtId),
                env.DB.prepare('DELETE FROM thoughts WHERE id = ?').bind(thoughtId)
            ]);
            return jsonResponse({ ok: true }, 200, cors);
        }
    }

    // ------------------------------------------------------------------
    // Life Sharing CRUD (Admin Write)
    // ------------------------------------------------------------------
    if (path === '/api/life' && method === 'POST') {
        const denied = requireAdminUser(currentUser, cors);
        if (denied) return denied;
        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的生活记录数据' }, 400, cors);

        const title = String(body.title || '').trim();
        const caption = String(body.caption || '').trim();
        if (!title && !caption) return jsonResponse({ error: '请填写标题或配文' }, 400, cors);

        const id = makeId('life');
        const now = new Date().toISOString();
        const category = String(body.category || 'daily');
        const date = String(body.date || now.slice(0, 10));
        const location = String(body.location || '').trim();
        const imageDataUrl = String(body.imageDataUrl || '');
        const sketchKey = String(body.sketchKey || 'sketchDesk');

        await env.DB.prepare(
            `INSERT INTO life_items
             (id, title, category, date, location, caption, image_data_url, sketch_key, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(id, title || 'Untitled Moment', category, date, location, caption, imageDataUrl, sketchKey, now, now)
            .run();

        const row = await env.DB.prepare('SELECT * FROM life_items WHERE id = ?').bind(id).first();
        return jsonResponse({ ok: true, item: mapLifeRow(row) }, 201, cors);
    }

    const lifeIdMatch = path.match(/^\/api\/life\/([^/]+)$/);
    if (lifeIdMatch) {
        const lifeId = decodeURIComponent(lifeIdMatch[1]);
        if (method === 'PUT') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            const existing = await env.DB.prepare('SELECT * FROM life_items WHERE id = ?').bind(lifeId).first();
            if (!existing) return jsonResponse({ error: '生活记录不存在' }, 404, cors);
            const body = await readJsonBody(request);
            if (!body) return jsonResponse({ error: '无效的更新数据' }, 400, cors);

            const now = new Date().toISOString();
            await env.DB.prepare(
                `UPDATE life_items
                 SET title = ?, category = ?, date = ?, location = ?, caption = ?, image_data_url = ?, sketch_key = ?, updated_at = ?
                 WHERE id = ?`
            )
                .bind(
                    String(body.title ?? existing.title).trim() || existing.title,
                    String(body.category ?? existing.category),
                    String(body.date ?? existing.date),
                    String(body.location ?? existing.location).trim(),
                    String(body.caption ?? existing.caption).trim(),
                    body.imageDataUrl !== undefined ? String(body.imageDataUrl) : existing.image_data_url,
                    String(body.sketchKey ?? existing.sketch_key),
                    now,
                    lifeId
                )
                .run();

            const updated = await env.DB.prepare('SELECT * FROM life_items WHERE id = ?').bind(lifeId).first();
            return jsonResponse({ ok: true, item: mapLifeRow(updated) }, 200, cors);
        }

        if (method === 'DELETE') {
            const denied = requireAdminUser(currentUser, cors);
            if (denied) return denied;
            await env.DB.batch([
                env.DB.prepare("DELETE FROM comments WHERE target_type = 'life' AND target_id = ?").bind(lifeId),
                env.DB.prepare('DELETE FROM life_items WHERE id = ?').bind(lifeId)
            ]);
            return jsonResponse({ ok: true }, 200, cors);
        }
    }

    // ------------------------------------------------------------------
    // Comments (Thoughts & Life — Public Read, Logged-in Write)
    // ------------------------------------------------------------------
    if (path === '/api/comments' && method === 'GET') {
        const targetType = url.searchParams.get('targetType');
        const targetId = url.searchParams.get('targetId');
        let res;
        if (targetType && targetId) {
            res = await env.DB.prepare(
                'SELECT * FROM comments WHERE target_type = ? AND target_id = ? ORDER BY created_at ASC'
            )
                .bind(targetType, targetId)
                .all();
        } else {
            res = await env.DB.prepare('SELECT * FROM comments ORDER BY created_at ASC').all();
        }
        return jsonResponse({
            comments: (res.results || []).map(r => mapCommentRow(r, currentUser))
        }, 200, cors);
    }

    if (path === '/api/comments' && method === 'POST') {
        const denied = requireLoggedIn(currentUser, cors);
        if (denied) return denied;

        const body = await readJsonBody(request);
        if (!body) return jsonResponse({ error: '无效的评论数据' }, 400, cors);

        const targetType = String(body.targetType || '').trim();
        const targetId = String(body.targetId || '').trim();
        const content = String(body.content || '').trim();

        if (targetType !== 'thought' && targetType !== 'life') {
            return jsonResponse({ error: '无效的评论目标类型' }, 400, cors);
        }
        if (!targetId) return jsonResponse({ error: '缺少评论目标 ID' }, 400, cors);
        if (!content || content.length > 1000) {
            return jsonResponse({ error: '评论内容需在 1 到 1000 字之间' }, 400, cors);
        }

        const table = targetType === 'thought' ? 'thoughts' : 'life_items';
        const targetExists = await env.DB.prepare(`SELECT id FROM ${table} WHERE id = ?`).bind(targetId).first();
        if (!targetExists) {
            return jsonResponse({ error: '评论的内容不存在' }, 404, cors);
        }

        const id = makeId('cmt');
        const now = new Date().toISOString();

        await env.DB.prepare(
            `INSERT INTO comments
             (id, target_type, target_id, user_id, author_username, author_role, content, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(id, targetType, targetId, currentUser.id, currentUser.username, currentUser.role, content, now)
            .run();

        const row = await env.DB.prepare('SELECT * FROM comments WHERE id = ?').bind(id).first();
        return jsonResponse({ ok: true, comment: mapCommentRow(row, currentUser) }, 201, cors);
    }

    const commentIdMatch = path.match(/^\/api\/comments\/([^/]+)$/);
    if (commentIdMatch && method === 'DELETE') {
        const denied = requireLoggedIn(currentUser, cors);
        if (denied) return denied;
        const commentId = decodeURIComponent(commentIdMatch[1]);
        const row = await env.DB.prepare('SELECT * FROM comments WHERE id = ?').bind(commentId).first();
        if (!row) return jsonResponse({ error: '评论不存在' }, 404, cors);

        if (currentUser.role !== 'admin' && row.user_id !== currentUser.id) {
            return jsonResponse({ error: '无权删除他人评论' }, 403, cors);
        }

        await env.DB.prepare('DELETE FROM comments WHERE id = ?').bind(commentId).run();
        return jsonResponse({ ok: true }, 200, cors);
    }

    // ------------------------------------------------------------------
    // Admin-Only Portal APIs (Registrations, Errata, Mail Logs, Password, Backup)
    // ------------------------------------------------------------------
    if (path.startsWith('/api/admin/')) {
        const denied = requireAdminUser(currentUser, cors);
        if (denied) return denied;

        if (path === '/api/admin/users' && method === 'GET') {
            const res = await env.DB.prepare(
                `SELECT id, username, email, real_name, role, status, preferred_lang, created_at, reviewed_at, review_note, welcome_mail_status
                 FROM users
                 ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, created_at DESC`
            ).all();
            return jsonResponse({
                users: (res.results || []).map(r => ({
                    id: r.id,
                    username: r.username,
                    email: r.email,
                    realName: r.real_name,
                    role: r.role,
                    status: r.status,
                    preferredLang: r.preferred_lang || 'zh',
                    createdAt: r.created_at,
                    reviewedAt: r.reviewed_at || '',
                    reviewNote: r.review_note || '',
                    welcomeMailStatus: r.welcome_mail_status || ''
                })),
                mailConfigured: Boolean(String(env.GAS_MAIL_WEBHOOK_URL || '').trim())
            }, 200, cors);
        }

        const userActionMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/(approve|reject|resend-mail)$/);
        if (userActionMatch && method === 'POST') {
            const targetUserId = decodeURIComponent(userActionMatch[1]);
            const action = userActionMatch[2];
            const target = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(targetUserId).first();
            if (!target) return jsonResponse({ error: '用户不存在' }, 404, cors);
            if (target.role === 'admin') {
                return jsonResponse({ error: '不能对管理员账号执行审批操作' }, 400, cors);
            }

            const now = new Date().toISOString();

            if (action === 'approve') {
                await env.DB.prepare(
                    "UPDATE users SET status = 'approved', reviewed_at = ?, review_note = '' WHERE id = ?"
                )
                    .bind(now, targetUserId)
                    .run();

                const mailResult = await sendApprovalNotification(target, env, url.origin);
                const summary = await getAdminSummary(env);
                return jsonResponse({ ok: true, status: 'approved', mailResult, adminSummary: summary }, 200, cors);
            }

            if (action === 'resend-mail') {
                if (target.status !== 'approved') {
                    return jsonResponse({ error: '仅可向已审批通过的用户重发通知邮件' }, 400, cors);
                }
                const mailResult = await sendApprovalNotification(target, env, url.origin);
                return jsonResponse({ ok: true, mailResult }, 200, cors);
            }

            if (action === 'reject') {
                const body = await readJsonBody(request);
                const note = String((body && body.reviewNote) || '').trim().slice(0, 200);
                await env.DB.prepare(
                    "UPDATE users SET status = 'rejected', reviewed_at = ?, review_note = ? WHERE id = ?"
                )
                    .bind(now, note, targetUserId)
                    .run();
                const summary = await getAdminSummary(env);
                return jsonResponse({ ok: true, status: 'rejected', adminSummary: summary }, 200, cors);
            }
        }

        const userDeleteMatch = path.match(/^\/api\/admin\/users\/([^/]+)$/);
        if (userDeleteMatch && method === 'DELETE') {
            const targetUserId = decodeURIComponent(userDeleteMatch[1]);
            const target = await env.DB.prepare('SELECT id, role FROM users WHERE id = ?').bind(targetUserId).first();
            if (!target) return jsonResponse({ error: '用户不存在' }, 404, cors);
            if (target.role === 'admin') {
                return jsonResponse({ error: '不能删除管理员账号' }, 400, cors);
            }
            await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetUserId).run();
            const summary = await getAdminSummary(env);
            return jsonResponse({ ok: true, adminSummary: summary }, 200, cors);
        }

        if (path === '/api/admin/errata' && method === 'GET') {
            const res = await env.DB.prepare(
                `SELECT * FROM errata
                 ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, created_at DESC`
            ).all();
            return jsonResponse({
                errata: (res.results || []).map(r => ({
                    id: r.id,
                    noteId: r.note_id,
                    noteTitle: r.note_title,
                    reporterName: r.reporter_name,
                    locationHint: r.location_hint || '',
                    content: r.content,
                    status: r.status,
                    createdAt: r.created_at,
                    resolvedAt: r.resolved_at || ''
                }))
            }, 200, cors);
        }

        const errataIdMatch = path.match(/^\/api\/admin\/errata\/([^/]+)$/);
        if (errataIdMatch) {
            const errataId = decodeURIComponent(errataIdMatch[1]);
            if (method === 'PATCH') {
                const body = await readJsonBody(request);
                const status = body && body.status === 'resolved' ? 'resolved' : 'open';
                const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;
                await env.DB.prepare('UPDATE errata SET status = ?, resolved_at = ? WHERE id = ?')
                    .bind(status, resolvedAt, errataId)
                    .run();
                const summary = await getAdminSummary(env);
                return jsonResponse({ ok: true, status, adminSummary: summary }, 200, cors);
            }
            if (method === 'DELETE') {
                await env.DB.prepare('DELETE FROM errata WHERE id = ?').bind(errataId).run();
                const summary = await getAdminSummary(env);
                return jsonResponse({ ok: true, adminSummary: summary }, 200, cors);
            }
        }

        if (path === '/api/admin/mail-logs' && method === 'GET') {
            const res = await env.DB.prepare(
                'SELECT * FROM mail_logs ORDER BY created_at DESC LIMIT 60'
            ).all();
            return jsonResponse({
                logs: (res.results || []).map(r => ({
                    id: r.id,
                    toEmail: r.to_email,
                    subject: r.subject,
                    bodyText: r.body_text,
                    status: r.status,
                    detail: r.detail || '',
                    createdAt: r.created_at
                })),
                mailConfigured: Boolean(String(env.GAS_MAIL_WEBHOOK_URL || '').trim())
            }, 200, cors);
        }

        if (path === '/api/admin/change-password' && method === 'POST') {
            const body = await readJsonBody(request);
            if (!body) return jsonResponse({ error: '无效的数据' }, 400, cors);
            const currentPassword = String(body.currentPassword || '');
            const newPassword = String(body.newPassword || '');
            if (newPassword.length < 8 || newPassword.length > 128) {
                return jsonResponse({ error: '新密码长度需在 8 到 128 位之间' }, 400, cors);
            }
            const adminRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(currentUser.id).first();
            const ok = adminRow && await verifyPassword(currentPassword, adminRow.password_hash);
            if (!ok) {
                return jsonResponse({ error: '当前密码不正确' }, 400, cors);
            }
            const nextHash = await hashPassword(newPassword);
            await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
                .bind(nextHash, currentUser.id)
                .run();
            return jsonResponse({ ok: true }, 200, cors);
        }

        if (path === '/api/admin/backup' && method === 'GET') {
            const [profile, notesRes, thoughtsRes, lifeRes] = await Promise.all([
                getProfileData(env),
                env.DB.prepare('SELECT * FROM notes ORDER BY date DESC').all(),
                env.DB.prepare('SELECT * FROM thoughts ORDER BY created_at DESC').all(),
                env.DB.prepare('SELECT * FROM life_items ORDER BY date DESC').all()
            ]);

            const notesOut = [];
            for (const row of notesRes.results || []) {
                const n = mapNoteRow(row);
                if (n.type === 'pdf') {
                    const bytes = await loadPdfBytes(env, n.id);
                    if (bytes) n.pdfDataBase64 = bytesToBase64(bytes);
                }
                notesOut.push(n);
            }

            return jsonResponse({
                app: 'MingBoatSketchbook',
                version: 2,
                exportedAt: new Date().toISOString(),
                profile,
                notes: notesOut,
                thoughts: (thoughtsRes.results || []).map(mapThoughtRow),
                life: (lifeRes.results || []).map(mapLifeRow)
            }, 200, cors);
        }

        if (path === '/api/admin/restore' && method === 'POST') {
            const data = await readJsonBody(request);
            if (!data || data.app !== 'MingBoatSketchbook') {
                return jsonResponse({ error: '无效的备份文件格式' }, 400, cors);
            }
            const now = new Date().toISOString();

            await env.DB.batch([
                env.DB.prepare('DELETE FROM note_pdf_chunks'),
                env.DB.prepare('DELETE FROM notes'),
                env.DB.prepare('DELETE FROM thoughts'),
                env.DB.prepare('DELETE FROM life_items')
            ]);

            if (data.profile) {
                await env.DB.prepare(
                    `INSERT INTO kv (key, value, updated_at) VALUES ('profile', ?, ?)
                     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
                )
                    .bind(JSON.stringify(data.profile), now)
                    .run();
            }

            if (Array.isArray(data.notes)) {
                for (const n of data.notes) {
                    const id = String(n.id || makeId('note'));
                    const type = n.type === 'pdf' ? 'pdf' : 'md';
                    await env.DB.prepare(
                        `INSERT INTO notes
                         (id, type, category, title, summary, formula, tags_json, date, file_name, size, content, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                        .bind(
                            id, type, n.category || 'other', n.title || 'Untitled',
                            n.summary || '', n.formula || '', JSON.stringify(n.tags || []),
                            n.date || now.slice(0, 10), n.fileName || '', Number(n.size || 0),
                            type === 'md' ? (n.content || '') : '', now, now
                        )
                        .run();
                    if (type === 'pdf' && n.pdfDataBase64) {
                        const bytes = base64ToBytes(n.pdfDataBase64);
                        await savePdfChunks(env, id, bytes);
                    }
                }
            }

            if (Array.isArray(data.thoughts)) {
                for (const th of data.thoughts) {
                    await env.DB.prepare(
                        `INSERT INTO thoughts
                         (id, title, content, mood, tags_json, pinned, images_json, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                        .bind(
                            String(th.id || makeId('th')), th.title || '', th.content || '',
                            th.mood || 'tea', JSON.stringify(th.tags || []), th.pinned ? 1 : 0,
                            JSON.stringify(th.images || []), th.createdAt || now, now
                        )
                        .run();
                }
            }

            if (Array.isArray(data.life)) {
                for (const lf of data.life) {
                    await env.DB.prepare(
                        `INSERT INTO life_items
                         (id, title, category, date, location, caption, image_data_url, sketch_key, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                        .bind(
                            String(lf.id || makeId('life')), lf.title || '', lf.category || 'daily',
                            lf.date || now.slice(0, 10), lf.location || '', lf.caption || '',
                            lf.imageDataUrl || '', lf.sketchKey || 'sketchDesk', now, now
                        )
                        .run();
                }
            }

            return jsonResponse({ ok: true }, 200, cors);
        }

        if (path === '/api/admin/reset-demo' && method === 'POST') {
            await resetDemoContent(env);
            return jsonResponse({ ok: true }, 200, cors);
        }
    }

    return jsonResponse({ error: 'Not Found' }, 404, cors);
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/api/')) {
            try {
                return await handleApi(request, env);
            } catch (err) {
                console.error('API error:', err);
                return jsonResponse(
                    { error: '服务器内部错误', detail: err && err.message ? err.message : String(err) },
                    500,
                    corsHeadersFor(request, env)
                );
            }
        }
        return env.ASSETS.fetch(request);
    }
};
