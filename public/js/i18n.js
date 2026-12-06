/* ==========================================================================
   MingBoat — Bilingual UI Dictionary, Hand-Drawn SVG Sketches & Defaults
   Zero emojis. Every visual mark is crisp inline SVG line art.
   ========================================================================== */

(function (global) {
    'use strict';

    const ICONS = {
        skiffBrand: `<svg viewBox="0 0 36 28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path class="pencil-sketch" d="M4 19 L11 23 L25 23 L32 18 Z"/>
            <path class="pencil-sketch" d="M17 19 L17 5 L27 15 L17 16"/>
            <path class="pencil-sketch" d="M17 7 L10 16 L17 16"/>
            <path d="M3 25.5 Q10 24 18 25.5 T33 25.5" opacity="0.55"/>
        </svg>`,

        sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>`,

        moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.5A8.5 8.5 0 0 1 10.5 3.5a8.5 8.5 0 1 0 10 10z"/></svg>`,

        archive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/></svg>`,

        menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,

        close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,

        edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,

        trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`,

        plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,

        upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>`,

        download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5"/><path d="M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>`,

        search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>`,

        external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 14L20 4"/><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6"/></svg>`,

        pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4l5 5-3.5 3.5L17 17l-4.5-4.5L7 18l-1-1 5.5-5.5L7 7l4.5.5L15 4z"/></svg>`,

        image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-6 6-2.5-2.5L3 19"/></svg>`,

        book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 7h8M8 11h6"/></svg>`,

        palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0 0 18c1.3 0 2-.8 2-1.9 0-.6-.2-1-.6-1.4-.4-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.9-1.8H17a4 4 0 0 0 4-4c0-4.2-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7.5" r="1" fill="currentColor"/><circle cx="14.5" cy="7.5" r="1" fill="currentColor"/><circle cx="17" cy="10.5" r="1" fill="currentColor"/></svg>`,

        sidebar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16"/></svg>`,

        chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>`,

        chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`,

        user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,

        shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3z"/><path d="M9 12l2 2 4-4"/></svg>`,

        logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/><path d="M14 16l4-4-4-4"/><path d="M18 12H9"/></svg>`,

        lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`,

        check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4.5 4.5L19 7.5"/></svg>`,

        mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 7l9 6 9-6"/></svg>`,

        comment: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7z"/></svg>`,

        errata: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 16H4L12 3z"/><path d="M12 10v4M12 16.8v.2"/></svg>`,

        zoomIn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/></svg>`,

        zoomOut: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M8 11h6"/></svg>`,

        refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/></svg>`,

        navUnderline: `<svg class="nav-underline" viewBox="0 0 100 10" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 6 Q 28 2, 52 5 T 98 4"/></svg>`,

        pencilRule: `<svg class="pencil-rule pencil-sketch" viewBox="0 0 800 14" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M0 7 Q 95 4, 200 7 T 400 6 T 600 8 T 800 6" opacity="0.65"/><path d="M120 9 Q 280 11, 440 8 T 700 9" stroke="var(--accent)" opacity="0.38"/></svg>`
    };

    const SOCIAL_ICONS = {
        github: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 3.8 5.4 4.1 5.4 4.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 10.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22"/></svg>`,
        email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/></svg>`,
        zhihu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h7M4 10h8M8 4v15l-3 1.5M8 13l3.5 4.5M14 5h6v13h-6zM17 18l-1.5 2.5"/></svg>`,
        bilibili: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4l3 3M17 4l-3 3"/><rect x="3" y="7" width="18" height="12" rx="3"/><path d="M8.5 11.5v2M15.5 11.5v2M10 15.5q2 1 4 0"/></svg>`,
        x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 4l16 16M20 4L4 20"/></svg>`,
        scholar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11.5V17c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5"/><path d="M22 9v6"/></svg>`,
        rss: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/><path d="M4 12a8 8 0 0 1 8 8M4 6a14 14 0 0 1 14 14"/></svg>`,
        link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/></svg>`
    };

    const MOOD_ICONS = {
        sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4.5 12H3M21 12h-1.5M6.4 6.4L5 5M19 19l-1.4-1.4M17.6 6.4L19 5M5 19l1.4-1.4"/></svg>`,
        rain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 15h11a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.7-1A3.5 3.5 0 0 0 6.5 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>`,
        moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M19 14a7 7 0 0 1-9-9 7 7 0 1 0 9 9z"/></svg>`,
        tea: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-5z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 6c0-1.5 1.5-2 1-3.5M12 6c0-1.5 1.5-2 1-3.5"/></svg>`,
        spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z"/></svg>`
    };

    const ILLUSTRATIONS = {
        profileAvatar: `<svg class="pencil-sketch hero-skiff-svg" viewBox="0 0 180 180" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <rect x="12" y="12" width="156" height="156" stroke-width="0.8" stroke-dasharray="3 4" opacity="0.4"/>
            <path d="M24 128 H156" stroke-width="0.9" opacity="0.32"/>
            <path d="M90 26 V154" stroke-width="0.8" stroke-dasharray="2 4" opacity="0.24"/>
            <g class="parallax-layer" data-depth="6">
                <circle cx="128" cy="52" r="16" fill="var(--wash-2)" stroke="none"/>
                <circle cx="128" cy="52" r="14" stroke="var(--accent-2)" stroke-width="1.3"/>
                <path d="M133 40 A11 11 0 0 0 133 64" stroke="var(--accent-2)" stroke-width="0.9" opacity="0.55"/>
            </g>
            <g class="parallax-layer" data-depth="10">
                <circle class="anim-twinkle" cx="48" cy="46" r="1.8" fill="var(--accent)" stroke="none"/>
                <circle class="anim-twinkle" style="animation-delay:0.8s" cx="66" cy="36" r="1.4" fill="var(--accent-2)" stroke="none"/>
                <circle class="anim-twinkle" style="animation-delay:1.6s" cx="56" cy="64" r="1.5" fill="var(--accent-3)" stroke="none"/>
                <path d="M48 46 L66 36 L56 64 Z" stroke="var(--accent)" stroke-width="0.75" stroke-dasharray="2 3" opacity="0.6"/>
            </g>
            <g class="parallax-layer anim-bob" data-depth="14">
                <path d="M88 122 V52 L124 110 L88 112" fill="var(--wash-1)" stroke="var(--accent)" stroke-width="1.4"/>
                <path d="M88 60 L60 112 L88 112" fill="var(--wash-2)" stroke="currentColor" stroke-width="1.2"/>
                <path d="M42 122 L58 136 L122 136 L138 118 Z" fill="var(--bg-surface)" stroke="currentColor" stroke-width="1.5"/>
            </g>
            <g class="parallax-layer" data-depth="4">
                <path d="M26 144 Q58 139 90 144 T154 144" stroke="var(--accent)" stroke-width="1.2" opacity="0.72"/>
                <path d="M44 152 Q74 149 104 152 T140 151" stroke="var(--accent-3)" stroke-width="0.95" opacity="0.52"/>
            </g>
            <text x="18" y="164" font-family="Caveat, Kalam, cursive" font-size="12" stroke="none" fill="var(--accent)" opacity="0.78">fig. 01 — adrift</text>
        </svg>`,

        vignetteProfile: `<svg class="section-vignette pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="36" cy="34" r="22" fill="var(--wash-1)" stroke="none"/>
            <path class="draw-path" d="M36 12 L16 58 M36 12 L56 58"/>
            <circle cx="36" cy="14" r="3.5" fill="var(--bg-paper)" stroke="var(--accent)"/>
            <path d="M36 6 V10" stroke="var(--accent)"/>
            <path class="draw-path" d="M22 40 Q36 46 50 40" stroke="var(--accent-2)" stroke-dasharray="2 2"/>
            <path d="M12 62 H60" stroke-width="0.9" opacity="0.45"/>
        </svg>`,

        vignetteNotes: `<svg class="section-vignette pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <rect x="12" y="18" width="22" height="38" fill="var(--wash-1)" stroke="none"/>
            <rect x="34" y="18" width="24" height="38" fill="var(--wash-2)" stroke="none"/>
            <path class="draw-path" d="M12 18 H34 V56 H12 Z"/>
            <path class="draw-path" d="M34 18 H58 V56 H34 Z"/>
            <path class="draw-path" d="M17 28 Q23 20 29 28 T34 28" stroke="var(--accent)" stroke-width="1.3"/>
            <path d="M17 40 H29 M17 46 H26" stroke-width="1" opacity="0.65"/>
            <path class="draw-path" d="M40 44 L48 26 L53 44 Z" stroke="var(--accent-2)" stroke-width="1.2"/>
            <path d="M42 50 H53" stroke-width="1" opacity="0.65"/>
        </svg>`,

        vignetteThoughts: `<svg class="section-vignette pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 32 H46 V46 A12 12 0 0 1 34 58 H30 A12 12 0 0 1 18 46 Z" fill="var(--wash-2)" stroke="currentColor"/>
            <path d="M46 35 H52 A4 4 0 0 1 52 45 H46"/>
            <path d="M14 59 H52" stroke-width="1.1"/>
            <path class="anim-steam" d="M27 25 C25 20 30 17 28 11" stroke="var(--accent)" stroke-width="1.2"/>
            <path class="anim-steam" style="animation-delay:0.9s" d="M36 25 C34 19 39 16 37 10" stroke="var(--accent-2)" stroke-width="1.2"/>
        </svg>`,

        vignetteLife: `<svg class="section-vignette pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <rect x="12" y="24" width="44" height="30" rx="2" fill="var(--wash-1)"/>
            <path d="M22 24 L26 18 H40 L44 24"/>
            <circle cx="34" cy="39" r="9" fill="var(--bg-paper)" stroke="var(--accent)"/>
            <circle cx="34" cy="39" r="4.5" stroke="var(--accent-2)" stroke-width="1"/>
            <circle cx="49" cy="30" r="1.6" fill="var(--accent)" stroke="none"/>
            <g class="anim-sway">
                <path d="M56 54 C62 44 62 34 58 26" stroke="var(--accent-3)" stroke-width="1.2"/>
                <path d="M60 36 C65 34 66 29 61 28" stroke="var(--accent-3)" stroke-width="1.1"/>
            </g>
        </svg>`,

        vignetteAdmin: `<svg class="section-vignette pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <rect x="12" y="18" width="48" height="34" rx="2" fill="var(--wash-1)"/>
            <path class="draw-path" d="M12 22 L36 38 L60 22" stroke="var(--accent)"/>
            <circle cx="52" cy="48" r="10" fill="var(--bg-paper)" stroke="var(--accent-2)" stroke-width="1.4"/>
            <path d="M48 48 L51 51 L57 44" stroke="var(--accent-3)" stroke-width="1.5"/>
        </svg>`,

        sketchDesk: `<svg class="pencil-sketch" viewBox="0 0 240 180" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <rect x="24" y="18" width="94" height="96" fill="var(--wash-2)" stroke-width="1.1"/>
            <line x1="71" y1="18" x2="71" y2="114" stroke-width="0.9" opacity="0.55"/>
            <line x1="24" y1="66" x2="118" y2="66" stroke-width="0.9" opacity="0.55"/>
            <path d="M34 48 L52 34 L66 44 M80 46 Q94 34 108 48" stroke="var(--accent)" stroke-width="1" opacity="0.7"/>
            <line x1="18" y1="126" x2="222" y2="126" stroke-width="1.5"/>
            <rect x="134" y="106" width="52" height="20" fill="var(--wash-1)"/>
            <rect x="140" y="94" width="42" height="12" fill="var(--bg-surface)"/>
            <path d="M46 106 H70 V126 H46 Z" fill="var(--wash-1)"/>
            <path d="M70 110 H76 A3 3 0 0 1 76 118 H70"/>
            <path class="anim-steam" d="M54 98 C52 92 58 90 56 84" stroke="var(--accent)" stroke-width="1.1"/>
            <path d="M196 126 V88 M196 102 C188 94 188 86 196 86 M196 96 C204 88 206 80 198 78" stroke="var(--accent-3)" stroke-width="1.2"/>
            <path d="M30 146 H190" stroke-dasharray="3 5" stroke-width="0.8" opacity="0.45"/>
        </svg>`,

        sketchMountain: `<svg class="pencil-sketch" viewBox="0 0 240 180" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="176" cy="46" r="15" fill="var(--wash-2)" stroke="var(--accent-2)" stroke-width="1.2"/>
            <path d="M22 126 L76 62 L114 106 L152 54 L218 126 Z" fill="var(--wash-1)" stroke="none"/>
            <path d="M22 126 L76 62 L114 106 L152 54 L218 126"/>
            <path d="M76 62 L90 92 L78 106" stroke="var(--accent)" stroke-width="1" opacity="0.7"/>
            <path d="M152 54 L142 84 L158 96" stroke="var(--accent)" stroke-width="1" opacity="0.7"/>
            <path d="M36 146 Q96 132 134 146 T216 142" stroke="var(--accent)" stroke-width="1.2" opacity="0.75"/>
            <path d="M46 118 L52 104 L58 118 M62 120 L67 109 L72 120" stroke="var(--accent-3)" stroke-width="1.1"/>
            <path d="M98 42 Q104 37 110 42 Q116 37 122 42" stroke-width="1" opacity="0.65"/>
        </svg>`,

        sketchStars: `<svg class="pencil-sketch" viewBox="0 0 240 180" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="182" cy="70" r="38" fill="var(--wash-1)" stroke="none"/>
            <path d="M52 146 L76 92 L100 146"/>
            <path d="M76 92 L138 56 L146 68 L84 104" fill="var(--wash-2)"/>
            <line x1="138" y1="56" x2="148" y2="48" stroke="var(--accent)" stroke-width="2"/>
            <circle class="anim-twinkle" cx="184" cy="42" r="2.2" fill="var(--accent)" stroke="none"/>
            <circle class="anim-twinkle" style="animation-delay:0.6s" cx="198" cy="64" r="1.7" fill="var(--accent-2)" stroke="none"/>
            <circle class="anim-twinkle" style="animation-delay:1.3s" cx="164" cy="74" r="1.8" fill="var(--accent)" stroke="none"/>
            <circle class="anim-twinkle" style="animation-delay:2s" cx="192" cy="96" r="1.5" fill="var(--accent-3)" stroke="none"/>
            <path d="M184 42 L198 64 L164 74 L192 96" stroke="var(--accent)" stroke-width="0.85" stroke-dasharray="3 3" opacity="0.6"/>
            <path d="M24 148 Q120 140 218 148" stroke-width="1.1" opacity="0.7"/>
            <path d="M44 48 C48 42 56 42 54 52 C52 58 42 56 44 48 Z" fill="var(--wash-2)" stroke="var(--accent-2)" stroke-width="1.1"/>
        </svg>`,

        sketchBotanical: `<svg class="pencil-sketch" viewBox="0 0 240 180" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
            <g class="anim-sway">
                <path d="M120 150 C118 110 124 72 132 32" stroke="var(--accent-3)" stroke-width="1.4"/>
                <path d="M122 124 C98 118 86 102 92 86 C108 92 118 106 122 124 Z" fill="var(--wash-1)" stroke="var(--accent-3)"/>
                <path d="M124 96 C148 92 162 76 154 60 C138 66 128 80 124 96 Z" fill="var(--wash-2)" stroke="var(--accent-3)"/>
                <path d="M128 68 C108 62 100 48 108 36 C120 42 126 54 128 68 Z" fill="var(--wash-1)" stroke="var(--accent-3)"/>
            </g>
            <path d="M84 150 H156" stroke-width="0.9" opacity="0.5"/>
            <text x="150" y="138" font-family="Caveat, Kalam, cursive" font-size="13" stroke="none" fill="var(--accent)" opacity="0.75">botanical study</text>
        </svg>`,

        unwrittenPage: `<svg class="pencil-sketch" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="14" y="12" width="44" height="48" fill="var(--wash-1)" stroke-dasharray="3 3"/>
            <path d="M24 26 H48 M24 34 H44 M24 42 H36" opacity="0.5"/>
            <path d="M44 46 L56 34 L59 37 L47 49 L43 50 Z" fill="var(--wash-2)" stroke="var(--accent)"/>
        </svg>`
    };

    const I18N = {
        zh: {
            siteTitle: '冥舟 | MingBoat',
            brandZh: '冥舟',
            brandSub: 'Sketchbook',
            navProfile: '个人简介',
            navNotes: '学习笔记',
            navThoughts: '随想记录',
            navLife: '生活分享',
            navAdmin: '管理后台',
            langSwitch: 'EN',
            langTitle: 'Switch to English',
            themeTitle: '切换白天 / 夜晚模式',
            paletteTitle: '切换彩铅色系',
            modeDay: '白天纸本',
            modeNight: '夜晚画板',
            palettes: {
                apricot: '暖杏彩铅',
                meadow: '森屿松绿',
                fjord: '海盐钴蓝',
                berry: '樱桃玫瑰',
                starry: '星夜靛蓝',
                campfire: '篝火暖炭',
                pine: '暗夜松林',
                nebula: '暮紫星云'
            },
            statNotes: '学习笔记',
            statThoughts: '随想便签',
            statLife: '生活拾光',
            statExp: '经历足迹',
            sidebarToggle: '笔记目录',
            sidebarSearchPlaceholder: '筛选笔记...',
            prevNote: '上一篇',
            nextNote: '下一篇',
            backupTitle: '数据备份与导入',
            footerNote: '冥舟 Sketchbook · 0.1beta · Cloudflare D1 云端同步',
            footerHint: '支持 Markdown、LaTeX 与 PDF',

            // Auth & Entry Gate
            authGuestPill: '登录 / 注册',
            authAdminBadge: '管理员',
            authLogoutTitle: '退出登录',
            authGateTitle: '欢迎来到冥舟的线上草稿本',
            authGateSub: '请选择登录账号、申请注册，或无登录直接浏览公开内容。',
            authTabLogin: '登录账号',
            authTabRegister: '申请注册',
            authTabGuest: '无登录仅浏览',
            authIdentifierLabel: '用户名或邮箱',
            authIdentifierPlaceholder: '输入用户名或邮箱地址',
            authPasswordLabel: '密码',
            authPasswordPlaceholder: '输入密码',
            authLoginBtn: '立即登录',
            authUsernameLabel: '用户名',
            authUsernamePlaceholder: '2-32 位，不含空格',
            authEmailLabel: '邮箱地址（用于接收审批通知）',
            authEmailPlaceholder: 'name@example.com',
            authRealNameLabel: '身份信息（真实姓名 / 同学备注）',
            authRealNamePlaceholder: '例如：张三 · 物理系同班同学',
            authRealNameHint: '仅管理员 MingBoat 在后台可见，用于核实好友与同学身份，不会对外公开。',
            authPasswordRegPlaceholder: '至少 6 位密码',
            authPasswordConfirmLabel: '确认密码',
            authPasswordConfirmPlaceholder: '再次输入密码',
            authRegisterBtn: '提交注册申请',
            authGuestHeading: '以访客身份浏览主页',
            authGuestDesc: '无需登录即可阅读个人简介、在线浏览全部学习笔记（MD / PDF）、查看随想与生活分享，并可随时提交学习笔记勘误。',
            authGuestLimits: '如需下载笔记文件或在随想/生活分享下发表评论，请注册并等待管理员审批通过后登录。',
            authGuestBtn: '无登录仅浏览',
            authPasswordMismatch: '两次输入的密码不一致',
            authLoginSuccess: '登录成功',
            authLogoutSuccess: '已退出登录，当前为访客浏览模式',
            authRegisterPendingMsg: '注册申请已提交！管理员 MingBoat 核实身份并审批通过后，将通过 Gmail 自动发送通知到你的邮箱。',
            authNeedLoginDownload: '登录后可下载笔记',
            authLoginToDownloadTip: '无登录访客仅支持在线查看笔记，登录后即可下载。',

            // PDF.js Canvas Reader
            pdfGuestNotice: '访客仅在线阅读 · 登录后可下载',
            pdfPrevPage: '上一页',
            pdfNextPage: '下一页',
            pdfLoading: '正在加载 PDF 页面...',
            pdfLoadError: 'PDF 加载失败，请稍后重试。',
            reportErrataQuickBtn: '笔记勘误',

            // Study Notes Errata
            errataHeading: '帮助勘误笔记内容',
            errataSub: '阅读笔记时若发现公式推导笔误、符号笔误或文字错漏，所有用户均可在此选择对应笔记并提交勘误，感谢指正。',
            errataNoteLabel: '选择存在勘误的笔记',
            errataLocationLabel: '位置说明（可选）',
            errataLocationPlaceholder: '例如：第 2 节式 (3) / PDF 第 4 页',
            errataReporterLabel: '你的署名（可选）',
            errataReporterPlaceholder: '留空则显示为“访客”',
            errataContentLabel: '勘误具体内容',
            errataContentPlaceholder: '请具体描述有误的内容与建议修改方案（支持 LaTeX 表达）...',
            errataSubmitBtn: '提交勘误',
            errataSuccessToast: '勘误已提交，感谢你的帮助！',
            errataNeedFields: '请选择对应笔记并填写勘误具体内容',
            errataNoNotes: '暂无可选择的笔记',

            // Comments (Thoughts & Life)
            commentsLabel: '评论',
            commentsEmpty: '还没有评论，来写下第一条吧。',
            commentPlaceholder: '写下你的想法或交流评论...',
            commentSubmitBtn: '发表评论',
            commentGuestPrompt: '评论功能仅对登录用户开放',
            commentGuestLoginBtn: '登录 / 注册后评论',
            commentPostedToast: '评论已发表',
            commentDeletedToast: '评论已删除',
            confirmDeleteComment: '确定要删除这条评论吗？',

            // Admin Console
            adminKicker: 'FOLIO 05 / ADMIN CONSOLE',
            adminHeading: '管理员后台',
            adminSub: '仅管理员 MingBoat 可见：审核好友与同学的注册信息（自动通过 Gmail 发送通知）、处理笔记勘误与管理发信日志。',
            adminTabUsers: '注册审批',
            adminTabErrata: '笔记勘误',
            adminTabMail: 'Gmail 发信日志',
            adminTabSecurity: '安全设置',
            adminKpiPending: '待审批注册',
            adminKpiApproved: '已通过成员',
            adminKpiErrata: '待处理勘误',
            adminKpiMail: 'Gmail 自动发信',
            adminMailReady: '已连接',
            adminMailPreview: '预览模式',
            adminFilterPending: '待审批',
            adminFilterApproved: '已通过',
            adminFilterRejected: '已拒绝',
            adminFilterAll: '全部',
            adminFilterOpen: '待处理',
            adminFilterResolved: '已修正',
            adminRefreshBtn: '刷新',
            adminApproveBtn: '审批同意并发邮件',
            adminRejectBtn: '拒绝',
            adminResendMailBtn: '重发通知邮件',
            adminDeleteUserBtn: '移除用户',
            adminConfirmReject: '确定拒绝该用户的注册申请吗？',
            adminConfirmDeleteUser: '确定删除该用户账号吗？删除后对方将无法登录。',
            adminApprovedMailSent: '已审批通过，并已通过 Gmail 发送注册成功通知！',
            adminApprovedMailPreview: '已审批通过（当前未配置 Gmail Webhook，邮件已写入发信日志预览）',
            adminApprovedMailFailed: '账号已通过，但 Gmail 发信失败，请在发信日志中查看原因并可重发',
            adminRejectedToast: '已拒绝该注册申请',
            adminNoUsers: '当前筛选下没有注册记录。',
            adminNoErrata: '当前筛选下没有勘误提交。',
            adminNoMailLogs: '暂无发信记录。',
            adminRealNameTag: '身份信息（仅后台可见）',
            adminEmailTag: '注册邮箱',
            adminSubmittedAt: '申请时间',
            adminReviewedAt: '审批时间',
            adminStatusPending: '待审批',
            adminStatusApproved: '已通过',
            adminStatusRejected: '已拒绝',
            adminStatusOpen: '待处理',
            adminStatusResolved: '已修正',
            adminMailSentBadge: 'Gmail 已发送',
            adminMailPreviewBadge: '本地预览记录',
            adminMailFailedBadge: '发信失败',
            adminMarkResolved: '标记已修正',
            adminReopenErrata: '重新打开',
            adminJumpNote: '查看该笔记',
            adminMailBannerReady: '已配置 Google Apps Script 发信接口，审批通过时将自动由 mingzhou596903906@gmail.com 发送注册成功邮件。',
            adminMailBannerPreview: '当前为本地/预览发信模式：审批通过后账号立即生效，邮件内容会完整记录在下方日志中。按 DEPLOY_CLOUDFLARE.md 配置 GAS_MAIL_WEBHOOK_URL 即可自动通过你的 Gmail 实发邮件。',
            adminPwdTitle: '修改管理员密码',
            adminPwdDesc: '密码采用 PBKDF2-SHA256 加盐哈希存储在 Cloudflare D1 数据库中，修改后立即生效。',
            adminPwdCurrent: '当前密码',
            adminPwdNew: '新密码（至少 8 位）',
            adminPwdConfirm: '确认新密码',
            adminPwdSaveBtn: '更新密码',
            adminPwdUpdatedToast: '管理员密码已更新',

            // Profile
            profileKicker: 'FOLIO 01 / PROFILE & JOURNEY',
            profileHeading: '个人简介',
            profileSub: '以铅笔线条与符号公式记录学习、思考与行迹。',
            editProfileBtn: '编辑简介',
            expHeading: '个人经历',
            addExpBtn: '添加经历',
            recentNotesTitle: '最近学习笔记',
            recentThoughtsTitle: '最近随想',
            viewAllBtn: '查看全部',
            noDataYet: '暂无记录',

            // Notes
            notesKicker: 'FOLIO 02 / STUDY NOTES',
            notesHeading: '学习笔记',
            notesSub: '支持分类上传 Markdown (.md) 与 PDF 文档，内置公式排版与全屏阅读器。',
            catAll: '全部',
            catMath: '数学',
            catPhysics: '物理',
            catCs: '编程',
            catOther: '其他',
            fmtAll: '全部',
            searchNotesPlaceholder: '搜索笔记标题、摘要或标签...',
            uploadNoteBtn: '上传 MD / PDF',
            writeMdBtn: '在线写 MD',
            readBtn: '阅读',
            editBtn: '编辑',
            downloadBtn: '下载',
            deleteBtn: '删除',
            closeBtn: '关闭',
            openNewTabBtn: '新窗口打开',
            tocLabel: '目录大纲',
            notesEmpty: '当前筛选下暂无笔记，点击右上角上传或撰写一篇笔记吧。',

            // Thoughts
            thoughtsKicker: 'FOLIO 03 / FIELD NOTES & THOUGHTS',
            thoughtsHeading: '随想记录',
            thoughtsSub: '像写便签一样记录日常灵感、推导片段与零星思考。',
            composerPrompt: '写下一段随想、公式或此时此刻的念头...',
            composerTitlePlaceholder: '标题（可选）',
            composerBodyPlaceholder: '支持 Markdown 与 LaTeX 公式，例如 $S = \\int L\\,dt$ ...',
            composerTagsPlaceholder: '标签，逗号分隔（如：物理, 随笔, 读书）',
            composerPinLabel: '置顶此条',
            composerAddImage: '附图',
            publishBtn: '发布',
            saveChangesBtn: '保存修改',
            cancelBtn: '取消',
            searchThoughtsPlaceholder: '搜索随想内容或标签...',
            pinnedLabel: '置顶',
            pinAction: '置顶',
            unpinAction: '取消置顶',
            thoughtsEmpty: '还没有随想记录，写下第一条吧。',
            moods: { sun: '晴朗', rain: '听雨', moon: '夜思', tea: '闲坐', spark: '灵感' },

            // Life
            lifeKicker: 'FOLIO 04 / LIFE & SKETCHES',
            lifeHeading: '生活分享',
            lifeSub: '光影片段、旅途见闻与书桌一角，也可以暂时留白。',
            lifeAll: '全部',
            lifePhoto: '影像',
            lifeTravel: '旅途',
            lifeMedia: '书影音',
            lifeDaily: '日常',
            addLifeBtn: '记录生活片段',
            unwrittenTitle: '留白速写页',
            unwrittenDesc: '这页还在构思中。随时上传一张生活照片，或挑选一幅铅绘草图记录此刻。',
            lifeEmpty: '这一栏还是空的，点击右上角记录第一个生活片段。',

            // Modals
            modalProfileTitle: '编辑个人简介',
            fieldAvatar: '头像图片（可选，留空则显示铅绘帆船）',
            avatarUploadBtn: '选择图片',
            avatarResetBtn: '恢复铅绘头像',
            fieldName: '称呼 / 署名',
            fieldHeadline: '一句话签名',
            fieldBio: '个人介绍（空行分段）',
            fieldTags: '关注方向（逗号分隔）',
            fieldSocials: '社交网站与链接',
            addSocialBtn: '添加链接',

            modalExpTitleNew: '添加个人经历',
            modalExpTitleEdit: '编辑个人经历',
            fieldPeriod: '时间段（如 2024 — 至今）',
            fieldRole: '身份 / 主题',
            fieldOrg: '学校 / 机构 / 备注',
            fieldExpDesc: '简要说明',

            modalNoteUploadTitle: '上传或撰写学习笔记',
            modalNoteEditTitle: '编辑学习笔记',
            dropzoneNoteHint: '点击选择或拖拽 .md / .markdown / .pdf 文件到此处',
            fieldNoteTitle: '笔记标题',
            fieldCategory: '笔记分类',
            catCustomOption: '+ 自定义分类...',
            fieldCustomCategory: '输入新分类名称',
            fieldNoteSummary: '摘要（可选）',
            fieldNoteFormula: '卡片预览公式（可选，不含 $$）',
            fieldNoteTags: '标签（逗号分隔）',
            fieldNoteMarkdown: 'Markdown 正文（支持 $LaTeX$ 公式）',
            saveNoteBtn: '保存笔记',

            modalLifeTitleNew: '记录生活片段',
            modalLifeTitleEdit: '编辑生活片段',
            dropzoneLifeHint: '上传生活照片（可选，不上传则显示铅绘插画）',
            clearPhotoBtn: '移除照片改用铅绘',
            fieldSketchMotif: '无照片时的铅绘主题',
            sketchMotifs: {
                sketchDesk: '窗前书桌',
                sketchMountain: '山径远行',
                sketchStars: '夜空星图',
                sketchBotanical: '植物速写'
            },
            fieldLifeTitle: '标题',
            fieldLifeCat: '分类',
            fieldLifeDate: '日期',
            fieldLifeLoc: '地点（可选）',
            fieldLifeCaption: '文字配文',

            modalBackupTitle: '数据备份与迁移',
            backupDesc: '导出全站数据（个人简介、学习笔记含 PDF、随想与生活分享）为 JSON 备份文件，或从历史备份恢复。此功能仅管理员可用。',
            exportBackupBtn: '导出完整备份 (.json)',
            importBackupBtn: '导入备份文件 (.json)',
            resetDemoBtn: '恢复初始示例数据',

            confirmDeleteNote: '确定要删除这篇学习笔记吗？',
            confirmDeleteExp: '确定要删除这条经历吗？',
            confirmDeleteThought: '确定要删除这条随想吗？',
            confirmDeleteLife: '确定要删除这条生活分享吗？',
            confirmResetDemo: '确定要重置为初始示例数据吗？当前本地修改将被覆盖。',
            toastSaved: '已保存',
            toastDeleted: '已删除',
            toastExported: '备份已导出',
            toastImported: '备份导入成功',
            toastInvalidFile: '文件格式不支持或内容无效',
            toastNeedTitleOrBody: '请填写标题或正文内容'
        },
        en: {
            siteTitle: 'MingBoat | Sketchbook',
            brandZh: 'MingBoat',
            brandSub: 'Sketchbook',
            navProfile: 'Profile',
            navNotes: 'Notes',
            navThoughts: 'Thoughts',
            navLife: 'Life',
            navAdmin: 'Admin',
            langSwitch: '中',
            langTitle: '切换为中文',
            themeTitle: 'Toggle Day / Night Sketchbook',
            paletteTitle: 'Color Palettes',
            modeDay: 'Day Paper',
            modeNight: 'Night Slate',
            palettes: {
                apricot: 'Sunlit Apricot',
                meadow: 'Botanical Sage',
                fjord: 'Coastal Cobalt',
                berry: 'Rose & Plum',
                starry: 'Starry Indigo',
                campfire: 'Ember Charcoal',
                pine: 'Nocturne Pine',
                nebula: 'Dusk Violet'
            },
            statNotes: 'Study Notes',
            statThoughts: 'Thoughts',
            statLife: 'Life Frames',
            statExp: 'Milestones',
            sidebarToggle: 'Notes List',
            sidebarSearchPlaceholder: 'Filter notes...',
            prevNote: 'Prev',
            nextNote: 'Next',
            backupTitle: 'Backup & Restore Data',
            footerNote: 'MingBoat Sketchbook · 0.1beta · Cloud Synced via Cloudflare D1',
            footerHint: 'Markdown, LaTeX & PDF Ready',

            // Auth & Entry Gate
            authGuestPill: 'Sign In / Join',
            authAdminBadge: 'Admin',
            authLogoutTitle: 'Sign Out',
            authGateTitle: 'Welcome to MingBoat\'s Sketchbook',
            authGateSub: 'Sign in with an approved account, request registration, or continue as a guest.',
            authTabLogin: 'Sign In',
            authTabRegister: 'Register',
            authTabGuest: 'Browse as Guest',
            authIdentifierLabel: 'Username or Email',
            authIdentifierPlaceholder: 'Enter username or email',
            authPasswordLabel: 'Password',
            authPasswordPlaceholder: 'Enter password',
            authLoginBtn: 'Sign In',
            authUsernameLabel: 'Username',
            authUsernamePlaceholder: '2-32 chars, no spaces',
            authEmailLabel: 'Email (for approval notification)',
            authEmailPlaceholder: 'name@example.com',
            authRealNameLabel: 'Identity Info (Full Name / How we know each other)',
            authRealNamePlaceholder: 'e.g., Alex Chen · Physics classmate',
            authRealNameHint: 'Private — visible ONLY to admin MingBoat to recognize friends and classmates.',
            authPasswordRegPlaceholder: 'At least 6 characters',
            authPasswordConfirmLabel: 'Confirm Password',
            authPasswordConfirmPlaceholder: 'Re-enter password',
            authRegisterBtn: 'Submit Registration',
            authGuestHeading: 'Continue in Guest Mode',
            authGuestDesc: 'Browse the profile, read study notes online (Markdown & PDF), view thoughts and life frames, and submit note errata without signing in.',
            authGuestLimits: 'Downloading study notes and posting comments require an approved member account.',
            authGuestBtn: 'Browse Without Login',
            authPasswordMismatch: 'Passwords do not match',
            authLoginSuccess: 'Signed in',
            authLogoutSuccess: 'Signed out — browsing as guest',
            authRegisterPendingMsg: 'Application submitted! Once MingBoat approves your account, an automatic confirmation email will be sent from Gmail.',
            authNeedLoginDownload: 'Sign in to download',
            authLoginToDownloadTip: 'Guest visitors can read online only. Sign in to download notes.',

            // PDF.js Canvas Reader
            pdfGuestNotice: 'Guest View-Only · Sign in to download',
            pdfPrevPage: 'Prev',
            pdfNextPage: 'Next',
            pdfLoading: 'Rendering PDF pages...',
            pdfLoadError: 'Failed to render PDF document.',
            reportErrataQuickBtn: 'Errata',

            // Study Notes Errata
            errataHeading: 'Help Correct Study Notes',
            errataSub: 'Spotted a typo, broken derivation, or formatting slip? Anyone can select the note below and submit an errata report.',
            errataNoteLabel: 'Select Note',
            errataLocationLabel: 'Location Hint (optional)',
            errataLocationPlaceholder: 'e.g., Section 2 Eq. (3) / PDF Page 4',
            errataReporterLabel: 'Your Name (optional)',
            errataReporterPlaceholder: 'Leave blank to submit as Guest',
            errataContentLabel: 'Errata Details',
            errataContentPlaceholder: 'Describe the issue and suggested correction (LaTeX welcome)...',
            errataSubmitBtn: 'Submit Errata',
            errataSuccessToast: 'Errata submitted — thank you!',
            errataNeedFields: 'Please select a note and describe the errata',
            errataNoNotes: 'No notes available yet',

            // Comments (Thoughts & Life)
            commentsLabel: 'Comments',
            commentsEmpty: 'No comments yet. Start the conversation.',
            commentPlaceholder: 'Write a comment...',
            commentSubmitBtn: 'Post Comment',
            commentGuestPrompt: 'Commenting is available for signed-in members only',
            commentGuestLoginBtn: 'Sign In / Register to Comment',
            commentPostedToast: 'Comment posted',
            commentDeletedToast: 'Comment deleted',
            confirmDeleteComment: 'Delete this comment?',

            // Admin Console
            adminKicker: 'FOLIO 05 / ADMIN CONSOLE',
            adminHeading: 'Admin Console',
            adminSub: 'Private to MingBoat: review friend registrations with automatic Gmail notifications, triage study-note errata, and inspect mail logs.',
            adminTabUsers: 'Registrations',
            adminTabErrata: 'Note Errata',
            adminTabMail: 'Gmail Logs',
            adminTabSecurity: 'Security',
            adminKpiPending: 'Pending Users',
            adminKpiApproved: 'Approved Members',
            adminKpiErrata: 'Open Errata',
            adminKpiMail: 'Gmail Mailer',
            adminMailReady: 'Connected',
            adminMailPreview: 'Preview Mode',
            adminFilterPending: 'Pending',
            adminFilterApproved: 'Approved',
            adminFilterRejected: 'Rejected',
            adminFilterAll: 'All',
            adminFilterOpen: 'Open',
            adminFilterResolved: 'Resolved',
            adminRefreshBtn: 'Refresh',
            adminApproveBtn: 'Approve & Send Gmail',
            adminRejectBtn: 'Reject',
            adminResendMailBtn: 'Resend Email',
            adminDeleteUserBtn: 'Remove User',
            adminConfirmReject: 'Reject this registration request?',
            adminConfirmDeleteUser: 'Remove this user account? They will no longer be able to sign in.',
            adminApprovedMailSent: 'Approved and Gmail notification sent!',
            adminApprovedMailPreview: 'Approved (Gmail webhook not configured yet — email logged in preview)',
            adminApprovedMailFailed: 'Approved, but Gmail delivery failed — check Gmail Logs and retry',
            adminRejectedToast: 'Registration rejected',
            adminNoUsers: 'No registration records under this filter.',
            adminNoErrata: 'No errata submissions under this filter.',
            adminNoMailLogs: 'No email logs recorded yet.',
            adminRealNameTag: 'Identity Info (Admin Only)',
            adminEmailTag: 'Email',
            adminSubmittedAt: 'Applied',
            adminReviewedAt: 'Reviewed',
            adminStatusPending: 'Pending',
            adminStatusApproved: 'Approved',
            adminStatusRejected: 'Rejected',
            adminStatusOpen: 'Open',
            adminStatusResolved: 'Resolved',
            adminMailSentBadge: 'Gmail Sent',
            adminMailPreviewBadge: 'Preview Logged',
            adminMailFailedBadge: 'Mail Failed',
            adminMarkResolved: 'Mark Resolved',
            adminReopenErrata: 'Reopen',
            adminJumpNote: 'Open Note',
            adminMailBannerReady: 'Google Apps Script mailer is connected. Approving a user automatically emails them from mingzhou596903906@gmail.com.',
            adminMailBannerPreview: 'Preview mode active: approving activates the account immediately and records the full email below. Set GAS_MAIL_WEBHOOK_URL (see DEPLOY_CLOUDFLARE.md) to deliver live via Gmail.',
            adminPwdTitle: 'Change Admin Password',
            adminPwdDesc: 'Stored as a salted PBKDF2-SHA256 hash in Cloudflare D1. Takes effect immediately.',
            adminPwdCurrent: 'Current Password',
            adminPwdNew: 'New Password (min 8 chars)',
            adminPwdConfirm: 'Confirm New Password',
            adminPwdSaveBtn: 'Update Password',
            adminPwdUpdatedToast: 'Admin password updated',

            profileKicker: 'FOLIO 01 / PROFILE & JOURNEY',
            profileHeading: 'Profile',
            profileSub: 'Notes on mathematics, theoretical physics, and quiet observations drawn in graphite.',
            editProfileBtn: 'Edit Profile',
            expHeading: 'Experience & Journey',
            addExpBtn: 'Add Entry',
            recentNotesTitle: 'Recent Study Notes',
            recentThoughtsTitle: 'Recent Thoughts',
            viewAllBtn: 'View All',
            noDataYet: 'Nothing recorded yet',

            notesKicker: 'FOLIO 02 / STUDY NOTES',
            notesHeading: 'Study Notes',
            notesSub: 'Categorized Markdown (.md) & PDF notes with LaTeX typesetting and distraction-free reading.',
            catAll: 'All',
            catMath: 'Mathematics',
            catPhysics: 'Physics',
            catCs: 'Computing',
            catOther: 'Other',
            fmtAll: 'All',
            searchNotesPlaceholder: 'Search titles, summaries, or tags...',
            uploadNoteBtn: 'Upload MD / PDF',
            writeMdBtn: 'Write Markdown',
            readBtn: 'Read',
            editBtn: 'Edit',
            downloadBtn: 'Download',
            deleteBtn: 'Delete',
            closeBtn: 'Close',
            openNewTabBtn: 'Open Tab',
            tocLabel: 'Contents',
            notesEmpty: 'No notes match this filter yet. Upload a PDF/MD file or write one.',

            thoughtsKicker: 'FOLIO 03 / FIELD NOTES & THOUGHTS',
            thoughtsHeading: 'Thoughts',
            thoughtsSub: 'Short posts, rough derivations, reading fragments, and fleeting reflections.',
            composerPrompt: 'Jot down a thought, a quick derivation, or a note to self...',
            composerTitlePlaceholder: 'Title (optional)',
            composerBodyPlaceholder: 'Supports Markdown and LaTeX, e.g. $S = \\int L\\,dt$ ...',
            composerTagsPlaceholder: 'Tags, comma-separated (e.g. physics, essay)',
            composerPinLabel: 'Pin to top',
            composerAddImage: 'Photo',
            publishBtn: 'Publish',
            saveChangesBtn: 'Save Changes',
            cancelBtn: 'Cancel',
            searchThoughtsPlaceholder: 'Filter thoughts by keyword or tag...',
            pinnedLabel: 'PINNED',
            pinAction: 'Pin',
            unpinAction: 'Unpin',
            thoughtsEmpty: 'No thoughts yet. Write the first entry above.',
            moods: { sun: 'Clear', rain: 'Rain', moon: 'Night', tea: 'Tea', spark: 'Idea' },

            lifeKicker: 'FOLIO 04 / LIFE & SKETCHES',
            lifeHeading: 'Life Sharing',
            lifeSub: 'Quiet frames, small journeys, desk corners, and open sketchbook pages.',
            lifeAll: 'All',
            lifePhoto: 'Photos',
            lifeTravel: 'Travel',
            lifeMedia: 'Books & Film',
            lifeDaily: 'Daily',
            addLifeBtn: 'Add Moment',
            unwrittenTitle: 'Open Sketch Page',
            unwrittenDesc: 'Still taking shape. Pin a life photograph or pick a graphite vignette whenever the moment arrives.',
            lifeEmpty: 'Nothing in this shelf yet. Add your first moment.',

            modalProfileTitle: 'Edit Profile',
            fieldAvatar: 'Avatar Image (optional, keeps pencil skiff if empty)',
            avatarUploadBtn: 'Choose Image',
            avatarResetBtn: 'Use Pencil Sketch',
            fieldName: 'Display Name',
            fieldHeadline: 'Headline / Motto',
            fieldBio: 'Biography (blank line separates paragraphs)',
            fieldTags: 'Interests (comma-separated)',
            fieldSocials: 'Social Links & Websites',
            addSocialBtn: 'Add Link',

            modalExpTitleNew: 'Add Experience',
            modalExpTitleEdit: 'Edit Experience',
            fieldPeriod: 'Period (e.g. 2024 — Present)',
            fieldRole: 'Role / Focus',
            fieldOrg: 'Institution / Context',
            fieldExpDesc: 'Description',

            modalNoteUploadTitle: 'Upload or Write Study Note',
            modalNoteEditTitle: 'Edit Study Note',
            dropzoneNoteHint: 'Click or drag & drop a .md, .markdown, or .pdf file here',
            fieldNoteTitle: 'Title',
            fieldCategory: 'Category',
            catCustomOption: '+ Custom category...',
            fieldCustomCategory: 'New category name',
            fieldNoteSummary: 'Summary (optional)',
            fieldNoteFormula: 'Preview Formula (optional, without $$)',
            fieldNoteTags: 'Tags (comma-separated)',
            fieldNoteMarkdown: 'Markdown Content (supports $LaTeX$)',
            saveNoteBtn: 'Save Note',

            modalLifeTitleNew: 'Add Life Moment',
            modalLifeTitleEdit: 'Edit Life Moment',
            dropzoneLifeHint: 'Upload a photo (optional — uses a pencil sketch otherwise)',
            clearPhotoBtn: 'Remove Photo',
            fieldSketchMotif: 'Pencil Sketch Motif (when no photo)',
            sketchMotifs: {
                sketchDesk: 'Window Desk',
                sketchMountain: 'Mountain Trail',
                sketchStars: 'Night Observatory',
                sketchBotanical: 'Botanical Study'
            },
            fieldLifeTitle: 'Title',
            fieldLifeCat: 'Category',
            fieldLifeDate: 'Date',
            fieldLifeLoc: 'Location (optional)',
            fieldLifeCaption: 'Caption',

            modalBackupTitle: 'Backup & Portability',
            backupDesc: 'Export full site content (profile, study notes with PDFs, thoughts, and life moments) to JSON, or restore from a backup. Admin only.',
            exportBackupBtn: 'Export Full Backup (.json)',
            importBackupBtn: 'Import Backup (.json)',
            resetDemoBtn: 'Reset to Sample Content',

            confirmDeleteNote: 'Delete this study note?',
            confirmDeleteExp: 'Delete this experience entry?',
            confirmDeleteThought: 'Delete this thought post?',
            confirmDeleteLife: 'Delete this life moment?',
            confirmResetDemo: 'Reset all data to initial sample content? Local edits will be overwritten.',
            toastSaved: 'Saved',
            toastDeleted: 'Deleted',
            toastExported: 'Backup exported',
            toastImported: 'Backup imported successfully',
            toastInvalidFile: 'Unsupported file or invalid JSON',
            toastNeedTitleOrBody: 'Please enter a title or content'
        }
    };

    const DEFAULTS = {
        profile: {
            id: 'main',
            avatarDataUrl: '',
            name: { zh: '冥舟', en: 'MingBoat' },
            headline: {
                zh: '数学与物理探索者 · 用符号与草图记录理解世界的过程',
                en: 'Mathematics & Physics Explorer · Sketching ideas in symbols and graphite'
            },
            bio: {
                zh: '你好，我是冥舟。这个小站是我的线上草稿本，用来整理数理学习笔记、保留随手写下的思考，也偶尔分享一点日常光影。\n\n平时偏爱理论物理与现代微分几何的严谨表达，也喜欢用 LaTeX 和极简的工具把复杂推导梳理清晰。',
                en: 'Hello, I am MingBoat. This site serves as a quiet digital sketchbook for my mathematics and physics notes, informal reflections, and fragments of everyday life.\n\nI enjoy the geometric clarity of theoretical physics, differential geometry, and clean typographic notes written in LaTeX and Markdown.'
            },
            tags: {
                zh: ['数学分析', '微分几何', '理论物理', '协变相空间', 'LaTeX', 'Python / Web'],
                en: ['Real Analysis', 'Differential Geometry', 'Theoretical Physics', 'Covariant Phase Space', 'LaTeX', 'Python / Web']
            },
            socials: [
                { id: 's1', platform: 'github', label: 'GitHub', url: 'https://github.com/' },
                { id: 's2', platform: 'email', label: 'Email', url: 'mailto:hello@example.com' },
                { id: 's3', platform: 'zhihu', label: '知乎 / Zhihu', url: 'https://www.zhihu.com/' },
                { id: 's4', platform: 'bilibili', label: 'Bilibili', url: 'https://www.bilibili.com/' },
                { id: 's5', platform: 'scholar', label: 'ORCID', url: 'https://orcid.org/' }
            ],
            experiences: [
                {
                    id: 'exp1',
                    period: '2024 — 至今 / Present',
                    role: { zh: '理论物理与几何方法研习', en: 'Theoretical Physics & Geometry Study' },
                    org: { zh: '个人研究与笔记整理', en: 'Independent Study & Notes' },
                    desc: {
                        zh: '系统整理经典场论、协变相空间形式（Covariant Phase Space）与分析力学的 LaTeX / Markdown 专题笔记。',
                        en: 'Organizing LaTeX and Markdown notes on classical field theory, covariant phase space formalism, and analytical mechanics.'
                    }
                },
                {
                    id: 'exp2',
                    period: '2022 — 2024',
                    role: { zh: '数学物理基础与数值仿真', en: 'Mathematical Physics & Numerical Simulation' },
                    org: { zh: '本科阶段探索', en: 'Undergraduate Exploration' },
                    desc: {
                        zh: '完成数学分析、线性代数、复变函数与量子力学的推导梳理，并用 Python 编写动力系统可视化小工具。',
                        en: 'Built foundational proofs across analysis, linear algebra, and quantum mechanics alongside Python dynamical system visualizations.'
                    }
                },
                {
                    id: 'exp3',
                    period: '2021',
                    role: { zh: '搭建最初的个人网页草稿', en: 'First Personal Webpage Prototype' },
                    org: { zh: 'MingBoat v0.1', en: 'MingBoat v0.1' },
                    desc: {
                        zh: '从零尝试 HTML5 与 CSS 布局，种下打造个人数字花园的想法。',
                        en: 'Started experimenting with HTML5 and CSS layouts to create a personal home on the web.'
                    }
                }
            ]
        },

        notes: [
            {
                id: 'note_euler',
                type: 'md',
                category: 'math',
                title: 'Euler 公式与单位圆上的旋转',
                summary: '从 Taylor 级数展开出发，理解复指数函数在复平面中的几何意义。',
                formula: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta',
                tags: ['复分析', 'Taylor级数'],
                date: '2026-11-18',
                fileName: 'euler-formula.md',
                size: 1240,
                content: `# Euler 公式与单位圆上的旋转

Euler 公式将指数运算与三角函数在复平面上统一起来，是数学分析中最简洁的桥梁之一。

## 1. 从幂级数出发

实变指数函数 $e^x$ 在全实轴上有绝对收敛的 Taylor 级数：

$$e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!} = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots$$

将自变量延拓至纯虚数 $x = i\\theta$（$\\theta \\in \\mathbb{R}$），利用 $i^2 = -1$、$i^3 = -i$、$i^4 = 1$ 将偶次项与奇次项分离：

$$e^{i\\theta} = \\left(1 - \\frac{\\theta^2}{2!} + \\frac{\\theta^4}{4!} - \\cdots\\right) + i\\left(\\theta - \\frac{\\theta^3}{3!} + \\frac{\\theta^5}{5!} - \\cdots\\right)$$

括号内恰好分别是 $\\cos\\theta$ 与 $\\sin\\theta$ 的级数展开，从而得到：

$$e^{i\\theta} = \\cos\\theta + i\\sin\\theta$$

## 2. 几何意义：平面旋转

在 $\\mathbb{C} \\cong \\mathbb{R}^2$ 中，乘以 $e^{i\\theta}$ 等价于将向量逆时针旋转角度 $\\theta$：

- 模长保持不变：$|e^{i\\theta}| = \\sqrt{\\cos^2\\theta + \\sin^2\\theta} = 1$；
- 满足群同态性质：$e^{i(\\alpha + \\beta)} = e^{i\\alpha}e^{i\\beta}$。

> 取 $\\theta = \\pi$，即得 Euler 恒等式 $e^{i\\pi} + 1 = 0$。`
            },
            {
                id: 'note_lagrange',
                type: 'md',
                category: 'physics',
                title: '最小作用量原理与 Euler-Lagrange 方程',
                summary: '由变分法推导分析力学核心方程，并讨论广义坐标下的对称性与守恒律。',
                formula: '\\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}^i} - \\frac{\\partial L}{\\partial q^i} = 0',
                tags: ['分析力学', '变分法'],
                date: '2026-11-12',
                fileName: 'lagrangian-mechanics.md',
                size: 1480,
                content: `# 最小作用量原理与 Euler-Lagrange 方程

分析力学用标量函数替代矢量力分析，使约束系统与对称性讨论变得自然。

## 1. Hamilton 原理

设系统位形由广义坐标 $q = (q^1, \\dots, q^n)$ 描述，Lagrangian 定义为动能与势能之差 $L(q, \\dot{q}, t) = T - V$。定义作用量泛函：

$$S[q] = \\int_{t_1}^{t_2} L(q(t), \\dot{q}(t), t)\\,dt$$

真实物理轨迹使作用量取驻值，即在固定端点变分 $\\delta q(t_1) = \\delta q(t_2) = 0$ 下满足 $\\delta S = 0$。

## 2. 变分推导

计算一阶变分并分部积分：

$$\\delta S = \\int_{t_1}^{t_2} \\sum_i \\left( \\frac{\\partial L}{\\partial q^i} - \\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}^i} \\right) \\delta q^i\\,dt + \\left[\\sum_i \\frac{\\partial L}{\\partial \\dot{q}^i}\\delta q^i\\right]_{t_1}^{t_2} = 0$$

由变分法基本引理，对任意 $i$ 均有：

$$\\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}^i} - \\frac{\\partial L}{\\partial q^i} = 0$$

## 3. 循环坐标与共轭动量

若 $L$ 不显含某一坐标 $q^k$（即 $\\partial L / \\partial q^k = 0$），则对应的广义动量 $p_k = \\partial L / \\partial \\dot{q}^k$ 守恒。这正是 Noether 定理在有限维力学中的雏形。`
            },
            {
                id: 'note_cpsf',
                type: 'md',
                category: 'physics',
                title: '协变相空间形式初探（笔记提纲）',
                summary: '不破坏时空协变性构造辛形式：从前辛势 $\\theta$ 到守恒荷的变分法则。',
                formula: '\\Omega = \\int_\\Sigma \\omega, \\quad \\omega = \\delta \\theta',
                tags: ['场论', '辛几何'],
                date: '2026-11-03',
                fileName: 'covariant-phase-space.md',
                size: 1320,
                content: `# 协变相空间形式（Covariant Phase Space Formalism）

传统的正则量子化需要先做 $3+1$ 时间切片，而协变相空间形式直接在**经典解空间** $\\mathcal{S}$ 上构造辛几何结构。

## 1. 变分双复形与前辛流

对局部 Lagrangian $n$-形式 $\\mathbf{L}$，其一阶场变分总可分解为运动方程项与全微分边界项：

$$\\delta \\mathbf{L} = \\mathbf{E}\\,\\delta\\phi + d\\mathbf{\\Theta}(\\phi, \\delta\\phi)$$

其中 $\\mathbf{\\Theta}$ 为前辛势（presymplectic potential）$(n-1)$-形式。再对其作反对称外微分 $\\delta$，定义前辛流（presymplectic current）：

$$\\boldsymbol{\\omega}(\\phi; \\delta_1\\phi, \\delta_2\\phi) = \\delta_1\\mathbf{\\Theta}(\\phi, \\delta_2\\phi) - \\delta_2\\mathbf{\\Theta}(\\phi, \\delta_1\\phi)$$

在满足运动方程（on-shell）时，$d\\boldsymbol{\\omega} = 0$，因此将 $\\boldsymbol{\\omega}$ 在 Cauchy 面 $\\Sigma$ 上积分得到的 $\\Omega$ 与切片选取无关（忽略边界流）。

## 2. Noether 荷与可积性判据

对于由矢量场 $\\xi$ 生成的规范变换 $\\delta_\\xi\\phi$，若要存在局域的 Hamilton 荷 $H_\\xi$ 满足 $\\delta H_\\xi = \\Omega(\\delta\\phi, \\delta_\\xi\\phi)$，需要混合二阶变分满足可积性条件 $\\delta_{[1}\\Omega(\\delta_{2]}\\phi, \\delta_\\xi\\phi) = 0$。`
            },
            {
                id: 'note_fourier',
                type: 'md',
                category: 'math',
                title: 'Fourier 变换与 Plancherel 等距性',
                summary: '从时域到频域的正交分解视角，附带卷积定理与能量守恒说明。',
                formula: '\\hat{f}(\\omega) = \\int_{-\\infty}^{\\infty} f(t)e^{-i\\omega t}\\,dt',
                tags: ['调和分析', 'PDE'],
                date: '2026-10-21',
                fileName: 'fourier-analysis.md',
                size: 1090,
                content: `# Fourier 变换与 Plancherel 等距性

## 1. 定义

对 $f \\in L^1(\\mathbb{R})$，定义其 Fourier 变换与逆变换为：

$$\\hat{f}(\\omega) = \\int_{-\\infty}^{\\infty} f(t)e^{-i\\omega t}\\,dt, \\qquad f(t) = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} \\hat{f}(\\omega)e^{i\\omega t}\\,d\\omega$$

## 2. 核心性质

| 性质 | 时域操作 | 频域对应 |
| --- | --- | --- |
| 微分 | $f'(t)$ | $i\\omega \\hat{f}(\\omega)$ |
| 平移 | $f(t - t_0)$ | $e^{-i\\omega t_0}\\hat{f}(\\omega)$ |
| 卷积 | $(f * g)(t)$ | $\\hat{f}(\\omega)\\hat{g}(\\omega)$ |

## 3. Plancherel 定理

Fourier 变换延拓到 $L^2(\\mathbb{R})$ 后保持内积结构（差一常数因子 $2\\pi$）：

$$\\int_{-\\infty}^{\\infty} |f(t)|^2\\,dt = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} |\\hat{f}(\\omega)|^2\\,d\\omega$$

这在物理上意味着信号的总能量在坐标表象与动量/频率表象中完全一致。`
            }
        ],

        thoughts: [
            {
                id: 'th1',
                title: '关于“记笔记”这件事',
                content: '以前总想把网站做得炫酷复杂，反而让自己打开它的欲望变低。换成素描本一样的铅绘风格后，终于觉得页面像一张可以放心涂写的草稿纸——写推导也好，记两句废话也好，都不必端着架子。\n\n好的工具应当退居文字和公式背后，例如行间一个简短的 $S = \\int L\\,dt$ 就已经足够好看了。',
                mood: 'tea',
                tags: ['随笔', '设计'],
                pinned: true,
                images: [],
                createdAt: '2026-11-28T21:15:00'
            },
            {
                id: 'th2',
                title: '',
                content: '重读 Feynman 讲义里关于最小作用量原理的那一章。第一次看时惊叹于“粒子仿佛预先试探过所有路径”；如今在几何框架里重新看，这其实只是切丛与余切丛之间最自然的变分驻点问题。直觉与严格性往往隔着一层坐标系。',
                mood: 'spark',
                tags: ['物理', '读书'],
                pinned: false,
                images: [],
                createdAt: '2026-11-20T16:40:00'
            },
            {
                id: 'th3',
                title: '夜雨听风',
                content: '窗外下着细雨，桌面摊开着几页写满矩阵和希腊字母的草稿纸。泡一杯热茶，把刚整理完的笔记导出成 PDF 存好，一天就这么安稳地过去了。',
                mood: 'rain',
                tags: ['日常', '夜思'],
                pinned: false,
                images: [],
                createdAt: '2026-11-08T23:05:00'
            }
        ],

        life: [
            {
                id: 'life1',
                title: '窗边的午后草稿',
                category: 'daily',
                date: '2026-11-24',
                location: '书桌前',
                caption: '阳光斜照在笔记本和热茶上，最适合把复杂的问题拆成一页页素描。',
                imageDataUrl: '',
                sketchKey: 'sketchDesk'
            },
            {
                id: 'life2',
                title: '秋末山脊线',
                category: 'travel',
                date: '2026-11-10',
                location: '城郊山径',
                caption: '离开屏幕走上山坡，远处的山脊在薄雾里像几笔淡铅勾勒的轮廓。',
                imageDataUrl: '',
                sketchKey: 'sketchMountain'
            },
            {
                id: 'life3',
                title: '晴夜观星手记',
                category: 'media',
                date: '2026-10-29',
                location: '天台',
                caption: '记下几颗亮星的相对位置。宇宙的几何比任何纸面演算都更安静宏大。',
                imageDataUrl: '',
                sketchKey: 'sketchStars'
            }
        ]
    };

    function getLang() {
        return localStorage.getItem('mb_lang') === 'en' ? 'en' : 'zh';
    }

    function t(key) {
        const lang = getLang();
        const dict = I18N[lang] || I18N.zh;
        return dict[key] !== undefined ? dict[key] : (I18N.zh[key] || key);
    }

    function pickLang(val) {
        if (val == null) return '';
        if (typeof val === 'string') return val;
        const lang = getLang();
        return val[lang] || val.zh || val.en || '';
    }

    global.MB_SKETCHES = { ICONS, SOCIAL_ICONS, MOOD_ICONS, ILLUSTRATIONS };
    global.MB_I18N = I18N;
    global.MB_DEFAULTS = DEFAULTS;
    global.t = t;
    global.pickLang = pickLang;
    global.getLang = getLang;
})(window);
