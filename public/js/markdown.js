/* ==========================================================================
   MingBoat — MathJax-Safe Markdown Parser, Frontmatter Extractor & TOC Builder
   ========================================================================== */

(function (global) {
    'use strict';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function parseFrontmatter(raw) {
        const text = String(raw || '').replace(/\r\n/g, '\n');
        const meta = {};
        let body = text;

        const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
        if (match) {
            body = text.slice(match[0].length);
            const lines = match[1].split('\n');
            lines.forEach(line => {
                const idx = line.indexOf(':');
                if (idx === -1) return;
                const key = line.slice(0, idx).trim().toLowerCase();
                let val = line.slice(idx + 1).trim();
                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                    val = val.slice(1, -1);
                }
                if (key === 'tags') {
                    val = val.replace(/^\[|\]$/g, '').split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
                }
                meta[key] = val;
            });
        }

        if (!meta.title) {
            const h1 = body.match(/^#\s+(.+)$/m);
            if (h1) meta.title = h1[1].trim();
        }

        if (!meta.formula) {
            const disp = body.match(/\$\$([\s\S]{1,140}?)\$\$/);
            if (disp) meta.formula = disp[1].trim().replace(/\n/g, ' ');
        }

        return { meta, body };
    }

    function fallbackMarkdown(src) {
        const lines = src.split('\n');
        const out = [];
        let inUl = false;
        let inOl = false;
        let inBq = false;
        let i = 0;

        function closeLists() {
            if (inUl) { out.push('</ul>'); inUl = false; }
            if (inOl) { out.push('</ol>'); inOl = false; }
        }
        function closeBq() {
            if (inBq) { out.push('</blockquote>'); inBq = false; }
        }
        function inlineFmt(s) {
            return s
                .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
                .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
                .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
        }

        while (i < lines.length) {
            const line = lines[i];
            const trimmed = line.trim();

            if (!trimmed) {
                closeLists();
                closeBq();
                i++;
                continue;
            }

            if (/^---+$|^\*\*\*+$/.test(trimmed)) {
                closeLists();
                closeBq();
                out.push('<hr>');
                i++;
                continue;
            }

            const hm = trimmed.match(/^(#{1,4})\s+(.*)$/);
            if (hm) {
                closeLists();
                closeBq();
                const lvl = hm[1].length;
                out.push('<h' + lvl + '>' + inlineFmt(hm[2]) + '</h' + lvl + '>');
                i++;
                continue;
            }

            if (trimmed.startsWith('> ')) {
                closeLists();
                if (!inBq) { out.push('<blockquote>'); inBq = true; }
                out.push('<p>' + inlineFmt(trimmed.slice(2)) + '</p>');
                i++;
                continue;
            } else {
                closeBq();
            }

            if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
                closeLists();
                const parseCells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
                const headers = parseCells(line);
                i += 2;
                let tbl = '<table><thead><tr>' + headers.map(h => '<th>' + inlineFmt(h) + '</th>').join('') + '</tr></thead><tbody>';
                while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
                    const cells = parseCells(lines[i]);
                    tbl += '<tr>' + cells.map(c => '<td>' + inlineFmt(c) + '</td>').join('') + '</tr>';
                    i++;
                }
                tbl += '</tbody></table>';
                out.push(tbl);
                continue;
            }

            const ulm = trimmed.match(/^[-*+]\s+(.*)$/);
            if (ulm) {
                if (inOl) { out.push('</ol>'); inOl = false; }
                if (!inUl) { out.push('<ul>'); inUl = true; }
                out.push('<li>' + inlineFmt(ulm[1]) + '</li>');
                i++;
                continue;
            }

            const olm = trimmed.match(/^\d+\.\s+(.*)$/);
            if (olm) {
                if (inUl) { out.push('</ul>'); inUl = false; }
                if (!inOl) { out.push('<ol>'); inOl = true; }
                out.push('<li>' + inlineFmt(olm[1]) + '</li>');
                i++;
                continue;
            }

            closeLists();
            const paraLines = [trimmed];
            while (
                i + 1 < lines.length &&
                lines[i + 1].trim() &&
                !/^(#{1,4}\s|> |[-*+]\s|\d+\.\s|---+$|\*\*\*+$)/.test(lines[i + 1].trim())
            ) {
                i++;
                paraLines.push(lines[i].trim());
            }
            out.push('<p>' + inlineFmt(paraLines.join(' ')) + '</p>');
            i++;
        }

        closeLists();
        closeBq();
        return out.join('\n');
    }

    function sanitizeHtml(html) {
        return html
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    }

    function renderMarkdown(mdText) {
        let src = String(mdText || '').replace(/\r\n/g, '\n');

        // Step 1: Protect fenced & inline code blocks first
        const codeTokens = [];
        src = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
            const idx = codeTokens.length;
            const cls = lang ? ' class="language-' + escapeHtml(lang) + '"' : '';
            codeTokens.push('<pre><code' + cls + '>' + escapeHtml(code.replace(/\n$/, '')) + '</code></pre>');
            return '\u0000MBCODE' + idx + '\u0000';
        });

        src = src.replace(/`([^`\n]+)`/g, (_, code) => {
            const idx = codeTokens.length;
            codeTokens.push('<code>' + escapeHtml(code) + '</code>');
            return '\u0000MBCODE' + idx + '\u0000';
        });

        // Step 2: Protect display & inline LaTeX math (escape <, >, & inside math)
        const mathTokens = [];
        const stashMath = (raw) => {
            const idx = mathTokens.length;
            mathTokens.push(escapeHtml(raw));
            return '\u0000MBMATH' + idx + '\u0000';
        };

        src = src.replace(/\$\$([\s\S]+?)\$\$/g, (m) => stashMath(m));
        src = src.replace(/\\\[([\s\S]+?)\\\]/g, (m) => stashMath(m));
        src = src.replace(/\\begin\{([a-zA-Z*]+)\}([\s\S]+?)\\end\{\1\}/g, (m) => stashMath(m));
        src = src.replace(/\\\(([\s\S]+?)\\\)/g, (m) => stashMath(m));
        src = src.replace(/\$(?!\s)((?:\\.|[^$\n])+?)(?<!\s)\$/g, (m) => stashMath(m));

        // Step 3: Parse Markdown
        let html;
        if (global.marked && typeof global.marked.parse === 'function') {
            html = global.marked.parse(src, { breaks: false, gfm: true });
        } else {
            html = fallbackMarkdown(src);
        }

        html = sanitizeHtml(html);

        // Restore code & math placeholders
        html = html.replace(/\u0000MBCODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');
        html = html.replace(/\u0000MBMATH(\d+)\u0000/g, (_, idx) => mathTokens[Number(idx)] || '');

        // Step 4: Build TOC & assign heading IDs
        const temp = document.createElement('div');
        temp.innerHTML = html;
        const toc = [];
        let hid = 0;
        temp.querySelectorAll('h1, h2, h3').forEach(h => {
            const id = 'sec-' + (++hid);
            h.id = id;
            toc.push({
                id,
                level: Number(h.tagName.slice(1)),
                text: h.textContent.trim()
            });
        });

        return { html: temp.innerHTML, toc };
    }

    function typesetMath(el) {
        if (!el || !global.MathJax) return;
        try {
            if (typeof global.MathJax.typesetClear === 'function') {
                global.MathJax.typesetClear([el]);
            }
            if (typeof global.MathJax.typesetPromise === 'function') {
                global.MathJax.typesetPromise([el]).catch(() => {});
            } else if (typeof global.MathJax.typeset === 'function') {
                global.MathJax.typeset([el]);
            }
        } catch (_) {
            // Ignore MathJax startup race
        }
    }

    global.MB_Markdown = {
        escapeHtml,
        parseFrontmatter,
        renderMarkdown,
        typesetMath
    };
})(window);
