/* ==========================================================================
   MingBoat — Main Application Controller
   ========================================================================== */

(function (global) {
    'use strict';

    const DB = global.MB_DB;
    const MD = global.MB_Markdown;
    const SK = global.MB_SKETCHES;
    const esc = MD.escapeHtml;

    const state = {
        page: 'profile',
        profile: null,
        notes: [],
        thoughts: [],
        life: [],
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
        activePdfBlobUrl: null,
        activeReaderNote: null,
        readerFilter: { category: 'all', query: '' },
        readerSidebarOpen: window.innerWidth > 860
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
    // Utilities
    // ======================================================================
    function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => el.classList.remove('show'), 2200);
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

        renderPalettePopover();
        renderAll();
        if (document.getElementById('note-reader').classList.contains('active')) {
            renderReaderSidebar();
        }
    }

    // ======================================================================
    // Routing
    // ======================================================================
    function navigateTo(page, updateHash = true) {
        const valid = ['profile', 'notes', 'thoughts', 'life'];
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
        el.classList.remove('active');
        if (!document.querySelector('.modal-backdrop.active, .reader-overlay.active')) {
            document.body.style.overflow = '';
        }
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
                            <div class="timeline-actions">
                                <button class="btn-icon" onclick="MBApp.openExpModal('${esc(exp.id)}')" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                                <button class="btn-icon" onclick="MBApp.deleteExperience('${esc(exp.id)}')" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                            </div>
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

        await DB.saveProfile(p);
        state.profile = p;
        closeModal('profile-modal');
        renderProfile();
        showToast(global.t('toastSaved'));
    }

    function openExpModal(expId = null) {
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

        await DB.saveProfile(p);
        state.profile = p;
        closeModal('exp-modal');
        renderProfile();
        showToast(global.t('toastSaved'));
    }

    async function deleteExperience(expId) {
        if (!confirm(global.t('confirmDeleteExp'))) return;
        const p = JSON.parse(JSON.stringify(state.profile));
        p.experiences = (p.experiences || []).filter(x => x.id !== expId);
        await DB.saveProfile(p);
        state.profile = p;
        renderProfile();
        showToast(global.t('toastDeleted'));
    }

    // ======================================================================
    // Section 2: Study Notes (MD & PDF)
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
            return;
        }

        grid.innerHTML = filtered.map((n, idx) => {
            const fmtClass = n.type === 'pdf' ? 'pdf' : 'md';
            const tagsHtml = (n.tags || []).slice(0, 3).map(tg => `<span>#${esc(tg)}</span>`).join('');
            const formulaHtml = n.formula ? `<div class="note-formula-box">$$${MD.escapeHtml(n.formula)}$$</div>` : '';
            const sizeMeta = n.type === 'pdf' ? formatSize(n.size) : (n.fileName || '');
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
                            <button type="button" class="btn-icon" data-action="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                            <button type="button" class="btn-icon" data-action="download" title="${esc(global.t('downloadBtn'))}">${SK.ICONS.download}</button>
                            <button type="button" class="btn-icon" data-action="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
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
                else if (action === 'delete') deleteNoteById(id);
            });
        });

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
        const existing = state.editingNoteId ? state.notes.find(n => n.id === state.editingNoteId) : null;
        let cat = document.getElementById('note-cat-select').value;
        if (cat === '__custom__') {
            cat = document.getElementById('note-custom-cat-input').value.trim() || 'other';
        }

        const titleInput = document.getElementById('note-title-input').value.trim();
        const summary = document.getElementById('note-summary-input').value.trim();
        const formula = document.getElementById('note-formula-input').value.trim().replace(/^\$\$|\$\$$/g, '');
        const tags = document.getElementById('note-tags-input').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        const mdContent = document.getElementById('note-md-textarea').value;

        let record;
        if (existing) {
            record = Object.assign({}, existing, {
                title: titleInput || existing.title,
                category: cat,
                summary,
                formula,
                tags
            });
            if (existing.type === 'md') {
                record.content = mdContent;
                record.size = new Blob([mdContent]).size;
            } else if (state.pendingNoteFile && state.pendingNoteFile.type === 'pdf') {
                const buf = await state.pendingNoteFile.file.arrayBuffer();
                record.fileName = state.pendingNoteFile.file.name;
                record.size = state.pendingNoteFile.file.size;
                record.pdfData = buf;
            }
        } else if (state.pendingNoteFile && state.pendingNoteFile.type === 'pdf') {
            const f = state.pendingNoteFile.file;
            const buf = await f.arrayBuffer();
            record = {
                id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                type: 'pdf',
                category: cat,
                title: titleInput || f.name.replace(/\.pdf$/i, ''),
                summary,
                formula,
                tags: tags.length ? tags : ['PDF'],
                date: new Date().toISOString().slice(0, 10),
                fileName: f.name,
                size: f.size,
                pdfData: buf
            };
        } else {
            if (!titleInput && !mdContent.trim()) {
                return showToast(global.t('toastNeedTitleOrBody'));
            }
            const fileSlug = (titleInput || 'note').replace(/[^\w\u4e00-\u9fa5-]+/g, '-').toLowerCase() + '.md';
            record = {
                id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                type: 'md',
                category: cat,
                title: titleInput || 'Untitled Note',
                summary,
                formula,
                tags,
                date: new Date().toISOString().slice(0, 10),
                fileName: (state.pendingNoteFile && state.pendingNoteFile.file.name) || fileSlug,
                size: new Blob([mdContent]).size,
                content: mdContent
            };
        }

        await DB.saveNote(record);
        const idx = state.notes.findIndex(n => n.id === record.id);
        if (idx >= 0) state.notes[idx] = record;
        else state.notes.unshift(record);

        closeModal('note-modal');
        renderNotes();
        renderProfile();
        showToast(global.t('toastSaved'));
    }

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

    async function openNoteById(id) {
        const note = await DB.getNote(id);
        if (!note) return;
        state.activeReaderNote = note;

        const overlay = document.getElementById('note-reader');
        const fmtBadge = document.getElementById('reader-fmt-badge');
        const catBadge = document.getElementById('reader-cat-badge');
        const titleEl = document.getElementById('reader-title');
        const metaEl = document.getElementById('reader-meta');
        const newTabBtn = document.getElementById('reader-newtab-btn');
        const mdPane = document.getElementById('md-reader-pane');
        const pdfPane = document.getElementById('pdf-reader-pane');

        fmtBadge.textContent = note.type.toUpperCase();
        fmtBadge.className = 'badge-format ' + (note.type === 'pdf' ? 'pdf' : 'md');
        catBadge.textContent = categoryLabel(note.category);
        catBadge.setAttribute('data-cat', note.category);
        titleEl.textContent = note.title;
        metaEl.textContent = note.type === 'pdf' ? formatSize(note.size) : (note.date || '');

        if (note.type === 'pdf') {
            if (state.activePdfBlobUrl) URL.revokeObjectURL(state.activePdfBlobUrl);
            const blob = new Blob([note.pdfData], { type: 'application/pdf' });
            state.activePdfBlobUrl = URL.createObjectURL(blob);
            document.getElementById('pdf-viewer-frame').src = state.activePdfBlobUrl;
            mdPane.classList.remove('active');
            pdfPane.classList.add('active');
            newTabBtn.style.display = 'inline-flex';
        } else {
            if (state.activePdfBlobUrl) {
                URL.revokeObjectURL(state.activePdfBlobUrl);
                state.activePdfBlobUrl = null;
            }
            document.getElementById('pdf-viewer-frame').src = '';
            pdfPane.classList.remove('active');
            mdPane.classList.add('active');
            newTabBtn.style.display = 'none';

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
        document.getElementById('pdf-viewer-frame').src = '';
        if (state.activePdfBlobUrl) {
            URL.revokeObjectURL(state.activePdfBlobUrl);
            state.activePdfBlobUrl = null;
        }
        if (!document.querySelector('.modal-backdrop.active')) {
            document.body.style.overflow = '';
        }
    }

    async function downloadNoteById(id) {
        const note = await DB.getNote(id);
        if (!note) return;
        const blob = note.type === 'pdf'
            ? new Blob([note.pdfData], { type: 'application/pdf' })
            : new Blob([note.content || ''], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = note.fileName || (note.title + (note.type === 'pdf' ? '.pdf' : '.md'));
        a.click();
        URL.revokeObjectURL(url);
    }

    async function deleteNoteById(id) {
        if (!confirm(global.t('confirmDeleteNote'))) return;
        await DB.deleteNote(id);
        state.notes = state.notes.filter(n => n.id !== id);
        renderNotes();
        renderProfile();
        showToast(global.t('toastDeleted'));
    }

    // ======================================================================
    // Section 3: Thoughts (随想记录)
    // ======================================================================
    function renderMoodPicker() {
        const moods = global.t('moods');
        const wrap = document.getElementById('composer-moods');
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
        const title = document.getElementById('thought-title-input').value.trim();
        const content = document.getElementById('thought-body-input').value.trim();
        if (!content && !title) return showToast(global.t('toastNeedTitleOrBody'));

        const tags = document.getElementById('thought-tags-input').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        const pinned = document.getElementById('thought-pin-input').checked;

        let post;
        if (state.editingThoughtId) {
            const existing = state.thoughts.find(x => x.id === state.editingThoughtId);
            post = Object.assign({}, existing, {
                title,
                content,
                mood: state.composerMood,
                tags,
                pinned,
                images: state.composerImages.slice()
            });
        } else {
            post = {
                id: 'th_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                title,
                content,
                mood: state.composerMood,
                tags,
                pinned,
                images: state.composerImages.slice(),
                createdAt: new Date().toISOString()
            };
        }

        await DB.saveThought(post);
        const idx = state.thoughts.findIndex(x => x.id === post.id);
        if (idx >= 0) state.thoughts[idx] = post;
        else state.thoughts.unshift(post);

        collapseComposer();
        renderThoughts();
        renderProfile();
        showToast(global.t('toastSaved'));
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

            return `
                <article class="sketch-card card-deal thought-post" style="--i:${idx}" data-thought-id="${esc(th.id)}">
                    <div class="thought-meta">
                        <div class="thought-meta-left">
                            <span class="mono">${esc(formatDateTime(th.createdAt))}</span>
                            <span class="thought-mood">${moodIcon}<span>${esc(moodLabel)}</span></span>
                            ${th.pinned ? `<span class="pin-stamp">${esc(global.t('pinnedLabel'))}</span>` : ''}
                        </div>
                        <div class="note-card-actions">
                            <button type="button" class="btn-icon" data-tact="pin" title="${esc(th.pinned ? global.t('unpinAction') : global.t('pinAction'))}">${SK.ICONS.pin}</button>
                            <button type="button" class="btn-icon" data-tact="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                            <button type="button" class="btn-icon" data-tact="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                        </div>
                    </div>
                    ${th.title ? `<h3 class="thought-title">${esc(th.title)}</h3>` : ''}
                    <div class="md-body">${rendered.html}</div>
                    ${imgs}
                    <div class="thought-foot">
                        <div class="thought-tags">
                            ${(th.tags || []).map(tg => `<button type="button" class="tag-link" data-jump-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        stream.querySelectorAll('.thought-post').forEach(postEl => {
            const id = postEl.dataset.thoughtId;
            const post = state.thoughts.find(x => x.id === id);
            postEl.querySelectorAll('[data-tact]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const act = btn.dataset.tact;
                    if (act === 'pin') {
                        post.pinned = !post.pinned;
                        await DB.saveThought(post);
                        renderThoughts();
                    } else if (act === 'edit') {
                        expandComposer(post);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else if (act === 'delete') {
                        if (!confirm(global.t('confirmDeleteThought'))) return;
                        await DB.deleteThought(id);
                        state.thoughts = state.thoughts.filter(x => x.id !== id);
                        renderThoughts();
                        renderProfile();
                        showToast(global.t('toastDeleted'));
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
                    openLightbox({ imageDataUrl: src, title: post.title || formatDateTime(post.createdAt), caption: '' });
                });
            });
        });

        MD.typesetMath(stream);
    }

    // ======================================================================
    // Section 4: Life Sharing (生活分享)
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

        const grid = document.getElementById('life-grid');
        const cardsHtml = items.map((item, idx) => {
            const media = item.imageDataUrl
                ? `<img src="${esc(item.imageDataUrl)}" alt="${esc(item.title)}">`
                : (SK.ILLUSTRATIONS[item.sketchKey] || SK.ILLUSTRATIONS.sketchDesk);
            const metaRight = item.location || lifeCatLabel(item.category);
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
                    <div class="polaroid-actions">
                        <button type="button" class="btn-icon" data-lact="edit" title="${esc(global.t('editBtn'))}">${SK.ICONS.edit}</button>
                        <button type="button" class="btn-icon" data-lact="delete" title="${esc(global.t('deleteBtn'))}">${SK.ICONS.trash}</button>
                    </div>
                </article>
            `;
        }).join('');

        const unwrittenCard = `
            <div class="unwritten-card" id="life-unwritten-trigger">
                ${SK.ILLUSTRATIONS.unwrittenPage}
                <h4>${esc(global.t('unwrittenTitle'))}</h4>
                <p>${esc(global.t('unwrittenDesc'))}</p>
            </div>
        `;

        grid.innerHTML = cardsHtml + unwrittenCard;

        grid.querySelectorAll('.polaroid-card').forEach(card => {
            const id = card.dataset.lifeId;
            const item = state.life.find(x => x.id === id);
            card.addEventListener('click', (e) => {
                const act = e.target.closest('[data-lact]');
                if (!act) {
                    openLightbox(item);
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

        document.getElementById('life-unwritten-trigger').addEventListener('click', () => openLifeModal(null));
    }

    function openLifeModal(id = null) {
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
        const title = document.getElementById('life-title-input').value.trim();
        const caption = document.getElementById('life-caption-input').value.trim();
        if (!title && !caption) return showToast(global.t('toastNeedTitleOrBody'));

        const item = {
            id: state.editingLifeId || ('life_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
            title: title || 'Untitled Moment',
            category: document.getElementById('life-cat-select').value,
            date: document.getElementById('life-date-input').value || new Date().toISOString().slice(0, 10),
            location: document.getElementById('life-loc-input').value.trim(),
            caption,
            imageDataUrl: state.pendingLifePhoto || '',
            sketchKey: document.getElementById('life-sketch-select').value
        };

        await DB.saveLifeItem(item);
        const idx = state.life.findIndex(x => x.id === item.id);
        if (idx >= 0) state.life[idx] = item;
        else state.life.unshift(item);

        closeModal('life-modal');
        renderLife();
        showToast(global.t('toastSaved'));
    }

    async function deleteLifeItem(id) {
        if (!confirm(global.t('confirmDeleteLife'))) return;
        await DB.deleteLifeItem(id);
        state.life = state.life.filter(x => x.id !== id);
        renderLife();
        showToast(global.t('toastDeleted'));
    }

    function openLightbox(item) {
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
        openModal('lightbox-modal');
    }

    // ======================================================================
    // Backup & Restore
    // ======================================================================
    async function exportBackupFile() {
        const json = await DB.exportBackup();
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mingboat-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(global.t('toastExported'));
    }

    async function handleImportBackupFile(file) {
        if (!file) return;
        try {
            const text = await file.text();
            await DB.importBackup(text);
            await reloadData();
            closeModal('backup-modal');
            showToast(global.t('toastImported'));
        } catch (_) {
            showToast(global.t('toastInvalidFile'));
        }
    }

    async function resetDemoData() {
        if (!confirm(global.t('confirmResetDemo'))) return;
        await DB.resetToDefaults();
        await reloadData();
        closeModal('backup-modal');
        showToast(global.t('toastSaved'));
    }

    // ======================================================================
    // Initialization & Event Wiring
    // ======================================================================
    async function reloadData() {
        state.profile = await DB.getProfile();
        state.notes = await DB.getNotes();
        state.thoughts = await DB.getThoughts();
        state.life = await DB.getLifeItems();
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
        document.getElementById('palette-btn-icon').innerHTML = SK.ICONS.palette;
        document.getElementById('backup-btn').innerHTML = SK.ICONS.archive;
        document.getElementById('nav-mobile-toggle').innerHTML = SK.ICONS.menu;
        document.getElementById('reader-sidebar-toggle').innerHTML = SK.ICONS.sidebar;
        document.getElementById('reader-prev-icon').innerHTML = SK.ICONS.chevronLeft;
        document.getElementById('reader-next-icon').innerHTML = SK.ICONS.chevronRight;

        document.querySelectorAll('.nav-link').forEach(btn => {
            btn.insertAdjacentHTML('beforeend', SK.ICONS.navUnderline);
        });

        document.getElementById('vignette-profile').innerHTML = SK.ILLUSTRATIONS.vignetteProfile;
        document.getElementById('vignette-notes').innerHTML = SK.ILLUSTRATIONS.vignetteNotes;
        document.getElementById('vignette-thoughts').innerHTML = SK.ILLUSTRATIONS.vignetteThoughts;
        document.getElementById('vignette-life').innerHTML = SK.ILLUSTRATIONS.vignetteLife;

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
        document.getElementById('backup-btn').addEventListener('click', () => openModal('backup-modal'));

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

        // Notes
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

        // Unified Reader & Sidebar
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
            if (n) openNoteModal({ editId: n.id });
        });
        document.getElementById('reader-download-btn').addEventListener('click', () => {
            if (state.activeReaderNote) downloadNoteById(state.activeReaderNote.id);
        });
        document.getElementById('reader-newtab-btn').addEventListener('click', () => {
            if (state.activePdfBlobUrl) window.open(state.activePdfBlobUrl, '_blank', 'noopener');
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
        await DB.initAndSeed();
        await reloadData();
        applyLanguage(localStorage.getItem('mb_lang') || 'zh');

        const initialHash = global.location.hash.replace('#', '');
        navigateTo(initialHash || 'profile', false);
    }

    global.MBApp = {
        navigateTo,
        openExpModal,
        deleteExperience,
        openNoteById
    };

    document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
