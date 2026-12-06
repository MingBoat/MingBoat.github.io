// MingBoat Sketchbook — Initial Content & Admin Account Seeder

import { hashPassword } from './auth.js';

export const DEFAULT_PROFILE = {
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
        { id: 's1', platform: 'github', label: 'GitHub', url: 'https://github.com/MingBoat' },
        { id: 's2', platform: 'email', label: 'Email', url: 'mailto:mingzhou596903906@gmail.com' },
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
};

export const DEFAULT_NOTES = [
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
];

export const DEFAULT_THOUGHTS = [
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
];

export const DEFAULT_LIFE = [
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
];

async function seedContentTables(env, overwrite = false) {
    const now = new Date().toISOString();

    if (overwrite) {
        await env.DB.batch([
            env.DB.prepare('DELETE FROM note_pdf_chunks'),
            env.DB.prepare('DELETE FROM notes'),
            env.DB.prepare('DELETE FROM thoughts'),
            env.DB.prepare('DELETE FROM life_items')
        ]);
    }

    await env.DB.prepare(
        `INSERT INTO kv (key, value, updated_at) VALUES ('profile', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
        .bind(JSON.stringify(DEFAULT_PROFILE), now)
        .run();

    for (const n of DEFAULT_NOTES) {
        await env.DB.prepare(
            `INSERT OR REPLACE INTO notes
             (id, type, category, title, summary, formula, tags_json, date, file_name, size, content, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(
                n.id, n.type, n.category, n.title, n.summary, n.formula,
                JSON.stringify(n.tags || []), n.date, n.fileName, n.size || 0,
                n.content || '', now, now
            )
            .run();
    }

    for (const th of DEFAULT_THOUGHTS) {
        await env.DB.prepare(
            `INSERT OR REPLACE INTO thoughts
             (id, title, content, mood, tags_json, pinned, images_json, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(
                th.id, th.title, th.content, th.mood,
                JSON.stringify(th.tags || []), th.pinned ? 1 : 0,
                JSON.stringify(th.images || []), th.createdAt, now
            )
            .run();
    }

    for (const lf of DEFAULT_LIFE) {
        await env.DB.prepare(
            `INSERT OR REPLACE INTO life_items
             (id, title, category, date, location, caption, image_data_url, sketch_key, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
            .bind(
                lf.id, lf.title, lf.category, lf.date, lf.location,
                lf.caption, lf.imageDataUrl || '', lf.sketchKey || 'sketchDesk',
                now, now
            )
            .run();
    }

    await env.DB.prepare(
        `INSERT INTO kv (key, value, updated_at) VALUES ('seeded_v2', 'true', ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
        .bind(now)
        .run();
}

let seedPromise = null;

export async function ensureInitialized(env) {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
        const now = new Date().toISOString();

        // 1. Ensure Admin Account exists (hashed via PBKDF2 from secret env var)
        const adminUsername = String(env.ADMIN_USERNAME || 'MingBoat').trim();
        const adminEmail = String(env.ADMIN_EMAIL || 'mingzhou596903906@gmail.com').trim().toLowerCase();
        const existingAdmin = await env.DB.prepare(
            "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
        ).first();

        if (!existingAdmin && env.ADMIN_PASSWORD) {
            const hash = await hashPassword(env.ADMIN_PASSWORD);
            await env.DB.prepare(
                `INSERT OR IGNORE INTO users
                 (id, username, username_lower, email, password_hash, real_name, role, status, created_at, reviewed_at, welcome_mail_status)
                 VALUES (?, ?, ?, ?, ?, ?, 'admin', 'approved', ?, ?, 'sent')`
            )
                .bind(
                    'usr_admin_mingboat',
                    adminUsername,
                    adminUsername.toLowerCase(),
                    adminEmail,
                    hash,
                    'MingBoat (Admin)',
                    now,
                    now
                )
                .run();
        }

        // 2. Ensure initial sketchbook content is seeded once
        const seeded = await env.DB.prepare("SELECT value FROM kv WHERE key = 'seeded_v2'").first();
        if (!seeded) {
            await seedContentTables(env, false);
        }
    })();

    try {
        await seedPromise;
    } catch (err) {
        seedPromise = null;
        throw err;
    }
}

export async function resetDemoContent(env) {
    await seedContentTables(env, true);
}
