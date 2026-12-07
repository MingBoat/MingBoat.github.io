/* ==========================================================================
   MingBoat — Main Application Controller (v0.2 Cloud Multi-User Edition)
   ========================================================================== */

(function (global) {
    'use strict';

    const API = global.MB_API;
    const MD = global.MB_Markdown;
    const SK = global.MB_SKETCHES;
    const esc = MD.escapeHtml;

    const PDFJS_WORKER_SRC = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

    const state = {
        page: 'profile',
        user: null,
        adminSummary: null,
        profile: null,
        notes: [],
        thoughts: [],
        life: [],
        comments: [],
        openThoughtComments: new Set(),

        notesFilter: { category: 'all', format: 'all', query: '' },
        thoughtsFilter: { tag: 'all', query: '' },
        lifeFilter: { category: 'all' },

        composerMood: 'tea',
        composerImages: [],
        editingThoughtId: null,
        editingExpId: null,
        editingNoteId: null,
        pendingNoteFile: null,
        editingLifeId: null,
        pendingLifePhoto: '',

        activeReaderNote: null,
        readerFilter: { category: 'all', query: '' },
        readerSidebarOpen: window.innerWidth > 860,

        // PDF.js state
        pdfDoc: null,
        pdfZoom: 1.15,
        pdfCurrentPage: 1,
        pdfTotalPages: 1,
        pdfRenderSeq: 0,

        // Lightbox state
        activeLightboxLifeId: null,

        // Admin console state
        adminTab: 'users',
        adminUserFilter: 'pending',
        adminErrataFilter: 'open',
        adminUsers: [],
        adminErrata: [],
        adminMailLogs: [],
        adminMailConfigured: false
    };

    const BUILTIN_CATS = ['math', 'physics', 'cs', 'other'];
    const LIFE_CATS = ['photo', 'travel', 'media', 'daily'];
    const PALETTE_DEFS = {
        light: [
            { id: 'apricot', colors: ['#FCF7EE', '#D4654A', '#E09A36', '#5B8C68'] },
            { id: 'meadow',  colors: ['#F5F9F4', '#3D7A5A', '#C8963E', '#4A7C89'] },
            { id: 'fjord',   colors: ['#F4F7FB', '#3568A6', '#D66853', '#4B9286'] },
            { id: 'berry',   colors: ['#FCF5F6', '#B85268', '#7A6899', '#D48A52'] }
        ],
        dark: [
            { id: 'starry',   colors: ['#141926', '#7AA2F7', '#E0AF68', '#73DACA'] },
            { id: 'campfire', colors: ['#1E1916', '#E68A56', '#E5B567', '#8AB089'] },
            { id: 'pine',     colors: ['#141D19', '#68B892', '#D9A760', '#6CA6C1'] },
            { id: 'nebula',   colors: ['#1B1624', '#D97FA6', '#9D88E0', '#E4A176'] }
        ]
    };

    // ======================================================================
    // Role & Auth Helpers
    // ======================================================================
    function isLoggedIn() {
        return Boolean(state.user);
    }

    function isAdmin() {
        return Boolean(state.user && state.user.role === 'admin');
    }

    function updateRoleVisibility() {
        const admin = isAdmin();
        const logged = isLoggedIn();

        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = admin ? '' : 'none';
        });

        const authBtn = document.getElementById('auth-status-btn');
        const authText = document.getElementById('auth-status-text');
        const logoutBtn = document.getElementById('logout-btn');

        if (authBtn && authText) {
            authBtn.classList.toggle('is-admin', admin);
            authBtn.classList.toggle('is-user', logged && !admin);
            if (admin) {
                authText.textContent = `${state.user.username} · ${global.t('authAdminBadge')}`;
            } else if (logged) {
                authText.textContent = `@${state.user.username}`;
            } else {
                authText.textContent = global.t('authGuestPill');
            }
        }
        if (logoutBtn) {
            logoutBtn.style.display = logged ? 'inline-flex' : 'none';
        }

        const badge = document.getElementById('nav-admin-badge');
        if (badge && admin && state.adminSummary) {
            const total = Number(state.adminSummary.pendingUsers || 0) + Number(state.adminSummary.openErrata || 0);
            badge.textContent = String(total);
            badge.style.display = total > 0 ? 'inline-flex' : 'none';
        } else if (badge) {
            badge.style.display = 'none';
        }

        if (!admin && state.page === 'admin') {
            navigateTo('profile');
        }
    }

    // ======================================================================
    // Utilities
    // ======================================================================
    function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => el.classList.remove('show'), 2800);
    }

    function formatSize(bytes) {
        if (!bytes) return '0 KB';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function formatDateTime(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return iso;
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function categoryLabel(cat) {
        const map = {
            math: global.t('catMath'),
            physics: global.t('catPhysics'),
            cs: global.t('catCs'),
            other: global.t('catOther')
        };
        return map[cat] || cat;
    }

    function lifeCatLabel(cat) {
        const map = {
            photo: global.t('lifePhoto'),
            travel: global.t('lifeTravel'),
            media: global.t('lifeMedia'),
            daily: global.t('lifeDaily')
        };
        return map[cat] || cat;
    }

    function resizeImageToDataUrl(file, maxDim, quality) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    let { width, height } = img;
                    if (width > maxDim || height > maxDim) {
                        if (width >= height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.onerror = reject;
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    // ======================================================================
    // Theme, Palette & Language
    // ======================================================================
    function getSavedPalette(theme) {
        const key = theme === 'dark' ? 'mb_palette_dark' : 'mb_palette_light';
        const def = theme === 'dark' ? 'starry' : 'apricot';
        const val = localStorage.getItem(key);
        const list = PALETTE_DEFS[theme].map(p => p.id);
        return list.includes(val) ? val : def;
    }

    function applyThemeAndPalette(theme, palette) {
        const nextTheme = theme === 'dark' ? 'dark' : 'light';
        const nextPalette = palette || getSavedPalette(nextTheme);
        document.documentElement.setAttribute('data-theme', nextTheme);
        document.documentElement.setAttribute('data-palette', nextPalette);
        localStorage.setItem('mb_theme', nextTheme);
        localStorage.setItem(nextTheme === 'dark' ? 'mb_palette_dark' : 'mb_palette_light', nextPalette);

        const btn = document.getElementById('theme-toggle');
        if (btn) {
            btn.innerHTML = nextTheme === 'dark' ? SK.ICONS.sun : SK.ICONS.moon;
            btn.title = global.t('themeTitle');
            btn.setAttribute('aria-label', global.t('themeTitle'));
        }
        renderPalettePopover();
    }

    function toggleTheme() {
        const cur = document.documentElement.getAttribute('data-theme');
        const next = cur === 'dark' ? 'light' : 'dark';
        applyThemeAndPalette(next, getSavedPalette(next));
    }

    function renderPalettePopover() {
        const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const activePal = document.documentElement.getAttribute('data-palette') || getSavedPalette(theme);

        const lightBtn = document.getElementById('mode-btn-light');
        const darkBtn = document.getElementById('mode-btn-dark');
        if (lightBtn && darkBtn) {
            lightBtn.innerHTML = `${SK.ICONS.sun}<span>${esc(global.t('modeDay'))}</span>`;
            darkBtn.innerHTML = `${SK.ICONS.moon}<span>${esc(global.t('modeNight'))}</span>`;
            lightBtn.classList.toggle('active', theme === 'light');
            darkBtn.classList.toggle('active', theme === 'dark');
        }

        const grid = document.getElementById('palette-grid');
        if (!grid) return;
        const names = global.t('palettes') || {};
        grid.innerHTML = PALETTE_DEFS[theme].map(p => `
            <button type="button" class="palette-swatch-card ${p.id === activePal ? 'active' : ''}" data-pal="${p.id}">
                <div class="swatch-dots">
                    ${p.colors.map(c => `<span style="background:${c}"></span>`).join('')}
                </div>
                <span class="swatch-name">${esc(names[p.id] || p.id)}</span>
            </button>
        `).join('');

        grid.querySelectorAll('.palette-swatch-card').forEach(btn => {
            btn.addEventListener('click', () => {
                applyThemeAndPalette(theme, btn.dataset.pal);
            });
        });
    }

    function applyLanguage(lang) {
        const next = lang === 'en' ? 'en' : 'zh';
        localStorage.setItem('mb_lang', next);
        document.documentElement.lang = next === 'en' ? 'en' : 'zh-CN';
        document.title = global.t('siteTitle');

        document.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = global.t(el.getAttribute('data-i18n'));
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            el.placeholder = global.t(el.getAttribute('data-i18n-placeholder'));
        });
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const val = global.t(el.getAttribute('data-i18n-title'));
            el.title = val;
            el.setAttribute('aria-label', val);
        });

        const langBtn = document.getElementById('lang-toggle');
        if (langBtn) {
            langBtn.textContent = global.t('langSwitch');
            langBtn.title = global.t('langTitle');
        }
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            themeBtn.title = global.t('themeTitle');
        }

        updateRoleVisibility();
        renderPalettePopover();
        renderAll();
        if (document.getElementById('note-reader').classList.contains('active')) {
            renderReaderSidebar();
        }
        if (state.page === 'admin' && isAdmin()) {
            renderAdminConsole();
        }
        if (state.activeLightboxLifeId && document.getElementById('lightbox-modal').classList.contains('active')) {
            renderLightboxComments(state.activeLightboxLifeId);
        }
    }

    // ======================================================================
    // Routing
    // ======================================================================
    function navigateTo(page, updateHash = true) {
        const valid = isAdmin()
            ? ['profile', 'notes', 'thoughts', 'life', 'admin']
            : ['profile', 'notes', 'thoughts', 'life'];
        const target = valid.includes(page) ? page : 'profile';
        state.page = target;

        document.querySelectorAll('.page-section').forEach(sec => {
            sec.classList.toggle('active', sec.id === 'page-' + target);
        });
        document.querySelectorAll('.nav-link[data-page]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === target);
        });
        document.getElementById('nav-menu').classList.remove('open');

        if (updateHash && global.location.hash !== '#' + target) {
            history.replaceState(null, '', '#' + target);
        }

        if (target === 'admin' && isAdmin()) {
            loadAdminData();
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
        MD.typesetMath(document.getElementById('page-' + target));
    }

    // ======================================================================
    // Modal Helpers
    // ======================================================================
    function openModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        if (id === 'auth-modal' && !isLoggedIn()) {
            sessionStorage.setItem('mb_guest_entered', '1');
        }
        if (id === 'lightbox-modal') {
            state.activeLightboxLifeId = null;
        }
        el.classList.remove('active');
        if (!document.querySelector('.modal-backdrop.active, .reader-overlay.active')) {
            document.body.style.overflow = '';
        }
    }

    // ======================================================================
    // Auth & Entry Gate Modal
    // ======================================================================
    function setAuthTab(tab) {
        const valid = ['login', 'register', 'guest'].includes(tab) ? tab : 'login';
        document.querySelectorAll('#auth-tabs .auth-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.authTab === valid);
        });
        document.querySelectorAll('#auth-modal .auth-pane').forEach(pane => {
            pane.classList.toggle('active', pane.dataset.authPane === valid);
        });
    }

    function setAuthAlert(msg = '', type = '') {
        const box = document.getElementById('auth-alert');
        if (!box) return;
        if (!msg) {
            box.style.display = 'none';
            box.textContent = '';
            box.className = 'auth-alert';
            return;
        }
        box.style.display = 'block';
        box.textContent = msg;
        box.className = 'auth-alert' + (type ? ' ' + type : '');
    }

    function openAuthModal(tab = 'login', alertMsg = '', alertType = '') {
        setAuthTab(tab);
        setAuthAlert(alertMsg, alertType);
        openModal('auth-modal');
    }

    async function handleLoginSubmit(e) {
        e.preventDefault();
        setAuthAlert('');
        const identifier = document.getElementById('login-identifier').value.trim();
        const password = document.getElementById('login-password').value;
        const btn = document.getElementById('login-submit-btn');
        btn.disabled = true;
        try {
            const res = await API.login({ identifier, password });
            state.user = res.user;
            state.adminSummary = res.adminSummary || null;
            document.getElementById('login-password').value = '';
            closeModal('auth-modal');
            await reloadData();
            updateRoleVisibility();
            if (document.getElementById('note-reader').classList.contains('active') && state.activeReaderNote) {
                openNoteById(state.activeReaderNote.id);
            }
            if (state.activeLightboxLifeId) {
                renderLightboxComments(state.activeLightboxLifeId);
            }
            showToast(`${global.t('authLoginSuccess')} · ${state.user.username}`);
        } catch (err) {
            setAuthAlert(err.message || 'Login failed', 'error');
        } finally {
            btn.disabled = false;
        }
    }

    async function handleRegisterSubmit(e) {
        e.preventDefault();
        setAuthAlert('');
        const username = document.getElementById('reg-username').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const realName = document.getElementById('reg-realname').value.trim();
        const password = document.getElementById('reg-password').value;
        const confirmPwd = document.getElementById('reg-password-confirm').value;

        if (password !== confirmPwd) {
            setAuthAlert(global.t('authPasswordMismatch'), 'error');
            return;
        }

        const btn = document.getElementById('register-submit-btn');
        btn.disabled = true;
        try {
            await API.register({ username, email, password, realName, lang: global.getLang() });
            document.getElementById('register-form').reset();
            setAuthAlert(global.t('authRegisterPendingMsg'), 'success');
        } catch (err) {
            setAuthAlert(err.message || 'Registration failed', 'error');
        } finally {
            btn.disabled = false;
        }
    }

    async function handleLogout() {
        try {
            await API.logout();
        } catch (_) {}
        state.user = null;
        state.adminSummary = null;
        sessionStorage.setItem('mb_guest_entered', '1');
        await reloadData();
        updateRoleVisibility();
        if (document.getElementById('note-reader').classList.contains('active') && state.activeReaderNote) {
            openNoteById(state.activeReaderNote.id);
        }
        showToast(global.t('authLogoutSuccess'));
    }

    // ======================================================================
    // Section 1: Profile & Experience
    // ======================================================================
    function renderProfile() {
        const p = state.profile;
        if (!p) return;

        const avatarBox = document.getElementById('profile-avatar-display');
        if (p.avatarDataUrl) {
            avatarBox.innerHTML = `<img src="${esc(p.avatarDataUrl)}" alt="${esc(global.pickLang(p.name))}">`;
        } else {
            avatarBox.innerHTML = SK.ILLUSTRATIONS.profileAvatar;
        }

        document.getElementById('profile-name-display').textContent = global.pickLang(p.name);
        document.getElementById('profile-headline-display').textContent = global.pickLang(p.headline);

        const bioText = global.pickLang(p.bio) || '';
        const bioParas = bioText.split(/\n\s*\n/).filter(Boolean);
        document.getElementById('profile-bio-display').innerHTML = bioParas
            .map(para => `<p>${esc(para).replace(/\n/g, '<br>')}</p>`)
            .join('');

        const lang = global.getLang();
        const tags = Array.isArray(p.tags) ? p.tags : (p.tags && (p.tags[lang] || p.tags.zh || p.tags.en)) || [];
        document.getElementById('profile-tags-display').innerHTML = tags
            .map(tg => `<span class="tag-chip">${esc(tg)}</span>`)
            .join('');

        const socials = Array.isArray(p.socials) ? p.socials : [];
        document.getElementById('profile-socials-display').innerHTML = socials.map(s => {
            const icon = SK.SOCIAL_ICONS[s.platform] || SK.SOCIAL_ICONS.link;
            const isMail = String(s.url || '').startsWith('mailto:');
            const attrs = isMail ? '' : ' target="_blank" rel="noopener noreferrer"';
            return `<a class="social-pill" href="${esc(s.url)}"${attrs}>${icon}<span>${esc(s.label)}</span></a>`;
        }).join('');

        // Clickable Stats Strip
        const statsStrip = document.getElementById('profile-stats-strip');
        if (statsStrip) {
            const stats = [
                { num: state.notes.length, label: global.t('statNotes'), action: () => navigateTo('notes') },
                { num: state.thoughts.length, label: global.t('statThoughts'), action: () => navigateTo('thoughts') },
                { num: state.life.length, label: global.t('statLife'), action: () => navigateTo('life') },
                { num: (p.experiences || []).length, label: global.t('statExp'), action: () => document.getElementById('experience-timeline').scrollIntoView({ behavior: 'smooth' }) }
            ];
            statsStrip.innerHTML = stats.map((st, idx) => `
                <button type="button" class="stat-stamp card-deal" style="--i:${idx}" data-stat-idx="${idx}">
                    <span class="stat-num">${st.num}</span>
                    <span class="stat-label">${esc(st.label)}</span>
                </button>
            `).join('');
            statsStrip.querySelectorAll('button').forEach((btn, idx) => {
                btn.addEventListener('click', stats[idx].action);
            });
        }

        // Experience timeline
        const admin = isAdmin();
        const exps = Array.isArray(p.experiences) ? p.experiences : [];
        const timelineEl = document.getElementById('experience-timeline');
        if (!exps.length) {
            timelineEl.innerHTML = `<div class="sketch-card empty-sketch"><p>${esc(global.t('noDataYet'))}</p></div>`;
        } else {
            timelineEl.innerHTML = exps.map((exp, idx) => `
                <div class="timeline-item card-deal" style="--i:${idx}">
                    <span class="timeline-dot" aria-hidden="true"></span>
                    <div class="sketch-card timeline-card">
                        <div class="timeline-top">
                            <span class="timeline-period">${esc(exp.period)}</span>
                            ${admin ? `
                                <div class="timeline-actions">
                                    <button class="btn-icon" onclick="MBApp.openExpModal('${esc(exp.id)}')" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                                    <button class="btn-icon" onclick="MBApp.deleteExperience('${esc(exp.id)}')" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                                </div>
                            ` : ''}
                        </div>
                        <h4 class="timeline-role">${esc(global.pickLang(exp.role))}</h4>
                        ${global.pickLang(exp.org) ? `<div class="timeline-org">${esc(global.pickLang(exp.org))}</div>` : ''}
                        <p class="timeline-desc">${esc(global.pickLang(exp.desc))}</p>
                    </div>
                </div>
            `).join('');
        }

        // Recent Index
        const recentNotes = [...state.notes].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
        const recentNotesEl = document.getElementById('recent-notes-list');
        recentNotesEl.innerHTML = recentNotes.length
            ? recentNotes.map(n => `
                <li>
                    <button class="recent-item-btn" onclick="MBApp.openNoteById('${esc(n.id)}')">
                        <span class="recent-item-title">${esc(n.title)}</span>
                        <span class="recent-item-meta">${esc(n.type.toUpperCase())} · ${esc(n.date || '')}</span>
                    </button>
                </li>
            `).join('')
            : `<li class="recent-item-meta">${esc(global.t('noDataYet'))}</li>`;

        const recentThoughts = [...state.thoughts].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 3);
        const recentThoughtsEl = document.getElementById('recent-thoughts-list');
        recentThoughtsEl.innerHTML = recentThoughts.length
            ? recentThoughts.map(th => {
                const label = th.title || th.content.replace(/[#*$`\n]/g, ' ').trim().slice(0, 34) + (th.content.length > 34 ? '…' : '');
                return `
                    <li>
                        <button class="recent-item-btn" onclick="MBApp.navigateTo('thoughts')">
                            <span class="recent-item-title">${esc(label)}</span>
                            <span class="recent-item-meta">${esc((th.createdAt || '').slice(0, 10))}</span>
                        </button>
                    </li>
                `;
            }).join('')
            : `<li class="recent-item-meta">${esc(global.t('noDataYet'))}</li>`;
    }

    function openProfileModal() {
        if (!isAdmin()) return;
        const p = state.profile;
        const lang = global.getLang();
        state._draftAvatar = p.avatarDataUrl || '';

        document.getElementById('prof-name').value = global.pickLang(p.name);
        document.getElementById('prof-headline').value = global.pickLang(p.headline);
        document.getElementById('prof-bio').value = global.pickLang(p.bio);
        const tags = Array.isArray(p.tags) ? p.tags : (p.tags && (p.tags[lang] || p.tags.zh || p.tags.en)) || [];
        document.getElementById('prof-tags').value = tags.join(', ');
        updateAvatarPreview();

        const list = document.getElementById('social-editor-list');
        list.innerHTML = '';
        (p.socials || []).forEach(s => appendSocialEditorRow(s));

        openModal('profile-modal');
    }

    function updateAvatarPreview() {
        const prev = document.getElementById('prof-avatar-preview');
        if (state._draftAvatar) {
            prev.innerHTML = `<img src="${esc(state._draftAvatar)}" alt="avatar">`;
        } else {
            prev.innerHTML = SK.ILLUSTRATIONS.profileAvatar;
        }
    }

    function appendSocialEditorRow(s = { platform: 'github', label: '', url: '' }) {
        const list = document.getElementById('social-editor-list');
        const row = document.createElement('div');
        row.className = 'social-editor-row';
        const platforms = ['github', 'email', 'zhihu', 'bilibili', 'x', 'scholar', 'rss', 'link'];
        row.innerHTML = `
            <select class="select-sketch soc-plat">
                ${platforms.map(pl => `<option value="${pl}" ${s.platform === pl ? 'selected' : ''}>${pl}</option>`).join('')}
            </select>
            <input type="text" class="input-sketch soc-label" value="${esc(s.label || '')}" placeholder="Label">
            <input type="text" class="input-sketch soc-url" value="${esc(s.url || '')}" placeholder="https://...">
            <button type="button" class="btn-icon" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
        `;
        row.querySelector('button').addEventListener('click', () => row.remove());
        list.appendChild(row);
    }

    async function saveProfileForm(e) {
        e.preventDefault();
        if (!isAdmin()) return;
        const lang = global.getLang();
        const p = JSON.parse(JSON.stringify(state.profile));

        const setLangField = (field, val) => {
            if (typeof p[field] !== 'object' || p[field] === null) {
                p[field] = { zh: val, en: val };
            } else {
                p[field][lang] = val;
            }
        };

        p.avatarDataUrl = state._draftAvatar || '';
        setLangField('name', document.getElementById('prof-name').value.trim() || 'MingBoat');
        setLangField('headline', document.getElementById('prof-headline').value.trim());
        setLangField('bio', document.getElementById('prof-bio').value.trim());

        const tagsArr = document.getElementById('prof-tags').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        if (typeof p.tags !== 'object' || Array.isArray(p.tags) || !p.tags) {
            p.tags = { zh: tagsArr, en: tagsArr };
        } else {
            p.tags[lang] = tagsArr;
        }

        const socials = [];
        document.querySelectorAll('#social-editor-list .social-editor-row').forEach((row, idx) => {
            const platform = row.querySelector('.soc-plat').value;
            const label = row.querySelector('.soc-label').value.trim();
            const url = row.querySelector('.soc-url').value.trim();
            if (label && url) {
                socials.push({ id: 's_' + Date.now() + '_' + idx, platform, label, url });
            }
        });
        p.socials = socials;

        try {
            const res = await API.saveProfile(p);
            state.profile = res.profile || p;
            closeModal('profile-modal');
            renderProfile();
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    function openExpModal(expId = null) {
        if (!isAdmin()) return;
        state.editingExpId = expId;
        const exps = (state.profile && state.profile.experiences) || [];
        const existing = expId ? exps.find(x => x.id === expId) : null;

        document.getElementById('exp-modal-title').textContent = existing ? global.t('modalExpTitleEdit') : global.t('modalExpTitleNew');
        document.getElementById('exp-period').value = existing ? existing.period : '';
        document.getElementById('exp-role').value = existing ? global.pickLang(existing.role) : '';
        document.getElementById('exp-org').value = existing ? global.pickLang(existing.org) : '';
        document.getElementById('exp-desc').value = existing ? global.pickLang(existing.desc) : '';
        openModal('exp-modal');
    }

    async function saveExpForm(e) {
        e.preventDefault();
        if (!isAdmin()) return;
        const period = document.getElementById('exp-period').value.trim();
        const role = document.getElementById('exp-role').value.trim();
        const org = document.getElementById('exp-org').value.trim();
        const desc = document.getElementById('exp-desc').value.trim();
        if (!role) return showToast(global.t('toastNeedTitleOrBody'));

        const lang = global.getLang();
        const p = JSON.parse(JSON.stringify(state.profile));
        p.experiences = p.experiences || [];

        if (state.editingExpId) {
            const idx = p.experiences.findIndex(x => x.id === state.editingExpId);
            if (idx >= 0) {
                const cur = p.experiences[idx];
                cur.period = period;
                if (typeof cur.role === 'object') cur.role[lang] = role; else cur.role = { zh: role, en: role };
                if (typeof cur.org === 'object') cur.org[lang] = org; else cur.org = { zh: org, en: org };
                if (typeof cur.desc === 'object') cur.desc[lang] = desc; else cur.desc = { zh: desc, en: desc };
            }
        } else {
            p.experiences.unshift({
                id: 'exp_' + Date.now(),
                period,
                role: { zh: role, en: role },
                org: { zh: org, en: org },
                desc: { zh: desc, en: desc }
            });
        }

        try {
            const res = await API.saveProfile(p);
            state.profile = res.profile || p;
            closeModal('exp-modal');
            renderProfile();
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    async function deleteExperience(expId) {
        if (!isAdmin()) return;
        if (!confirm(global.t('confirmDeleteExp'))) return;
        const p = JSON.parse(JSON.stringify(state.profile));
        p.experiences = (p.experiences || []).filter(x => x.id !== expId);
        try {
            const res = await API.saveProfile(p);
            state.profile = res.profile || p;
            renderProfile();
            showToast(global.t('toastDeleted'));
        } catch (err) {
            showToast(err.message);
        }
    }

    // ======================================================================
    // Section 2: Study Notes (MD & PDF) + Errata
    // ======================================================================
    function getAllCategories() {
        const extra = new Set();
        state.notes.forEach(n => {
            if (n.category && !BUILTIN_CATS.includes(n.category)) {
                extra.add(n.category);
            }
        });
        return [...BUILTIN_CATS, ...Array.from(extra)];
    }

    function renderErrataFormOptions(preselectNoteId = null) {
        const sel = document.getElementById('errata-note-select');
        if (!sel) return;
        const currentVal = preselectNoteId || sel.value;
        const sorted = [...state.notes].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        if (!sorted.length) {
            sel.innerHTML = `<option value="">${esc(global.t('errataNoNotes'))}</option>`;
        } else {
            sel.innerHTML = sorted.map(n =>
                `<option value="${esc(n.id)}">[${esc(categoryLabel(n.category))} · ${n.type.toUpperCase()}] ${esc(n.title)}</option>`
            ).join('');
            if (currentVal && sorted.some(n => n.id === currentVal)) {
                sel.value = currentVal;
            }
        }

        const reporterInput = document.getElementById('errata-reporter-input');
        if (reporterInput) {
            if (isLoggedIn()) {
                reporterInput.value = `@${state.user.username}`;
                reporterInput.disabled = true;
            } else {
                if (reporterInput.disabled) reporterInput.value = '';
                reporterInput.disabled = false;
            }
        }
    }

    async function submitErrataForm(e) {
        e.preventDefault();
        const noteId = document.getElementById('errata-note-select').value;
        const locationHint = document.getElementById('errata-location-input').value.trim();
        const reporterName = document.getElementById('errata-reporter-input').value.trim();
        const content = document.getElementById('errata-content-input').value.trim();

        if (!noteId || !content) {
            showToast(global.t('errataNeedFields'));
            return;
        }

        const btn = document.getElementById('errata-submit-btn');
        btn.disabled = true;
        try {
            await API.submitErrata({
                noteId,
                locationHint,
                reporterName: isLoggedIn() ? '' : reporterName,
                content
            });
            document.getElementById('errata-location-input').value = '';
            document.getElementById('errata-content-input').value = '';
            if (!isLoggedIn()) {
                document.getElementById('errata-reporter-input').value = '';
            }
            if (isAdmin() && state.adminSummary) {
                state.adminSummary.openErrata = Number(state.adminSummary.openErrata || 0) + 1;
                updateRoleVisibility();
            }
            showToast(global.t('errataSuccessToast'));
        } catch (err) {
            showToast(err.message);
        } finally {
            btn.disabled = false;
        }
    }

    function renderNotes() {
        const cats = getAllCategories();
        const filterWrap = document.getElementById('notes-cat-filters');
        filterWrap.innerHTML = `<button class="pill-btn ${state.notesFilter.category === 'all' ? 'active' : ''}" data-cat="all">${esc(global.t('catAll'))}</button>` +
            cats.map(c => `<button class="pill-btn ${state.notesFilter.category === c ? 'active' : ''}" data-cat="${esc(c)}">${esc(categoryLabel(c))}</button>`).join('');

        filterWrap.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                state.notesFilter.category = btn.dataset.cat;
                renderNotes();
            });
        });

        document.querySelectorAll('#notes-fmt-toggle button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.fmt === state.notesFilter.format);
        });

        const q = state.notesFilter.query.trim().toLowerCase();
        const filtered = state.notes
            .filter(n => state.notesFilter.category === 'all' || n.category === state.notesFilter.category)
            .filter(n => state.notesFilter.format === 'all' || n.type === state.notesFilter.format)
            .filter(n => {
                if (!q) return true;
                const hay = [n.title, n.summary, n.fileName, ...(n.tags || [])].join(' ').toLowerCase();
                return hay.includes(q);
            })
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

        const grid = document.getElementById('notes-grid');
        if (!filtered.length) {
            grid.innerHTML = `
                <div class="draft-frame empty-sketch">
                    ${SK.ILLUSTRATIONS.unwrittenPage}
                    <p>${esc(global.t('notesEmpty'))}</p>
                </div>
            `;
            renderErrataFormOptions();
            return;
        }

        const admin = isAdmin();
        const logged = isLoggedIn();

        grid.innerHTML = filtered.map((n, idx) => {
            const fmtClass = n.type === 'pdf' ? 'pdf' : 'md';
            const tagsHtml = (n.tags || []).slice(0, 3).map(tg => `<span>#${esc(tg)}</span>`).join('');
            const formulaHtml = n.formula ? `<div class="note-formula-box">$$${MD.escapeHtml(n.formula)}$$</div>` : '';
            const sizeMeta = n.type === 'pdf' ? formatSize(n.size) : (n.fileName || '');

            const downloadBtnHtml = logged
                ? `<button type="button" class="btn-icon" data-action="download" title="${esc(global.t('downloadBtn'))}">${SK.ICONS.download}</button>`
                : `<button type="button" class="btn-icon" data-action="need-login" title="${esc(global.t('authNeedLoginDownload'))}">${SK.ICONS.lock}</button>`;

            const adminBtnsHtml = admin ? `
                <button type="button" class="btn-icon" data-action="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                <button type="button" class="btn-icon" data-action="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
            ` : '';

            return `
                <article class="sketch-card interactive interactive-tilt card-deal note-card" style="--i:${idx}" data-note-id="${esc(n.id)}">
                    <div class="note-card-top">
                        <div class="note-badges">
                            <span class="badge-cat" data-cat="${esc(n.category)}">${esc(categoryLabel(n.category))}</span>
                            <span class="badge-format ${fmtClass}">${n.type.toUpperCase()}</span>
                        </div>
                        <span class="note-date">${esc(n.date || '')}${sizeMeta ? ' · ' + esc(sizeMeta) : ''}</span>
                    </div>
                    <h3 class="note-title">${esc(n.title)}</h3>
                    <p class="note-summary">${esc(n.summary || '')}</p>
                    ${formulaHtml}
                    <div class="note-card-foot">
                        <div class="note-tags-mini">${tagsHtml}</div>
                        <div class="note-card-actions">
                            <button type="button" class="btn-sketch subtle sm" data-action="read">${esc(global.t('readBtn'))}</button>
                            ${downloadBtnHtml}
                            ${adminBtnsHtml}
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        attachTiltEffects(grid);

        grid.querySelectorAll('.note-card').forEach(card => {
            const id = card.dataset.noteId;
            card.addEventListener('click', (e) => {
                const actBtn = e.target.closest('[data-action]');
                if (!actBtn) {
                    openNoteById(id);
                    return;
                }
                e.stopPropagation();
                const action = actBtn.dataset.action;
                if (action === 'read') openNoteById(id);
                else if (action === 'edit') openNoteModal({ editId: id });
                else if (action === 'download') downloadNoteById(id);
                else if (action === 'need-login') openAuthModal('login', global.t('authLoginToDownloadTip'));
                else if (action === 'delete') deleteNoteById(id);
            });
        });

        renderErrataFormOptions();
        MD.typesetMath(grid);
    }

    function populateNoteCategorySelect(selectedCat) {
        const sel = document.getElementById('note-cat-select');
        const cats = getAllCategories();
        sel.innerHTML = cats.map(c => `<option value="${esc(c)}">${esc(categoryLabel(c))}</option>`).join('') +
            `<option value="__custom__">${esc(global.t('catCustomOption'))}</option>`;
        sel.value = cats.includes(selectedCat) ? selectedCat : 'math';
        toggleCustomCatInput();
    }

    function toggleCustomCatInput() {
        const sel = document.getElementById('note-cat-select');
        const customWrap = document.getElementById('note-custom-cat-wrap');
        customWrap.style.display = sel.value === '__custom__' ? 'block' : 'none';
    }

    function openNoteModal(opts = {}) {
        if (!isAdmin()) return;
        state.editingNoteId = opts.editId || null;
        state.pendingNoteFile = null;
        document.getElementById('note-file-input').value = '';
        document.getElementById('note-file-name').textContent = '';

        const existing = state.editingNoteId ? state.notes.find(n => n.id === state.editingNoteId) : null;
        const dropzone = document.getElementById('note-dropzone');
        const mdWrap = document.getElementById('note-md-editor-wrap');

        document.getElementById('note-modal-title').textContent = existing ? global.t('modalNoteEditTitle') : global.t('modalNoteUploadTitle');

        if (existing) {
            dropzone.style.display = existing.type === 'pdf' ? 'block' : 'none';
            mdWrap.style.display = existing.type === 'md' ? 'block' : 'none';
            document.getElementById('note-title-input').value = existing.title || '';
            populateNoteCategorySelect(existing.category || 'math');
            document.getElementById('note-summary-input').value = existing.summary || '';
            document.getElementById('note-formula-input').value = existing.formula || '';
            document.getElementById('note-tags-input').value = (existing.tags || []).join(', ');
            document.getElementById('note-md-textarea').value = existing.content || '';
            if (existing.type === 'pdf') {
                document.getElementById('note-file-name').textContent = existing.fileName || '';
            }
        } else {
            const writeMode = opts.mode === 'write';
            dropzone.style.display = writeMode ? 'none' : 'block';
            mdWrap.style.display = writeMode ? 'block' : 'none';
            document.getElementById('note-title-input').value = '';
            populateNoteCategorySelect('math');
            document.getElementById('note-summary-input').value = '';
            document.getElementById('note-formula-input').value = '';
            document.getElementById('note-tags-input').value = '';
            document.getElementById('note-md-textarea').value = writeMode ? '# \n\n' : '';
        }

        openModal('note-modal');
    }

    async function handleSelectedNoteFile(file) {
        if (!file) return;
        const lower = file.name.toLowerCase();
        const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
        const isMd = /\.(md|markdown|txt)$/i.test(lower);

        if (!isPdf && !isMd) {
            showToast(global.t('toastInvalidFile'));
            return;
        }

        state.pendingNoteFile = { file, type: isPdf ? 'pdf' : 'md' };
        document.getElementById('note-file-name').textContent = `${file.name} (${formatSize(file.size)})`;

        if (isMd) {
            const raw = await file.text();
            const parsed = MD.parseFrontmatter(raw);
            document.getElementById('note-md-editor-wrap').style.display = 'block';
            document.getElementById('note-md-textarea').value = parsed.body;
            if (!document.getElementById('note-title-input').value.trim()) {
                document.getElementById('note-title-input').value = parsed.meta.title || file.name.replace(/\.(md|markdown|txt)$/i, '');
            }
            if (parsed.meta.category) {
                const sel = document.getElementById('note-cat-select');
                const catVal = parsed.meta.category.toLowerCase();
                if ([...sel.options].some(o => o.value === catVal)) {
                    sel.value = catVal;
                } else {
                    sel.value = '__custom__';
                    toggleCustomCatInput();
                    document.getElementById('note-custom-cat-input').value = parsed.meta.category;
                }
            }
            if (parsed.meta.summary) document.getElementById('note-summary-input').value = parsed.meta.summary;
            if (parsed.meta.formula) document.getElementById('note-formula-input').value = parsed.meta.formula;
            if (Array.isArray(parsed.meta.tags)) {
                document.getElementById('note-tags-input').value = parsed.meta.tags.join(', ');
            }
        } else {
            document.getElementById('note-md-editor-wrap').style.display = 'none';
            if (!document.getElementById('note-title-input').value.trim()) {
                document.getElementById('note-title-input').value = file.name.replace(/\.pdf$/i, '');
            }
        }
    }

    async function saveNoteForm(e) {
        e.preventDefault();
        if (!isAdmin()) return;
        const existing = state.editingNoteId ? state.notes.find(n => n.id === state.editingNoteId) : null;
        let cat = document.getElementById('note-cat-select').value;
        if (cat === '__custom__') {
            cat = document.getElementById('note-custom-cat-input').value.trim() || 'other';
        }

        const titleInput = document.getElementById('note-title-input').value.trim();
        const summary = document.getElementById('note-summary-input').value.trim();
        const formula = document.getElementById('note-formula-input').value.trim().replace(/^\$\$|\$\$$/g, '');
        const tagsStr = document.getElementById('note-tags-input').value;
        const tags = tagsStr.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        const mdContent = document.getElementById('note-md-textarea').value;

        try {
            let res;
            if (existing) {
                if (existing.type === 'pdf' && state.pendingNoteFile && state.pendingNoteFile.type === 'pdf') {
                    const fd = new FormData();
                    fd.append('file', state.pendingNoteFile.file);
                    fd.append('title', titleInput || existing.title);
                    fd.append('category', cat);
                    fd.append('summary', summary);
                    fd.append('formula', formula);
                    fd.append('tags', tags.join(','));
                    res = await API.updateNote(existing.id, fd);
                } else {
                    res = await API.updateNote(existing.id, {
                        title: titleInput || existing.title,
                        category: cat,
                        summary,
                        formula,
                        tags,
                        content: existing.type === 'md' ? mdContent : undefined
                    });
                }
            } else if (state.pendingNoteFile && state.pendingNoteFile.type === 'pdf') {
                const f = state.pendingNoteFile.file;
                const fd = new FormData();
                fd.append('file', f);
                fd.append('title', titleInput || f.name.replace(/\.pdf$/i, ''));
                fd.append('category', cat);
                fd.append('summary', summary);
                fd.append('formula', formula);
                fd.append('tags', (tags.length ? tags : ['PDF']).join(','));
                res = await API.createPdfNote(fd);
            } else {
                if (!titleInput && !mdContent.trim()) {
                    return showToast(global.t('toastNeedTitleOrBody'));
                }
                const fileSlug = (titleInput || 'note').replace(/[^\w\u4e00-\u9fa5-]+/g, '-').toLowerCase() + '.md';
                res = await API.createMarkdownNote({
                    title: titleInput || 'Untitled Note',
                    category: cat,
                    summary,
                    formula,
                    tags,
                    fileName: (state.pendingNoteFile && state.pendingNoteFile.file.name) || fileSlug,
                    content: mdContent
                });
            }

            const record = res.note;
            const idx = state.notes.findIndex(n => n.id === record.id);
            if (idx >= 0) state.notes[idx] = record;
            else state.notes.unshift(record);

            closeModal('note-modal');
            renderNotes();
            renderProfile();
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    // ======================================================================
    // Unified Fullscreen Reader + PDF.js View-Only Canvas Engine
    // ======================================================================
    function getReaderFilteredNotes() {
        const q = (state.readerFilter.query || '').trim().toLowerCase();
        return [...state.notes]
            .filter(n => state.readerFilter.category === 'all' || n.category === state.readerFilter.category)
            .filter(n => {
                if (!q) return true;
                return [n.title, n.summary, n.fileName, ...(n.tags || [])].join(' ').toLowerCase().includes(q);
            })
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }

    function renderReaderSidebar() {
        const cats = getAllCategories();
        const catWrap = document.getElementById('reader-sidebar-cats');
        if (catWrap) {
            catWrap.innerHTML = `<button type="button" class="pill-btn ${state.readerFilter.category === 'all' ? 'active' : ''}" data-rcat="all">${esc(global.t('catAll'))}</button>` +
                cats.map(c => `<button type="button" class="pill-btn ${state.readerFilter.category === c ? 'active' : ''}" data-rcat="${esc(c)}">${esc(categoryLabel(c))}</button>`).join('');
            catWrap.querySelectorAll('button').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.readerFilter.category = btn.dataset.rcat;
                    renderReaderSidebar();
                });
            });
        }

        const list = getReaderFilteredNotes();
        const listEl = document.getElementById('reader-note-list');
        const activeId = state.activeReaderNote ? state.activeReaderNote.id : null;

        if (!list.length) {
            listEl.innerHTML = `<div style="padding:1.2rem 0.6rem;text-align:center;color:var(--ink-muted);font-size:0.86rem;">${esc(global.t('noDataYet'))}</div>`;
        } else {
            listEl.innerHTML = list.map(n => `
                <button type="button" class="reader-note-item ${n.id === activeId ? 'active' : ''}" data-rnote-id="${esc(n.id)}">
                    <div class="reader-note-item-top">
                        <span>${esc(categoryLabel(n.category))} · ${n.type.toUpperCase()}</span>
                        <span>${esc(n.date || '')}</span>
                    </div>
                    <div class="reader-note-item-title">${esc(n.title)}</div>
                </button>
            `).join('');

            listEl.querySelectorAll('.reader-note-item').forEach(btn => {
                btn.addEventListener('click', () => {
                    openNoteById(btn.dataset.rnoteId);
                    if (window.innerWidth <= 860) {
                        setReaderSidebarOpen(false);
                    }
                });
            });
        }

        const curIdx = list.findIndex(n => n.id === activeId);
        const prevBtn = document.getElementById('reader-prev-btn');
        const nextBtn = document.getElementById('reader-next-btn');
        if (prevBtn) prevBtn.disabled = curIdx <= 0;
        if (nextBtn) nextBtn.disabled = curIdx === -1 || curIdx >= list.length - 1;
    }

    function setReaderSidebarOpen(isOpen) {
        state.readerSidebarOpen = !!isOpen;
        const overlay = document.getElementById('note-reader');
        if (overlay) {
            overlay.classList.toggle('sidebar-collapsed', !state.readerSidebarOpen);
        }
    }

    function stepReaderNote(delta) {
        const list = getReaderFilteredNotes();
        if (!list.length || !state.activeReaderNote) return;
        const idx = list.findIndex(n => n.id === state.activeReaderNote.id);
        const target = list[idx + delta];
        if (target) openNoteById(target.id);
    }

    function updatePdfToolbar() {
        document.getElementById('pdf-page-indicator').textContent = `${state.pdfCurrentPage} / ${state.pdfTotalPages}`;
        document.getElementById('pdf-zoom-label').textContent = `${Math.round(state.pdfZoom * 100)}%`;
        document.getElementById('pdf-prev-btn').disabled = state.pdfCurrentPage <= 1;
        document.getElementById('pdf-next-btn').disabled = state.pdfCurrentPage >= state.pdfTotalPages;
        document.getElementById('pdf-guest-pill').style.display = isLoggedIn() ? 'none' : 'inline-flex';
    }

    async function renderPdfPages() {
        const container = document.getElementById('pdf-canvas-container');
        if (!state.pdfDoc || !container) return;
        const mySeq = ++state.pdfRenderSeq;
        container.innerHTML = '';

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const total = state.pdfDoc.numPages;
        state.pdfTotalPages = total;
        updatePdfToolbar();

        for (let pageNum = 1; pageNum <= total; pageNum++) {
            if (mySeq !== state.pdfRenderSeq) return;
            const page = await state.pdfDoc.getPage(pageNum);
            const viewport = page.getViewport({ scale: state.pdfZoom });

            const sheet = document.createElement('div');
            sheet.className = 'pdf-page-sheet';
            sheet.dataset.pageNum = String(pageNum);

            const canvas = document.createElement('canvas');
            canvas.width = Math.floor(viewport.width * dpr);
            canvas.height = Math.floor(viewport.height * dpr);
            canvas.style.width = `${Math.floor(viewport.width)}px`;
            canvas.style.height = `${Math.floor(viewport.height)}px`;

            const numLabel = document.createElement('div');
            numLabel.className = 'pdf-page-num';
            numLabel.textContent = `${pageNum} / ${total}`;

            sheet.appendChild(canvas);
            sheet.appendChild(numLabel);
            container.appendChild(sheet);

            const ctx = canvas.getContext('2d');
            ctx.scale(dpr, dpr);
            await page.render({ canvasContext: ctx, viewport }).promise;
        }
    }

    async function loadPdfInCanvas(note) {
        const container = document.getElementById('pdf-canvas-container');
        const scrollWrap = document.getElementById('pdf-canvas-scroll');
        container.innerHTML = `<div class="pdf-status-msg">${esc(global.t('pdfLoading'))}</div>`;
        if (scrollWrap) scrollWrap.scrollTop = 0;

        if (state.pdfDoc) {
            try { state.pdfDoc.destroy(); } catch (_) {}
            state.pdfDoc = null;
        }
        state.pdfCurrentPage = 1;
        state.pdfTotalPages = 1;
        updatePdfToolbar();

        try {
            const resp = await fetch(API.getNotePdfViewUrl(note.id), { credentials: 'include' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = new Uint8Array(await resp.arrayBuffer());

            if (!global.pdfjsLib) {
                throw new Error('PDF.js not loaded');
            }
            global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
            const task = global.pdfjsLib.getDocument({ data });
            state.pdfDoc = await task.promise;
            state.pdfTotalPages = state.pdfDoc.numPages;
            state.pdfCurrentPage = 1;
            await renderPdfPages();
        } catch (err) {
            console.error('PDF render error:', err);
            container.innerHTML = `<div class="pdf-status-msg">${esc(global.t('pdfLoadError'))}</div>`;
        }
    }

    function scrollToPdfPage(pageNum) {
        const target = Math.max(1, Math.min(state.pdfTotalPages, pageNum));
        state.pdfCurrentPage = target;
        updatePdfToolbar();
        const sheet = document.querySelector(`#pdf-canvas-container .pdf-page-sheet[data-page-num="${target}"]`);
        if (sheet) {
            sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    async function openNoteById(id) {
        const note = state.notes.find(n => n.id === id);
        if (!note) return;
        state.activeReaderNote = note;

        const overlay = document.getElementById('note-reader');
        const fmtBadge = document.getElementById('reader-fmt-badge');
        const catBadge = document.getElementById('reader-cat-badge');
        const titleEl = document.getElementById('reader-title');
        const metaEl = document.getElementById('reader-meta');
        const newTabBtn = document.getElementById('reader-newtab-btn');
        const editBtn = document.getElementById('reader-edit-btn');
        const dlBtn = document.getElementById('reader-download-btn');
        const loginDlBtn = document.getElementById('reader-login-download-btn');
        const mdPane = document.getElementById('md-reader-pane');
        const pdfPane = document.getElementById('pdf-reader-pane');

        fmtBadge.textContent = note.type.toUpperCase();
        fmtBadge.className = 'badge-format ' + (note.type === 'pdf' ? 'pdf' : 'md');
        catBadge.textContent = categoryLabel(note.category);
        catBadge.setAttribute('data-cat', note.category);
        titleEl.textContent = note.title;
        metaEl.textContent = note.type === 'pdf' ? formatSize(note.size) : (note.date || '');

        const logged = isLoggedIn();
        const admin = isAdmin();
        editBtn.style.display = admin ? 'inline-flex' : 'none';
        dlBtn.style.display = logged ? 'inline-flex' : 'none';
        loginDlBtn.style.display = logged ? 'none' : 'inline-flex';
        newTabBtn.style.display = (logged && note.type === 'pdf') ? 'inline-flex' : 'none';

        if (note.type === 'pdf') {
            mdPane.classList.remove('active');
            pdfPane.classList.add('active');
            loadPdfInCanvas(note);
        } else {
            pdfPane.classList.remove('active');
            mdPane.classList.add('active');

            document.getElementById('md-paper-title').textContent = note.title;
            document.getElementById('md-paper-sub').innerHTML = `
                <span>${esc(categoryLabel(note.category))}</span>
                <span>${esc(note.date || '')}</span>
                ${(note.tags || []).map(tg => `<span>#${esc(tg)}</span>`).join('')}
            `;

            const rendered = MD.renderMarkdown(note.content || '');
            const bodyEl = document.getElementById('md-paper-body');
            bodyEl.innerHTML = rendered.html;

            const tocEl = document.getElementById('md-toc');
            const tocLinks = document.getElementById('md-toc-links');
            if (rendered.toc.length >= 2) {
                tocEl.classList.add('has-toc');
                tocLinks.innerHTML = rendered.toc.map(h =>
                    `<a href="#${esc(h.id)}" class="toc-h${h.level}" data-toc-id="${esc(h.id)}">${esc(h.text)}</a>`
                ).join('');
                tocLinks.querySelectorAll('a').forEach(a => {
                    a.addEventListener('click', (e) => {
                        e.preventDefault();
                        const target = bodyEl.querySelector('#' + a.dataset.tocId);
                        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                });
            } else {
                tocEl.classList.remove('has-toc');
                tocLinks.innerHTML = '';
            }

            const scrollBox = document.getElementById('md-reader-scroll');
            if (scrollBox) scrollBox.scrollTop = 0;
            MD.typesetMath(bodyEl);
        }

        setReaderSidebarOpen(state.readerSidebarOpen);
        renderReaderSidebar();
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeReaders() {
        document.getElementById('note-reader').classList.remove('active');
        state.pdfRenderSeq++;
        if (state.pdfDoc) {
            try { state.pdfDoc.destroy(); } catch (_) {}
            state.pdfDoc = null;
        }
        const pdfBox = document.getElementById('pdf-canvas-container');
        if (pdfBox) pdfBox.innerHTML = '';
        if (!document.querySelector('.modal-backdrop.active')) {
            document.body.style.overflow = '';
        }
    }

    function downloadNoteById(id) {
        if (!isLoggedIn()) {
            openAuthModal('login', global.t('authLoginToDownloadTip'));
            return;
        }
        const a = document.createElement('a');
        a.href = API.getNoteDownloadUrl(id);
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    async function deleteNoteById(id) {
        if (!isAdmin()) return;
        if (!confirm(global.t('confirmDeleteNote'))) return;
        try {
            await API.deleteNote(id);
            state.notes = state.notes.filter(n => n.id !== id);
            renderNotes();
            renderProfile();
            showToast(global.t('toastDeleted'));
        } catch (err) {
            showToast(err.message);
        }
    }

    // ======================================================================
    // Shared Comments Renderer (Thoughts & Life Sharing)
    // ======================================================================
    function getCommentsFor(targetType, targetId) {
        return state.comments.filter(c => c.targetType === targetType && c.targetId === targetId);
    }

    function buildCommentsMarkup(targetType, targetId) {
        const list = getCommentsFor(targetType, targetId);
        const listHtml = list.length
            ? `<div class="comments-list">${list.map(c => `
                <div class="comment-item ${c.authorRole === 'admin' ? 'by-admin' : ''}">
                    <div class="comment-meta">
                        <div class="comment-author-wrap">
                            <span class="comment-author">@${esc(c.authorUsername)}</span>
                            ${c.authorRole === 'admin' ? `<span class="comment-role-badge">${esc(global.t('authAdminBadge'))}</span>` : ''}
                            <span class="comment-time">${esc(formatDateTime(c.createdAt))}</span>
                        </div>
                        ${c.canDelete ? `<button type="button" class="comment-del-btn" data-del-comment="${esc(c.id)}" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>` : ''}
                    </div>
                    <div class="comment-body">${esc(c.content)}</div>
                </div>
            `).join('')}</div>`
            : `<div class="comments-empty">${esc(global.t('commentsEmpty'))}</div>`;

        const inputHtml = isLoggedIn()
            ? `<form class="comment-form" data-comment-form="${esc(targetType)}:${esc(targetId)}">
                    <textarea class="textarea-sketch" placeholder="${esc(global.t('commentPlaceholder'))}" maxlength="1000" required></textarea>
                    <div class="comment-form-foot">
                        <button type="submit" class="btn-sketch primary sm">${esc(global.t('commentSubmitBtn'))}</button>
                    </div>
               </form>`
            : `<div class="comment-guest-bar">
                    <span class="comment-guest-bar-left">${SK.ICONS.lock}<span>${esc(global.t('commentGuestPrompt'))}</span></span>
                    <button type="button" class="btn-sketch subtle sm" data-open-auth-comment="1">${esc(global.t('commentGuestLoginBtn'))}</button>
               </div>`;

        return listHtml + inputHtml;
    }

    function wireCommentsEvents(container, targetType, targetId, onUpdated) {
        container.querySelectorAll('[data-open-auth-comment]').forEach(btn => {
            btn.addEventListener('click', () => openAuthModal('login', global.t('commentGuestPrompt')));
        });

        container.querySelectorAll('[data-del-comment]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm(global.t('confirmDeleteComment'))) return;
                const cid = btn.dataset.delComment;
                try {
                    await API.deleteComment(cid);
                    state.comments = state.comments.filter(c => c.id !== cid);
                    onUpdated();
                    showToast(global.t('commentDeletedToast'));
                } catch (err) {
                    showToast(err.message);
                }
            });
        });

        const form = container.querySelector('.comment-form');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const ta = form.querySelector('textarea');
                const btn = form.querySelector('button[type="submit"]');
                const content = ta.value.trim();
                if (!content) return;
                btn.disabled = true;
                try {
                    const res = await API.createComment({ targetType, targetId, content });
                    state.comments.push(res.comment);
                    ta.value = '';
                    onUpdated();
                    showToast(global.t('commentPostedToast'));
                } catch (err) {
                    showToast(err.message);
                } finally {
                    btn.disabled = false;
                }
            });
        }
    }

    // ======================================================================
    // Section 3: Thoughts (随想记录)
    // ======================================================================
    function renderMoodPicker() {
        const moods = global.t('moods');
        const wrap = document.getElementById('composer-moods');
        if (!wrap) return;
        wrap.innerHTML = Object.keys(SK.MOOD_ICONS).map(m => `
            <button type="button" class="mood-btn ${state.composerMood === m ? 'active' : ''}" data-mood="${m}">
                ${SK.MOOD_ICONS[m]}<span>${esc(moods[m] || m)}</span>
            </button>
        `).join('');
        wrap.querySelectorAll('button').forEach(b => {
            b.addEventListener('click', () => {
                state.composerMood = b.dataset.mood;
                renderMoodPicker();
            });
        });
    }

    function renderComposerThumbs() {
        const wrap = document.getElementById('composer-thumbs');
        if (!wrap) return;
        wrap.innerHTML = state.composerImages.map((src, idx) => `
            <div class="composer-thumb">
                <img src="${esc(src)}" alt="attachment">
                <button type="button" data-idx="${idx}" aria-label="remove">&times;</button>
            </div>
        `).join('');
        wrap.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                state.composerImages.splice(Number(btn.dataset.idx), 1);
                renderComposerThumbs();
            });
        });
    }

    function expandComposer(thought = null) {
        if (!isAdmin()) return;
        const box = document.getElementById('thought-composer');
        box.classList.add('expanded');
        if (thought) {
            state.editingThoughtId = thought.id;
            document.getElementById('thought-title-input').value = thought.title || '';
            document.getElementById('thought-body-input').value = thought.content || '';
            document.getElementById('thought-tags-input').value = (thought.tags || []).join(', ');
            document.getElementById('thought-pin-input').checked = !!thought.pinned;
            state.composerMood = thought.mood || 'tea';
            state.composerImages = Array.isArray(thought.images) ? thought.images.slice() : [];
            document.getElementById('thought-publish-btn').textContent = global.t('saveChangesBtn');
        } else {
            state.editingThoughtId = null;
            document.getElementById('thought-title-input').value = '';
            document.getElementById('thought-body-input').value = '';
            document.getElementById('thought-tags-input').value = '';
            document.getElementById('thought-pin-input').checked = false;
            state.composerMood = 'tea';
            state.composerImages = [];
            document.getElementById('thought-publish-btn').textContent = global.t('publishBtn');
        }
        renderMoodPicker();
        renderComposerThumbs();
        document.getElementById('thought-body-input').focus();
    }

    function collapseComposer() {
        document.getElementById('thought-composer').classList.remove('expanded');
        state.editingThoughtId = null;
        state.composerImages = [];
        renderComposerThumbs();
    }

    async function publishThought(e) {
        e.preventDefault();
        if (!isAdmin()) return;
        const title = document.getElementById('thought-title-input').value.trim();
        const content = document.getElementById('thought-body-input').value.trim();
        if (!content && !title) return showToast(global.t('toastNeedTitleOrBody'));

        const tags = document.getElementById('thought-tags-input').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        const pinned = document.getElementById('thought-pin-input').checked;
        const payload = {
            title,
            content,
            mood: state.composerMood,
            tags,
            pinned,
            images: state.composerImages.slice()
        };

        try {
            let res;
            if (state.editingThoughtId) {
                res = await API.updateThought(state.editingThoughtId, payload);
            } else {
                res = await API.createThought(payload);
            }
            const post = res.thought;
            const idx = state.thoughts.findIndex(x => x.id === post.id);
            if (idx >= 0) state.thoughts[idx] = post;
            else state.thoughts.unshift(post);

            collapseComposer();
            renderThoughts();
            renderProfile();
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    function renderThoughts() {
        renderMoodPicker();
        const allTags = new Set();
        state.thoughts.forEach(th => (th.tags || []).forEach(tg => allTags.add(tg)));

        const tagBar = document.getElementById('thoughts-tag-filters');
        tagBar.innerHTML = `<button class="pill-btn ${state.thoughtsFilter.tag === 'all' ? 'active' : ''}" data-tag="all">${esc(global.t('catAll'))}</button>` +
            Array.from(allTags).map(tg => `<button class="pill-btn ${state.thoughtsFilter.tag === tg ? 'active' : ''}" data-tag="${esc(tg)}">#${esc(tg)}</button>`).join('');

        tagBar.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                state.thoughtsFilter.tag = btn.dataset.tag;
                renderThoughts();
            });
        });

        const q = state.thoughtsFilter.query.trim().toLowerCase();
        const sorted = [...state.thoughts]
            .filter(th => state.thoughtsFilter.tag === 'all' || (th.tags || []).includes(state.thoughtsFilter.tag))
            .filter(th => {
                if (!q) return true;
                return [th.title, th.content, ...(th.tags || [])].join(' ').toLowerCase().includes(q);
            })
            .sort((a, b) => {
                if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
                return (b.createdAt || '').localeCompare(a.createdAt || '');
            });

        const stream = document.getElementById('thoughts-stream');
        if (!sorted.length) {
            stream.innerHTML = `
                <div class="draft-frame empty-sketch">
                    ${SK.ILLUSTRATIONS.unwrittenPage}
                    <p>${esc(global.t('thoughtsEmpty'))}</p>
                </div>
            `;
            return;
        }

        const admin = isAdmin();
        const moods = global.t('moods');

        stream.innerHTML = sorted.map((th, idx) => {
            const rendered = MD.renderMarkdown(th.content || '');
            const moodIcon = SK.MOOD_ICONS[th.mood] || SK.MOOD_ICONS.tea;
            const moodLabel = moods[th.mood] || '';
            const imgs = Array.isArray(th.images) && th.images.length
                ? `<div class="thought-images">${th.images.map((src, i) => `
                    <button type="button" class="thought-img-btn" data-img-idx="${i}">
                        <img src="${esc(src)}" alt="thought attachment">
                    </button>`).join('')}</div>`
                : '';

            const cmtCount = getCommentsFor('thought', th.id).length;
            const isOpen = state.openThoughtComments.has(th.id) || cmtCount > 0;

            return `
                <article class="sketch-card card-deal thought-post" style="--i:${idx}" data-thought-id="${esc(th.id)}">
                    <div class="thought-meta">
                        <div class="thought-meta-left">
                            <span class="mono">${esc(formatDateTime(th.createdAt))}</span>
                            <span class="thought-mood">${moodIcon}<span>${esc(moodLabel)}</span></span>
                            ${th.pinned ? `<span class="pin-stamp">${esc(global.t('pinnedLabel'))}</span>` : ''}
                        </div>
                        ${admin ? `
                            <div class="note-card-actions">
                                <button type="button" class="btn-icon" data-tact="pin" title="${esc(th.pinned ? global.t('unpinAction') : global.t('pinAction'))}">${SK.ICONS.pin}</button>
                                <button type="button" class="btn-icon" data-tact="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                                <button type="button" class="btn-icon" data-tact="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                            </div>
                        ` : ''}
                    </div>
                    ${th.title ? `<h3 class="thought-title">${esc(th.title)}</h3>` : ''}
                    <div class="md-body">${rendered.html}</div>
                    ${imgs}
                    <div class="thought-foot">
                        <div class="thought-tags">
                            ${(th.tags || []).map(tg => `<button type="button" class="tag-link" data-jump-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
                        </div>
                        <button type="button" class="comments-toggle-btn ${isOpen ? 'open' : ''}" data-toggle-comments="${esc(th.id)}">
                            ${SK.ICONS.comment}
                            <span>${cmtCount} ${esc(global.t('commentsLabel'))}</span>
                        </button>
                    </div>
                    <div class="comments-box" data-comments-panel="${esc(th.id)}" style="display:${isOpen ? 'block' : 'none'};">
                        ${buildCommentsMarkup('thought', th.id)}
                    </div>
                </article>
            `;
        }).join('');

        stream.querySelectorAll('.thought-post').forEach(postEl => {
            const id = postEl.dataset.thoughtId;
            const post = state.thoughts.find(x => x.id === id);

            postEl.querySelectorAll('[data-tact]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (!isAdmin()) return;
                    const act = btn.dataset.tact;
                    try {
                        if (act === 'pin') {
                            const res = await API.updateThought(id, { pinned: !post.pinned });
                            post.pinned = res.thought.pinned;
                            renderThoughts();
                        } else if (act === 'edit') {
                            expandComposer(post);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        } else if (act === 'delete') {
                            if (!confirm(global.t('confirmDeleteThought'))) return;
                            await API.deleteThought(id);
                            state.thoughts = state.thoughts.filter(x => x.id !== id);
                            state.comments = state.comments.filter(c => !(c.targetType === 'thought' && c.targetId === id));
                            renderThoughts();
                            renderProfile();
                            showToast(global.t('toastDeleted'));
                        }
                    } catch (err) {
                        showToast(err.message);
                    }
                });
            });

            postEl.querySelectorAll('[data-jump-tag]').forEach(tgBtn => {
                tgBtn.addEventListener('click', () => {
                    state.thoughtsFilter.tag = tgBtn.dataset.jumpTag;
                    renderThoughts();
                });
            });

            postEl.querySelectorAll('[data-img-idx]').forEach(imgBtn => {
                imgBtn.addEventListener('click', () => {
                    const src = post.images[Number(imgBtn.dataset.imgIdx)];
                    openLightbox({ imageDataUrl: src, title: post.title || formatDateTime(post.createdAt), caption: '' }, false);
                });
            });

            const toggleBtn = postEl.querySelector('[data-toggle-comments]');
            const panel = postEl.querySelector('[data-comments-panel]');
            if (toggleBtn && panel) {
                toggleBtn.addEventListener('click', () => {
                    const nowHidden = panel.style.display === 'none';
                    panel.style.display = nowHidden ? 'block' : 'none';
                    toggleBtn.classList.toggle('open', nowHidden);
                    if (nowHidden) state.openThoughtComments.add(id);
                    else state.openThoughtComments.delete(id);
                });

                wireCommentsEvents(panel, 'thought', id, () => {
                    state.openThoughtComments.add(id);
                    renderThoughts();
                });
            }
        });

        MD.typesetMath(stream);
    }

    // ======================================================================
    // Section 4: Life Sharing (生活分享) + Lightbox Comments
    // ======================================================================
    function renderLife() {
        const filterWrap = document.getElementById('life-cat-filters');
        filterWrap.innerHTML = `<button class="pill-btn ${state.lifeFilter.category === 'all' ? 'active' : ''}" data-lcat="all">${esc(global.t('lifeAll'))}</button>` +
            LIFE_CATS.map(c => `<button class="pill-btn ${state.lifeFilter.category === c ? 'active' : ''}" data-lcat="${c}">${esc(lifeCatLabel(c))}</button>`).join('');

        filterWrap.querySelectorAll('button').forEach(b => {
            b.addEventListener('click', () => {
                state.lifeFilter.category = b.dataset.lcat;
                renderLife();
            });
        });

        const items = state.life
            .filter(item => state.lifeFilter.category === 'all' || item.category === state.lifeFilter.category)
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

        const admin = isAdmin();
        const grid = document.getElementById('life-grid');
        const cardsHtml = items.map((item, idx) => {
            const media = item.imageDataUrl
                ? `<img src="${esc(item.imageDataUrl)}" alt="${esc(item.title)}">`
                : (SK.ILLUSTRATIONS[item.sketchKey] || SK.ILLUSTRATIONS.sketchDesk);
            const metaRight = item.location || lifeCatLabel(item.category);
            const cmtCount = getCommentsFor('life', item.id).length;

            return `
                <article class="polaroid-card card-deal" style="--i:${idx}" data-life-id="${esc(item.id)}">
                    <span class="washi-tape" aria-hidden="true"></span>
                    <div class="polaroid-frame">${media}</div>
                    <div class="polaroid-meta">
                        <span>${esc(item.date || '')}</span>
                        <span>${esc(metaRight)}</span>
                    </div>
                    <h3 class="polaroid-title">${esc(item.title)}</h3>
                    <p class="polaroid-caption">${esc(item.caption || '')}</p>
                    <div class="polaroid-foot-row">
                        <span class="polaroid-comment-chip">${SK.ICONS.comment}<span>${cmtCount} ${esc(global.t('commentsLabel'))}</span></span>
                        ${admin ? `
                            <div style="display:flex;gap:0.3rem;">
                                <button type="button" class="btn-icon" data-lact="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                                <button type="button" class="btn-icon" data-lact="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                            </div>
                        ` : ''}
                    </div>
                </article>
            `;
        }).join('');

        const unwrittenCard = admin ? `
            <div class="unwritten-card" id="life-unwritten-trigger">
                ${SK.ILLUSTRATIONS.unwrittenPage}
                <h4>${esc(global.t('unwrittenTitle'))}</h4>
                <p>${esc(global.t('unwrittenDesc'))}</p>
            </div>
        ` : (!items.length ? `
            <div class="draft-frame empty-sketch">
                ${SK.ILLUSTRATIONS.unwrittenPage}
                <p>${esc(global.t('lifeEmpty'))}</p>
            </div>
        ` : '');

        grid.innerHTML = cardsHtml + unwrittenCard;

        grid.querySelectorAll('.polaroid-card').forEach(card => {
            const id = card.dataset.lifeId;
            const item = state.life.find(x => x.id === id);
            card.addEventListener('click', (e) => {
                const act = e.target.closest('[data-lact]');
                if (!act) {
                    openLightbox(item, true);
                    return;
                }
                e.stopPropagation();
                if (act.dataset.lact === 'edit') {
                    openLifeModal(id);
                } else if (act.dataset.lact === 'delete') {
                    deleteLifeItem(id);
                }
            });
        });

        const trigger = document.getElementById('life-unwritten-trigger');
        if (trigger) {
            trigger.addEventListener('click', () => openLifeModal(null));
        }
    }

    function openLifeModal(id = null) {
        if (!isAdmin()) return;
        state.editingLifeId = id;
        const item = id ? state.life.find(x => x.id === id) : null;
        state.pendingLifePhoto = item ? (item.imageDataUrl || '') : '';

        document.getElementById('life-modal-title').textContent = item ? global.t('modalLifeTitleEdit') : global.t('modalLifeTitleNew');
        document.getElementById('life-title-input').value = item ? item.title : '';
        document.getElementById('life-cat-select').value = item ? (item.category || 'daily') : 'daily';
        document.getElementById('life-date-input').value = item ? (item.date || '') : new Date().toISOString().slice(0, 10);
        document.getElementById('life-loc-input').value = item ? (item.location || '') : '';
        document.getElementById('life-caption-input').value = item ? (item.caption || '') : '';
        document.getElementById('life-file-input').value = '';

        const motifSel = document.getElementById('life-sketch-select');
        const motifs = global.t('sketchMotifs');
        motifSel.innerHTML = Object.keys(motifs).map(k => `<option value="${k}">${esc(motifs[k])}</option>`).join('');
        motifSel.value = item && item.sketchKey ? item.sketchKey : 'sketchDesk';

        updateLifePhotoPreview();
        openModal('life-modal');
    }

    function updateLifePhotoPreview() {
        const label = document.getElementById('life-photo-status');
        const clearBtn = document.getElementById('life-clear-photo-btn');
        if (state.pendingLifePhoto) {
            label.textContent = 'Photo attached';
            clearBtn.style.display = 'inline-flex';
        } else {
            label.textContent = '';
            clearBtn.style.display = 'none';
        }
    }

    async function saveLifeForm(e) {
        e.preventDefault();
        if (!isAdmin()) return;
        const title = document.getElementById('life-title-input').value.trim();
        const caption = document.getElementById('life-caption-input').value.trim();
        if (!title && !caption) return showToast(global.t('toastNeedTitleOrBody'));

        const payload = {
            title: title || 'Untitled Moment',
            category: document.getElementById('life-cat-select').value,
            date: document.getElementById('life-date-input').value || new Date().toISOString().slice(0, 10),
            location: document.getElementById('life-loc-input').value.trim(),
            caption,
            imageDataUrl: state.pendingLifePhoto || '',
            sketchKey: document.getElementById('life-sketch-select').value
        };

        try {
            let res;
            if (state.editingLifeId) {
                res = await API.updateLife(state.editingLifeId, payload);
            } else {
                res = await API.createLife(payload);
            }
            const item = res.item;
            const idx = state.life.findIndex(x => x.id === item.id);
            if (idx >= 0) state.life[idx] = item;
            else state.life.unshift(item);

            closeModal('life-modal');
            renderLife();
            renderProfile();
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    async function deleteLifeItem(id) {
        if (!isAdmin()) return;
        if (!confirm(global.t('confirmDeleteLife'))) return;
        try {
            await API.deleteLife(id);
            state.life = state.life.filter(x => x.id !== id);
            state.comments = state.comments.filter(c => !(c.targetType === 'life' && c.targetId === id));
            renderLife();
            renderProfile();
            showToast(global.t('toastDeleted'));
        } catch (err) {
            showToast(err.message);
        }
    }

    function renderLightboxComments(lifeId) {
        const wrap = document.getElementById('lightbox-comments-wrap');
        if (!wrap) return;
        if (!lifeId) {
            wrap.style.display = 'none';
            wrap.innerHTML = '';
            return;
        }
        const cnt = getCommentsFor('life', lifeId).length;
        wrap.style.display = 'block';
        wrap.innerHTML = `
            <h4 class="lightbox-comments-title">${SK.ICONS.comment}<span>${esc(global.t('commentsLabel'))} (${cnt})</span></h4>
            ${buildCommentsMarkup('life', lifeId)}
        `;
        wireCommentsEvents(wrap, 'life', lifeId, () => {
            renderLightboxComments(lifeId);
            renderLife();
        });
    }

    function openLightbox(item, enableComments = false) {
        if (!item) return;
        const media = document.getElementById('lightbox-media');
        if (item.imageDataUrl) {
            media.innerHTML = `<img src="${esc(item.imageDataUrl)}" alt="${esc(item.title || '')}">`;
        } else {
            media.innerHTML = SK.ILLUSTRATIONS[item.sketchKey] || SK.ILLUSTRATIONS.sketchDesk;
        }
        document.getElementById('lightbox-title').textContent = item.title || '';
        document.getElementById('lightbox-meta').textContent = [item.date, item.location].filter(Boolean).join(' · ');
        document.getElementById('lightbox-caption').textContent = item.caption || '';

        state.activeLightboxLifeId = enableComments && item.id ? item.id : null;
        renderLightboxComments(state.activeLightboxLifeId);
        openModal('lightbox-modal');
    }

    // ======================================================================
    // Section 5: Admin Console (Registrations + Gmail, Errata, Mail Logs, Security)
    // ======================================================================
    async function loadAdminData() {
        if (!isAdmin()) return;
        try {
            const [usersRes, errataRes, mailRes] = await Promise.all([
                API.adminGetUsers(),
                API.adminGetErrata(),
                API.adminGetMailLogs()
            ]);
            state.adminUsers = (usersRes.users || []).filter(u => u.role !== 'admin');
            state.adminMailConfigured = Boolean(usersRes.mailConfigured);
            state.adminErrata = errataRes.errata || [];
            state.adminMailLogs = mailRes.logs || [];

            state.adminSummary = {
                pendingUsers: state.adminUsers.filter(u => u.status === 'pending').length,
                openErrata: state.adminErrata.filter(e => e.status === 'open').length,
                mailConfigured: state.adminMailConfigured
            };
            updateRoleVisibility();
            renderAdminConsole();
        } catch (err) {
            showToast(err.message);
        }
    }

    function mailBadgeHtml(status) {
        if (status === 'sent') return `<span class="status-pill sent">${SK.ICONS.mail}<span>${esc(global.t('adminMailSentBadge'))}</span></span>`;
        if (status === 'logged_preview') return `<span class="status-pill preview">${SK.ICONS.mail}<span>${esc(global.t('adminMailPreviewBadge'))}</span></span>`;
        if (status === 'failed') return `<span class="status-pill failed">${SK.ICONS.mail}<span>${esc(global.t('adminMailFailedBadge'))}</span></span>`;
        return '';
    }

    function renderAdminConsole() {
        if (!isAdmin()) return;

        const pendingCnt = state.adminUsers.filter(u => u.status === 'pending').length;
        const approvedCnt = state.adminUsers.filter(u => u.status === 'approved').length;
        const openErrCnt = state.adminErrata.filter(e => e.status === 'open').length;

        document.getElementById('admin-tab-users-cnt').textContent = String(pendingCnt);
        document.getElementById('admin-tab-errata-cnt').textContent = String(openErrCnt);

        const kpi = document.getElementById('admin-kpi-strip');
        kpi.innerHTML = `
            <div class="admin-kpi-card">
                <div class="admin-kpi-num">${pendingCnt}</div>
                <div class="admin-kpi-label">${esc(global.t('adminKpiPending'))}</div>
            </div>
            <div class="admin-kpi-card">
                <div class="admin-kpi-num">${approvedCnt}</div>
                <div class="admin-kpi-label">${esc(global.t('adminKpiApproved'))}</div>
            </div>
            <div class="admin-kpi-card">
                <div class="admin-kpi-num">${openErrCnt}</div>
                <div class="admin-kpi-label">${esc(global.t('adminKpiErrata'))}</div>
            </div>
            <div class="admin-kpi-card">
                <div class="admin-kpi-num" style="font-size:1.25rem;padding-top:0.2rem;">${esc(state.adminMailConfigured ? global.t('adminMailReady') : global.t('adminMailPreview'))}</div>
                <div class="admin-kpi-label">${esc(global.t('adminKpiMail'))}</div>
            </div>
        `;

        document.querySelectorAll('#admin-tab-pills button[data-admin-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.adminTab === state.adminTab);
        });

        const body = document.getElementById('admin-tab-body');

        // ---- Tab 1: Registrations ----
        if (state.adminTab === 'users') {
            const bannerClass = state.adminMailConfigured ? 'admin-banner ready' : 'admin-banner';
            const bannerText = state.adminMailConfigured ? global.t('adminMailBannerReady') : global.t('adminMailBannerPreview');

            const f = state.adminUserFilter;
            const list = state.adminUsers.filter(u => f === 'all' || u.status === f);
            const cntPending = state.adminUsers.filter(u => u.status === 'pending').length;
            const cntApproved = state.adminUsers.filter(u => u.status === 'approved').length;
            const cntRejected = state.adminUsers.filter(u => u.status === 'rejected').length;

            body.innerHTML = `
                <div class="${bannerClass}">${SK.ICONS.mail}<div>${esc(bannerText)}</div></div>
                <div class="admin-filter-row">
                    <div class="filter-pills" id="admin-user-filters">
                        <button type="button" class="pill-btn ${f === 'pending' ? 'active' : ''}" data-uf="pending">${esc(global.t('adminFilterPending'))} (${cntPending})</button>
                        <button type="button" class="pill-btn ${f === 'approved' ? 'active' : ''}" data-uf="approved">${esc(global.t('adminFilterApproved'))} (${cntApproved})</button>
                        <button type="button" class="pill-btn ${f === 'rejected' ? 'active' : ''}" data-uf="rejected">${esc(global.t('adminFilterRejected'))} (${cntRejected})</button>
                        <button type="button" class="pill-btn ${f === 'all' ? 'active' : ''}" data-uf="all">${esc(global.t('adminFilterAll'))} (${state.adminUsers.length})</button>
                    </div>
                </div>
                <div class="admin-list">
                    ${!list.length ? `<div class="draft-frame empty-sketch"><p>${esc(global.t('adminNoUsers'))}</p></div>` : list.map(u => {
                        const statusLabel = u.status === 'pending'
                            ? global.t('adminStatusPending')
                            : (u.status === 'approved' ? global.t('adminStatusApproved') : global.t('adminStatusRejected'));
                        return `
                            <article class="sketch-card admin-card" data-uid="${esc(u.id)}">
                                <div class="admin-card-head">
                                    <div>
                                        <div class="admin-card-title">@${esc(u.username)}</div>
                                    </div>
                                    <div class="admin-badges">
                                        <span class="status-pill">${u.preferredLang === 'en' ? 'EN' : '中文'}</span>
                                        <span class="status-pill ${esc(u.status)}">${esc(statusLabel)}</span>
                                        ${mailBadgeHtml(u.welcomeMailStatus)}
                                    </div>
                                </div>
                                <div class="admin-kv-grid">
                                    <div>
                                        <span class="admin-kv-label">${esc(global.t('adminRealNameTag'))}</span>
                                        <span class="admin-kv-value highlight-name">${esc(u.realName)}</span>
                                    </div>
                                    <div>
                                        <span class="admin-kv-label">${esc(global.t('adminEmailTag'))}</span>
                                        <span class="admin-kv-value mono">${esc(u.email)}</span>
                                    </div>
                                    <div>
                                        <span class="admin-kv-label">${esc(global.t('adminSubmittedAt'))}</span>
                                        <span class="admin-kv-value mono">${esc(formatDateTime(u.createdAt))}</span>
                                    </div>
                                    <div>
                                        <span class="admin-kv-label">${esc(global.t('adminReviewedAt'))}</span>
                                        <span class="admin-kv-value mono">${esc(u.reviewedAt ? formatDateTime(u.reviewedAt) : '—')}</span>
                                    </div>
                                </div>
                                <div class="admin-card-actions">
                                    ${u.status !== 'approved' ? `
                                        <button type="button" class="btn-sketch primary sm" data-uact="approve">
                                            ${SK.ICONS.check}<span>${esc(global.t('adminApproveBtn'))}</span>
                                        </button>
                                    ` : `
                                        <button type="button" class="btn-sketch subtle sm" data-uact="resend">
                                            ${SK.ICONS.mail}<span>${esc(global.t('adminResendMailBtn'))}</span>
                                        </button>
                                    `}
                                    ${u.status === 'pending' ? `
                                        <button type="button" class="btn-sketch subtle sm" data-uact="reject">${esc(global.t('adminRejectBtn'))}</button>
                                    ` : ''}
                                    <button type="button" class="btn-sketch subtle danger sm" data-uact="delete">${esc(global.t('adminDeleteUserBtn'))}</button>
                                </div>
                            </article>
                        `;
                    }).join('')}
                </div>
            `;

            body.querySelectorAll('#admin-user-filters button').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.adminUserFilter = btn.dataset.uf;
                    renderAdminConsole();
                });
            });

            body.querySelectorAll('.admin-card[data-uid]').forEach(card => {
                const uid = card.dataset.uid;
                card.querySelectorAll('[data-uact]').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const act = btn.dataset.uact;
                        btn.disabled = true;
                        try {
                            if (act === 'approve') {
                                const res = await API.adminApproveUser(uid);
                                const ms = res.mailResult && res.mailResult.status;
                                if (ms === 'sent') showToast(global.t('adminApprovedMailSent'));
                                else if (ms === 'failed') showToast(global.t('adminApprovedMailFailed'));
                                else showToast(global.t('adminApprovedMailPreview'));
                                await loadAdminData();
                            } else if (act === 'resend') {
                                const res = await API.adminResendMail(uid);
                                const ms = res.mailResult && res.mailResult.status;
                                if (ms === 'sent') showToast(global.t('adminApprovedMailSent'));
                                else if (ms === 'failed') showToast(global.t('adminApprovedMailFailed'));
                                else showToast(global.t('adminApprovedMailPreview'));
                                await loadAdminData();
                            } else if (act === 'reject') {
                                if (!confirm(global.t('adminConfirmReject'))) { btn.disabled = false; return; }
                                await API.adminRejectUser(uid);
                                showToast(global.t('adminRejectedToast'));
                                await loadAdminData();
                            } else if (act === 'delete') {
                                if (!confirm(global.t('adminConfirmDeleteUser'))) { btn.disabled = false; return; }
                                await API.adminDeleteUser(uid);
                                showToast(global.t('toastDeleted'));
                                await loadAdminData();
                            }
                        } catch (err) {
                            showToast(err.message);
                            btn.disabled = false;
                        }
                    });
                });
            });
            return;
        }

        // ---- Tab 2: Study Notes Errata ----
        if (state.adminTab === 'errata') {
            const ef = state.adminErrataFilter;
            const list = state.adminErrata.filter(item => ef === 'all' || item.status === ef);
            const cntOpen = state.adminErrata.filter(e => e.status === 'open').length;
            const cntRes = state.adminErrata.filter(e => e.status === 'resolved').length;

            body.innerHTML = `
                <div class="admin-filter-row">
                    <div class="filter-pills" id="admin-errata-filters">
                        <button type="button" class="pill-btn ${ef === 'open' ? 'active' : ''}" data-ef="open">${esc(global.t('adminFilterOpen'))} (${cntOpen})</button>
                        <button type="button" class="pill-btn ${ef === 'resolved' ? 'active' : ''}" data-ef="resolved">${esc(global.t('adminFilterResolved'))} (${cntRes})</button>
                        <button type="button" class="pill-btn ${ef === 'all' ? 'active' : ''}" data-ef="all">${esc(global.t('adminFilterAll'))} (${state.adminErrata.length})</button>
                    </div>
                </div>
                <div class="admin-list">
                    ${!list.length ? `<div class="draft-frame empty-sketch"><p>${esc(global.t('adminNoErrata'))}</p></div>` : list.map(item => `
                        <article class="sketch-card admin-card" data-eid="${esc(item.id)}" data-note-id="${esc(item.noteId)}">
                            <div class="admin-card-head">
                                <div>
                                    <div class="admin-card-title">${esc(item.noteTitle)}</div>
                                    <div class="mono" style="font-size:0.78rem;color:var(--ink-muted);margin-top:0.2rem;">
                                        ${esc(item.reporterName)} · ${esc(formatDateTime(item.createdAt))}${item.locationHint ? ' · ' + esc(item.locationHint) : ''}
                                    </div>
                                </div>
                                <span class="status-pill ${esc(item.status)}">${esc(item.status === 'open' ? global.t('adminStatusOpen') : global.t('adminStatusResolved'))}</span>
                            </div>
                            <div class="admin-errata-body">${esc(item.content)}</div>
                            <div class="admin-card-actions">
                                ${state.notes.some(n => n.id === item.noteId) ? `
                                    <button type="button" class="btn-sketch subtle sm" data-eact="open-note">${esc(global.t('adminJumpNote'))}</button>
                                ` : ''}
                                <button type="button" class="btn-sketch ${item.status === 'open' ? 'primary' : 'subtle'} sm" data-eact="toggle">
                                    ${esc(item.status === 'open' ? global.t('adminMarkResolved') : global.t('adminReopenErrata'))}
                                </button>
                                <button type="button" class="btn-sketch subtle danger sm" data-eact="delete">${esc(global.t('deleteBtn'))}</button>
                            </div>
                        </article>
                    `).join('')}
                </div>
            `;

            body.querySelectorAll('#admin-errata-filters button').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.adminErrataFilter = btn.dataset.ef;
                    renderAdminConsole();
                });
            });

            body.querySelectorAll('.admin-card[data-eid]').forEach(card => {
                const eid = card.dataset.eid;
                const noteId = card.dataset.noteId;
                const item = state.adminErrata.find(x => x.id === eid);
                card.querySelectorAll('[data-eact]').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const act = btn.dataset.eact;
                        if (act === 'open-note') {
                            openNoteById(noteId);
                            return;
                        }
                        try {
                            if (act === 'toggle') {
                                const next = item.status === 'open' ? 'resolved' : 'open';
                                await API.adminSetErrataStatus(eid, next);
                                showToast(global.t('toastSaved'));
                                await loadAdminData();
                            } else if (act === 'delete') {
                                await API.adminDeleteErrata(eid);
                                showToast(global.t('toastDeleted'));
                                await loadAdminData();
                            }
                        } catch (err) {
                            showToast(err.message);
                        }
                    });
                });
            });
            return;
        }

        // ---- Tab 3: Gmail Mail Logs ----
        if (state.adminTab === 'mail') {
            const bannerClass = state.adminMailConfigured ? 'admin-banner ready' : 'admin-banner';
            const bannerText = state.adminMailConfigured ? global.t('adminMailBannerReady') : global.t('adminMailBannerPreview');

            body.innerHTML = `
                <div class="${bannerClass}">${SK.ICONS.mail}<div>${esc(bannerText)}</div></div>
                <div class="admin-list">
                    ${!state.adminMailLogs.length ? `<div class="draft-frame empty-sketch"><p>${esc(global.t('adminNoMailLogs'))}</p></div>` : state.adminMailLogs.map(log => `
                        <article class="sketch-card admin-card">
                            <div class="admin-card-head">
                                <div>
                                    <div class="admin-card-title">${esc(log.subject)}</div>
                                    <div class="mono" style="font-size:0.78rem;color:var(--ink-muted);margin-top:0.2rem;">
                                        To: ${esc(log.toEmail)} · ${esc(formatDateTime(log.createdAt))}
                                    </div>
                                </div>
                                ${mailBadgeHtml(log.status)}
                            </div>
                            ${log.detail ? `<div style="font-size:0.84rem;color:var(--ink-secondary);">${esc(log.detail)}</div>` : ''}
                            <pre class="mail-log-preview">${esc(log.bodyText)}</pre>
                        </article>
                    `).join('')}
                </div>
            `;
            return;
        }

        // ---- Tab 4: Security (Change Admin Password) ----
        if (state.adminTab === 'security') {
            body.innerHTML = `
                <div class="draft-frame admin-security-card">
                    <h3 style="font-family:var(--font-serif);font-size:1.22rem;margin-bottom:0.35rem;">${esc(global.t('adminPwdTitle'))}</h3>
                    <p style="font-size:0.88rem;color:var(--ink-secondary);margin-bottom:1.1rem;">${esc(global.t('adminPwdDesc'))}</p>
                    <form id="admin-pwd-form" class="form-grid">
                        <div>
                            <label class="label-sketch" for="admin-pwd-cur">${esc(global.t('adminPwdCurrent'))}</label>
                            <input type="password" class="input-sketch" id="admin-pwd-cur" autocomplete="current-password" required>
                        </div>
                        <div>
                            <label class="label-sketch" for="admin-pwd-new">${esc(global.t('adminPwdNew'))}</label>
                            <input type="password" class="input-sketch" id="admin-pwd-new" autocomplete="new-password" minlength="8" required>
                        </div>
                        <div>
                            <label class="label-sketch" for="admin-pwd-confirm">${esc(global.t('adminPwdConfirm'))}</label>
                            <input type="password" class="input-sketch" id="admin-pwd-confirm" autocomplete="new-password" minlength="8" required>
                        </div>
                        <div style="display:flex;justify-content:flex-end;margin-top:0.3rem;">
                            <button type="submit" class="btn-sketch primary">${esc(global.t('adminPwdSaveBtn'))}</button>
                        </div>
                    </form>
                </div>
            `;

            document.getElementById('admin-pwd-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const currentPassword = document.getElementById('admin-pwd-cur').value;
                const newPassword = document.getElementById('admin-pwd-new').value;
                const confirmPassword = document.getElementById('admin-pwd-confirm').value;
                if (newPassword !== confirmPassword) {
                    showToast(global.t('authPasswordMismatch'));
                    return;
                }
                try {
                    await API.adminChangePassword({ currentPassword, newPassword });
                    e.target.reset();
                    showToast(global.t('adminPwdUpdatedToast'));
                } catch (err) {
                    showToast(err.message);
                }
            });
        }
    }

    // ======================================================================
    // Admin Backup & Restore
    // ======================================================================
    async function exportBackupFile() {
        if (!isAdmin()) return;
        try {
            const data = await API.adminExportBackup();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `mingboat-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast(global.t('toastExported'));
        } catch (err) {
            showToast(err.message);
        }
    }

    async function handleImportBackupFile(file) {
        if (!isAdmin() || !file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            await API.adminRestoreBackup(parsed);
            await reloadData();
            closeModal('backup-modal');
            showToast(global.t('toastImported'));
        } catch (_) {
            showToast(global.t('toastInvalidFile'));
        }
    }

    async function resetDemoData() {
        if (!isAdmin()) return;
        if (!confirm(global.t('confirmResetDemo'))) return;
        try {
            await API.adminResetDemo();
            await reloadData();
            closeModal('backup-modal');
            showToast(global.t('toastSaved'));
        } catch (err) {
            showToast(err.message);
        }
    }

    // ======================================================================
    // Initialization & Event Wiring
    // ======================================================================
    async function reloadData() {
        const data = await API.bootstrap();
        state.user = data.user || null;
        state.adminSummary = data.adminSummary || null;
        state.profile = data.profile;
        state.notes = data.notes || [];
        state.thoughts = data.thoughts || [];
        state.life = data.life || [];
        state.comments = data.comments || [];
        updateRoleVisibility();
        renderAll();
    }

    function renderAll() {
        renderProfile();
        renderNotes();
        renderThoughts();
        renderLife();
    }

    // ======================================================================
    // Lively Micro-Interactions (Tilt, Parallax, Pencil Click Sparks)
    // ======================================================================
    function attachTiltEffects(container) {
        if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        container.querySelectorAll('.interactive-tilt').forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const dx = (e.clientX - rect.left) / rect.width - 0.5;
                const dy = (e.clientY - rect.top) / rect.height - 0.5;
                card.style.transform = `perspective(900px) rotateX(${(-dy * 3.6).toFixed(2)}deg) rotateY(${(dx * 3.6).toFixed(2)}deg) translate(-1px, -2px)`;
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
            });
        });
    }

    function setupHeroParallax() {
        const hero = document.getElementById('profile-hero');
        if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        hero.addEventListener('mousemove', (e) => {
            const rect = hero.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            hero.querySelectorAll('.parallax-layer').forEach(layer => {
                const depth = Number(layer.getAttribute('data-depth') || 8);
                layer.style.transform = `translate(${(nx * depth).toFixed(1)}px, ${(ny * depth).toFixed(1)}px)`;
            });
        });
        hero.addEventListener('mouseleave', () => {
            hero.querySelectorAll('.parallax-layer').forEach(layer => {
                layer.style.transform = '';
            });
        });
    }

    function spawnPencilSpark(x, y) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const spark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        spark.setAttribute('viewBox', '0 0 32 32');
        spark.setAttribute('class', 'click-spark');
        spark.style.left = x + 'px';
        spark.style.top = y + 'px';
        spark.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <path d="M16 3v5M16 24v5M3 16h5M24 16h5"/>
            <path d="M6.8 6.8l3.5 3.5M21.7 21.7l3.5 3.5M25.2 6.8l-3.5 3.5M10.3 21.7l-3.5 3.5" stroke="var(--accent-2)"/>
        </g>`;
        document.body.appendChild(spark);
        setTimeout(() => spark.remove(), 400);
    }

    function injectStaticSvgs() {
        document.getElementById('brand-icon').innerHTML = SK.ICONS.skiffBrand;
        document.getElementById('footer-skiff-icon').innerHTML = SK.ICONS.skiffBrand;
        document.getElementById('auth-gate-skiff').innerHTML = SK.ICONS.skiffBrand;
        document.getElementById('palette-btn-icon').innerHTML = SK.ICONS.palette;
        document.getElementById('backup-btn').innerHTML = SK.ICONS.archive;
        document.getElementById('logout-btn').innerHTML = SK.ICONS.logout;
        document.getElementById('nav-mobile-toggle').innerHTML = SK.ICONS.menu;
        document.getElementById('reader-sidebar-toggle').innerHTML = SK.ICONS.sidebar;
        document.getElementById('reader-prev-icon').innerHTML = SK.ICONS.chevronLeft;
        document.getElementById('reader-next-icon').innerHTML = SK.ICONS.chevronRight;
        document.getElementById('pdf-prev-icon').innerHTML = SK.ICONS.chevronLeft;
        document.getElementById('pdf-next-icon').innerHTML = SK.ICONS.chevronRight;
        document.getElementById('pdf-zoom-out').innerHTML = SK.ICONS.zoomOut;
        document.getElementById('pdf-zoom-in').innerHTML = SK.ICONS.zoomIn;

        document.querySelectorAll('.nav-link').forEach(btn => {
            btn.insertAdjacentHTML('beforeend', SK.ICONS.navUnderline);
        });

        document.getElementById('vignette-profile').innerHTML = SK.ILLUSTRATIONS.vignetteProfile;
        document.getElementById('vignette-notes').innerHTML = SK.ILLUSTRATIONS.vignetteNotes;
        document.getElementById('vignette-thoughts').innerHTML = SK.ILLUSTRATIONS.vignetteThoughts;
        document.getElementById('vignette-life').innerHTML = SK.ILLUSTRATIONS.vignetteLife;
        document.getElementById('vignette-admin').innerHTML = SK.ILLUSTRATIONS.vignetteAdmin;

        document.querySelectorAll('.js-pencil-rule').forEach(el => {
            el.innerHTML = SK.ICONS.pencilRule;
        });

        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.innerHTML = SK.ICONS.close;
        });
        document.querySelectorAll('.js-icon-search').forEach(el => { el.innerHTML = SK.ICONS.search; });
        document.querySelectorAll('.js-icon-edit').forEach(el => { el.innerHTML = SK.ICONS.edit; });
        document.querySelectorAll('.js-icon-plus').forEach(el => { el.innerHTML = SK.ICONS.plus; });
        document.querySelectorAll('.js-icon-upload').forEach(el => { el.innerHTML = SK.ICONS.upload; });
        document.querySelectorAll('.js-icon-download').forEach(el => { el.innerHTML = SK.ICONS.download; });
        document.querySelectorAll('.js-icon-image').forEach(el => { el.innerHTML = SK.ICONS.image; });
        document.querySelectorAll('.js-icon-close').forEach(el => { el.innerHTML = SK.ICONS.close; });
        document.querySelectorAll('.js-icon-external').forEach(el => { el.innerHTML = SK.ICONS.external; });
        document.querySelectorAll('.js-icon-user').forEach(el => { el.innerHTML = SK.ICONS.user; });
        document.querySelectorAll('.js-icon-lock').forEach(el => { el.innerHTML = SK.ICONS.lock; });
        document.querySelectorAll('.js-icon-errata').forEach(el => { el.innerHTML = SK.ICONS.errata; });
        document.querySelectorAll('.js-icon-check').forEach(el => { el.innerHTML = SK.ICONS.check; });
        document.querySelectorAll('.js-icon-refresh').forEach(el => { el.innerHTML = SK.ICONS.refresh; });
    }

    function wireEvents() {
        // Navigation & Header Controls
        document.getElementById('brand-btn').addEventListener('click', () => navigateTo('profile'));
        document.querySelectorAll('.nav-link[data-page]').forEach(btn => {
            btn.addEventListener('click', () => navigateTo(btn.dataset.page));
        });
        document.getElementById('nav-mobile-toggle').addEventListener('click', () => {
            document.getElementById('nav-menu').classList.toggle('open');
        });
        document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
        document.getElementById('lang-toggle').addEventListener('click', () => {
            applyLanguage(global.getLang() === 'zh' ? 'en' : 'zh');
        });
        document.getElementById('backup-btn').addEventListener('click', () => {
            if (isAdmin()) openModal('backup-modal');
        });

        // Auth Pill & Entry Gate Modal
        document.getElementById('auth-status-btn').addEventListener('click', () => {
            if (isAdmin()) {
                navigateTo('admin');
            } else if (!isLoggedIn()) {
                openAuthModal('login');
            }
        });
        document.getElementById('logout-btn').addEventListener('click', handleLogout);

        document.querySelectorAll('#auth-tabs .auth-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                setAuthTab(btn.dataset.authTab);
                setAuthAlert('');
            });
        });
        document.getElementById('login-form').addEventListener('submit', handleLoginSubmit);
        document.getElementById('register-form').addEventListener('submit', handleRegisterSubmit);
        document.getElementById('enter-guest-btn').addEventListener('click', () => {
            sessionStorage.setItem('mb_guest_entered', '1');
            closeModal('auth-modal');
        });
        document.getElementById('login-switch-guest-btn').addEventListener('click', () => {
            sessionStorage.setItem('mb_guest_entered', '1');
            closeModal('auth-modal');
        });

        // Palette Studio Popover
        const palBtn = document.getElementById('palette-btn');
        const palPop = document.getElementById('palette-popover');
        palBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            palPop.classList.toggle('open');
        });
        palPop.addEventListener('click', (e) => e.stopPropagation());
        document.getElementById('mode-btn-light').addEventListener('click', () => {
            applyThemeAndPalette('light', getSavedPalette('light'));
        });
        document.getElementById('mode-btn-dark').addEventListener('click', () => {
            applyThemeAndPalette('dark', getSavedPalette('dark'));
        });
        document.addEventListener('click', () => palPop.classList.remove('open'));

        // Pencil click sparks on buttons/pills
        document.addEventListener('click', (e) => {
            const trg = e.target.closest('.btn-sketch, .pill-btn, .nav-link, .stat-stamp');
            if (trg && e.clientX && e.clientY) {
                spawnPencilSpark(e.clientX, e.clientY);
            }
        });

        setupHeroParallax();

        // Hash changes
        global.addEventListener('hashchange', () => {
            const h = global.location.hash.replace('#', '');
            if (h) navigateTo(h, false);
        });

        // Profile & Experience
        document.getElementById('edit-profile-btn').addEventListener('click', openProfileModal);
        document.getElementById('add-exp-btn').addEventListener('click', () => openExpModal(null));
        document.getElementById('profile-form').addEventListener('submit', saveProfileForm);
        document.getElementById('exp-form').addEventListener('submit', saveExpForm);
        document.getElementById('add-social-row-btn').addEventListener('click', () => appendSocialEditorRow());
        document.getElementById('prof-avatar-choose').addEventListener('click', () => document.getElementById('prof-avatar-file').click());
        document.getElementById('prof-avatar-reset').addEventListener('click', () => {
            state._draftAvatar = '';
            updateAvatarPreview();
        });
        document.getElementById('prof-avatar-file').addEventListener('change', async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            state._draftAvatar = await resizeImageToDataUrl(f, 480, 0.85);
            updateAvatarPreview();
        });

        // Notes & Errata
        document.querySelectorAll('#notes-fmt-toggle button').forEach(btn => {
            btn.addEventListener('click', () => {
                state.notesFilter.format = btn.dataset.fmt;
                renderNotes();
            });
        });
        document.getElementById('notes-search').addEventListener('input', (e) => {
            state.notesFilter.query = e.target.value;
            renderNotes();
        });
        document.getElementById('open-upload-note-btn').addEventListener('click', () => openNoteModal({ mode: 'upload' }));
        document.getElementById('open-write-md-btn').addEventListener('click', () => openNoteModal({ mode: 'write' }));
        document.getElementById('note-cat-select').addEventListener('change', toggleCustomCatInput);
        document.getElementById('note-form').addEventListener('submit', saveNoteForm);
        document.getElementById('errata-form').addEventListener('submit', submitErrataForm);

        const noteDz = document.getElementById('note-dropzone');
        const noteFi = document.getElementById('note-file-input');
        noteDz.addEventListener('click', () => noteFi.click());
        noteDz.addEventListener('dragover', (e) => { e.preventDefault(); noteDz.classList.add('dragover'); });
        noteDz.addEventListener('dragleave', () => noteDz.classList.remove('dragover'));
        noteDz.addEventListener('drop', (e) => {
            e.preventDefault();
            noteDz.classList.remove('dragover');
            if (e.dataTransfer.files[0]) handleSelectedNoteFile(e.dataTransfer.files[0]);
        });
        noteFi.addEventListener('change', () => {
            if (noteFi.files[0]) handleSelectedNoteFile(noteFi.files[0]);
        });

        // Unified Reader & PDF.js Canvas Toolbar
        document.getElementById('reader-close-btn').addEventListener('click', closeReaders);
        document.getElementById('reader-sidebar-toggle').addEventListener('click', () => {
            setReaderSidebarOpen(!state.readerSidebarOpen);
        });
        document.getElementById('reader-sidebar-backdrop').addEventListener('click', () => {
            setReaderSidebarOpen(false);
        });
        document.getElementById('reader-sidebar-search').addEventListener('input', (e) => {
            state.readerFilter.query = e.target.value;
            renderReaderSidebar();
        });
        document.getElementById('reader-prev-btn').addEventListener('click', () => stepReaderNote(-1));
        document.getElementById('reader-next-btn').addEventListener('click', () => stepReaderNote(1));
        document.getElementById('reader-edit-btn').addEventListener('click', () => {
            const n = state.activeReaderNote;
            closeReaders();
            if (n && isAdmin()) openNoteModal({ editId: n.id });
        });
        document.getElementById('reader-download-btn').addEventListener('click', () => {
            if (state.activeReaderNote) downloadNoteById(state.activeReaderNote.id);
        });
        document.getElementById('reader-login-download-btn').addEventListener('click', () => {
            openAuthModal('login', global.t('authLoginToDownloadTip'));
        });
        document.getElementById('reader-newtab-btn').addEventListener('click', () => {
            if (isLoggedIn() && state.activeReaderNote && state.activeReaderNote.type === 'pdf') {
                window.open(API.getNotePdfViewUrl(state.activeReaderNote.id), '_blank', 'noopener');
            }
        });
        document.getElementById('reader-errata-btn').addEventListener('click', () => {
            const noteId = state.activeReaderNote ? state.activeReaderNote.id : null;
            closeReaders();
            navigateTo('notes');
            renderErrataFormOptions(noteId);
            setTimeout(() => {
                const sec = document.getElementById('notes-errata-section');
                if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'center' });
                const ta = document.getElementById('errata-content-input');
                if (ta) ta.focus();
            }, 120);
        });

        // PDF Canvas Controls & Guest Right-Click Protection
        document.getElementById('pdf-prev-btn').addEventListener('click', () => scrollToPdfPage(state.pdfCurrentPage - 1));
        document.getElementById('pdf-next-btn').addEventListener('click', () => scrollToPdfPage(state.pdfCurrentPage + 1));
        document.getElementById('pdf-zoom-out').addEventListener('click', () => {
            state.pdfZoom = Math.max(0.6, Number((state.pdfZoom - 0.2).toFixed(2)));
            renderPdfPages();
        });
        document.getElementById('pdf-zoom-in').addEventListener('click', () => {
            state.pdfZoom = Math.min(2.4, Number((state.pdfZoom + 0.2).toFixed(2)));
            renderPdfPages();
        });
        document.getElementById('pdf-canvas-scroll').addEventListener('contextmenu', (e) => {
            if (!isLoggedIn()) e.preventDefault();
        });

        // Thoughts
        document.getElementById('composer-trigger').addEventListener('click', () => expandComposer(null));
        document.getElementById('thought-cancel-btn').addEventListener('click', collapseComposer);
        document.getElementById('thought-form').addEventListener('submit', publishThought);
        document.getElementById('thoughts-search').addEventListener('input', (e) => {
            state.thoughtsFilter.query = e.target.value;
            renderThoughts();
        });
        document.getElementById('thought-add-img-btn').addEventListener('click', () => document.getElementById('thought-img-input').click());
        document.getElementById('thought-img-input').addEventListener('change', async (e) => {
            const files = Array.from(e.target.files || []).slice(0, 3 - state.composerImages.length);
            for (const f of files) {
                const url = await resizeImageToDataUrl(f, 1280, 0.82);
                state.composerImages.push(url);
            }
            e.target.value = '';
            renderComposerThumbs();
        });

        // Life
        document.getElementById('add-life-btn').addEventListener('click', () => openLifeModal(null));
        document.getElementById('life-form').addEventListener('submit', saveLifeForm);
        const lifeDz = document.getElementById('life-dropzone');
        const lifeFi = document.getElementById('life-file-input');
        lifeDz.addEventListener('click', () => lifeFi.click());
        lifeDz.addEventListener('dragover', (e) => { e.preventDefault(); lifeDz.classList.add('dragover'); });
        lifeDz.addEventListener('dragleave', () => lifeDz.classList.remove('dragover'));
        lifeDz.addEventListener('drop', async (e) => {
            e.preventDefault();
            lifeDz.classList.remove('dragover');
            if (e.dataTransfer.files[0]) {
                state.pendingLifePhoto = await resizeImageToDataUrl(e.dataTransfer.files[0], 1400, 0.84);
                updateLifePhotoPreview();
            }
        });
        lifeFi.addEventListener('change', async () => {
            if (lifeFi.files[0]) {
                state.pendingLifePhoto = await resizeImageToDataUrl(lifeFi.files[0], 1400, 0.84);
                updateLifePhotoPreview();
            }
        });
        document.getElementById('life-clear-photo-btn').addEventListener('click', () => {
            state.pendingLifePhoto = '';
            updateLifePhotoPreview();
        });

        // Admin Tabs & Refresh
        document.querySelectorAll('#admin-tab-pills button[data-admin-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.adminTab = btn.dataset.adminTab;
                renderAdminConsole();
            });
        });
        document.getElementById('admin-refresh-btn').addEventListener('click', loadAdminData);

        // Backup
        document.getElementById('export-backup-btn').addEventListener('click', exportBackupFile);
        document.getElementById('import-backup-btn').addEventListener('click', () => document.getElementById('import-backup-file').click());
        document.getElementById('import-backup-file').addEventListener('change', (e) => {
            handleImportBackupFile(e.target.files[0]);
            e.target.value = '';
        });
        document.getElementById('reset-demo-btn').addEventListener('click', resetDemoData);

        // Close modals on backdrop or close button or Escape
        document.querySelectorAll('.modal-backdrop').forEach(bd => {
            bd.addEventListener('click', (e) => {
                if (e.target === bd) closeModal(bd.id);
            });
        });
        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                palPop.classList.remove('open');
                closeReaders();
                document.querySelectorAll('.modal-backdrop.active').forEach(m => closeModal(m.id));
            }
        });
    }

    async function bootstrap() {
        const savedTheme = localStorage.getItem('mb_theme') || 'light';
        applyThemeAndPalette(savedTheme, getSavedPalette(savedTheme));
        injectStaticSvgs();
        wireEvents();

        try {
            await reloadData();
        } catch (err) {
            console.error('Bootstrap API error:', err);
            // Graceful fallback to read-only local defaults if backend is unreachable
            state.profile = JSON.parse(JSON.stringify(global.MB_DEFAULTS.profile));
            state.notes = JSON.parse(JSON.stringify(global.MB_DEFAULTS.notes));
            state.thoughts = JSON.parse(JSON.stringify(global.MB_DEFAULTS.thoughts));
            state.life = JSON.parse(JSON.stringify(global.MB_DEFAULTS.life));
            state.comments = [];
            renderAll();
            showToast('Backend offline — displaying local preview');
        }

        applyLanguage(localStorage.getItem('mb_lang') || 'zh');

        const initialHash = global.location.hash.replace('#', '');
        navigateTo(initialHash || 'profile', false);

        // Prompt unauthenticated first-time visitors to choose Login / Register / Guest
        if (!isLoggedIn() && sessionStorage.getItem('mb_guest_entered') !== '1') {
            openAuthModal('login');
        }
    }

    global.MBApp = {
        navigateTo,
        openExpModal,
        deleteExperience,
        openNoteById,
        openAuthModal
    };

    document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
