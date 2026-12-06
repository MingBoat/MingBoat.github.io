/* ==========================================================================
   MingBoat — Cloud API Client (Cloudflare Workers + D1 Backend)
   ========================================================================== */

(function (global) {
    'use strict';

    const API_BASE = String(global.MB_API_BASE || '').replace(/\/+$/, '');

    async function request(path, options = {}) {
        const opts = Object.assign({ credentials: 'include' }, options);
        const headers = Object.assign({}, opts.headers || {});
        if (opts.body && !(opts.body instanceof FormData) && typeof opts.body === 'object') {
            headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(opts.body);
        }
        opts.headers = headers;

        const res = await fetch(API_BASE + path, opts);
        let data = null;
        const ct = res.headers.get('Content-Type') || '';
        if (ct.includes('application/json')) {
            try {
                data = await res.json();
            } catch (_) {
                data = null;
            }
        }
        if (!res.ok) {
            const err = new Error((data && data.error) || `HTTP ${res.status}`);
            err.status = res.status;
            err.code = (data && data.code) || '';
            err.data = data;
            throw err;
        }
        return data;
    }

    global.MB_API = {
        baseUrl: API_BASE,
        bootstrap: () => request('/api/bootstrap'),
        me: () => request('/api/auth/me'),
        register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
        login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
        logout: () => request('/api/auth/logout', { method: 'POST' }),

        saveProfile: (profile) => request('/api/profile', { method: 'PUT', body: profile }),

        createMarkdownNote: (payload) => request('/api/notes', { method: 'POST', body: payload }),
        createPdfNote: (formData) => request('/api/notes', { method: 'POST', body: formData }),
        updateNote: (id, payloadOrFormData) =>
            request(`/api/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: payloadOrFormData }),
        deleteNote: (id) =>
            request(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        getNotePdfViewUrl: (id) => `${API_BASE}/api/notes/${encodeURIComponent(id)}/pdf-view`,
        getNoteDownloadUrl: (id) => `${API_BASE}/api/notes/${encodeURIComponent(id)}/download`,

        submitErrata: (payload) => request('/api/errata', { method: 'POST', body: payload }),

        createThought: (payload) => request('/api/thoughts', { method: 'POST', body: payload }),
        updateThought: (id, payload) =>
            request(`/api/thoughts/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
        deleteThought: (id) =>
            request(`/api/thoughts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

        createLife: (payload) => request('/api/life', { method: 'POST', body: payload }),
        updateLife: (id, payload) =>
            request(`/api/life/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
        deleteLife: (id) =>
            request(`/api/life/${encodeURIComponent(id)}`, { method: 'DELETE' }),

        getComments: (targetType, targetId) => {
            const qs = targetType && targetId
                ? `?targetType=${encodeURIComponent(targetType)}&targetId=${encodeURIComponent(targetId)}`
                : '';
            return request('/api/comments' + qs);
        },
        createComment: (payload) => request('/api/comments', { method: 'POST', body: payload }),
        deleteComment: (id) =>
            request(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' }),

        // Admin APIs
        adminGetUsers: () => request('/api/admin/users'),
        adminApproveUser: (id) =>
            request(`/api/admin/users/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
        adminResendMail: (id) =>
            request(`/api/admin/users/${encodeURIComponent(id)}/resend-mail`, { method: 'POST' }),
        adminRejectUser: (id, reviewNote = '') =>
            request(`/api/admin/users/${encodeURIComponent(id)}/reject`, {
                method: 'POST',
                body: { reviewNote }
            }),
        adminDeleteUser: (id) =>
            request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

        adminGetErrata: () => request('/api/admin/errata'),
        adminSetErrataStatus: (id, status) =>
            request(`/api/admin/errata/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                body: { status }
            }),
        adminDeleteErrata: (id) =>
            request(`/api/admin/errata/${encodeURIComponent(id)}`, { method: 'DELETE' }),

        adminGetMailLogs: () => request('/api/admin/mail-logs'),
        adminChangePassword: (payload) =>
            request('/api/admin/change-password', { method: 'POST', body: payload }),

        adminExportBackup: () => request('/api/admin/backup'),
        adminRestoreBackup: (jsonObj) =>
            request('/api/admin/restore', { method: 'POST', body: jsonObj }),
        adminResetDemo: () => request('/api/admin/reset-demo', { method: 'POST' })
    };
})(window);
