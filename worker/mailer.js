// MingBoat Sketchbook — Automated Gmail Notification via Google Apps Script Webhook

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function buildApprovalEmail(user, env, requestOrigin) {
    const siteName = env.SITE_NAME || '冥舟 | MingBoat Sketchbook';
    const siteUrl = (env.SITE_URL && env.SITE_URL !== 'http://127.0.0.1:8787')
        ? env.SITE_URL
        : (requestOrigin || env.SITE_URL || 'https://mingboat.github.io');

    const subject = `【${siteName}】账号审核通过通知 / Registration Approved`;

    const text = [
        `你好 ${user.real_name || user.username}：`,
        '',
        `你在「${siteName}」提交的注册申请已由管理员 MingBoat 审批通过！`,
        '',
        `用户名：${user.username}`,
        `登录地址：${siteUrl}`,
        '',
        '现在你可以使用注册时的用户名（或邮箱）与密码登录主页，畅享以下权限：',
        '  1. 在线阅读并下载学习笔记（Markdown 与 PDF）；',
        '  2. 在「随想记录」与「生活分享」下发表评论交流；',
        '  3. 在学习笔记页参与笔记勘误。',
        '',
        '----------------------------------------',
        `Hello ${user.real_name || user.username},`,
        '',
        `Your registration for "${siteName}" has been approved by MingBoat!`,
        `Username: ${user.username}`,
        `Sign in at: ${siteUrl}`,
        '',
        'You can now sign in to download study notes and comment on Thoughts & Life Sharing.',
        '',
        '—— 冥舟 MingBoat'
    ].join('\n');

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:24px;background:#FCF7EE;color:#2B2520;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;line-height:1.7;">
  <div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:1px solid #C8BEB2;border-radius:4px;padding:28px 30px;box-shadow:5px 5px 0 rgba(212,101,74,0.14);">
    <div style="font-size:12px;letter-spacing:0.12em;color:#938679;text-transform:uppercase;margin-bottom:8px;">MINGBOAT SKETCHBOOK · APPROVAL NOTICE</div>
    <h2 style="margin:0 0 14px;font-size:21px;color:#2B2520;">账号已通过审批 / Account Approved</h2>
    <p style="margin:0 0 12px;color:#5D534A;">你好 <strong>${escapeHtml(user.real_name || user.username)}</strong>：</p>
    <p style="margin:0 0 14px;color:#5D534A;">你在 <strong>${escapeHtml(siteName)}</strong> 提交的注册申请已由管理员 <strong>MingBoat</strong> 审批通过，你的账号现已自动激活。</p>
    <div style="background:#F4ECDD;border-left:3px solid #D4654A;padding:12px 16px;margin:16px 0;font-size:14px;">
      <div><strong>用户名 / Username：</strong><code>${escapeHtml(user.username)}</code></div>
      <div><strong>邮箱 / Email：</strong>${escapeHtml(user.email)}</div>
    </div>
    <p style="margin:0 0 10px;color:#5D534A;font-size:14px;">登录后即可解锁：</p>
    <ul style="margin:0 0 18px;padding-left:20px;color:#5D534A;font-size:14px;">
      <li>在线阅读并<strong>下载</strong>全部学习笔记（Markdown / PDF）</li>
      <li>在「随想记录」与「生活分享」下发表评论</li>
      <li>随时在学习笔记底部提交勘误建议</li>
    </ul>
    <p style="margin:20px 0;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background:#2B2520;color:#FCF7EE;text-decoration:none;padding:10px 20px;border-radius:3px;font-size:14px;font-weight:600;">前往主页登录 / Visit &amp; Sign In</a>
    </p>
    <hr style="border:none;border-top:1px dashed #D6CBC0;margin:20px 0;">
    <p style="margin:0;font-size:13px;color:#938679;">Hello ${escapeHtml(user.real_name || user.username)}, your account (<strong>${escapeHtml(user.username)}</strong>) has been approved by MingBoat. You can now sign in to download study notes and join comments.</p>
    <p style="margin:12px 0 0;font-size:12px;color:#938679;">—— 冥舟 MingBoat (${escapeHtml(env.ADMIN_EMAIL || 'mingzhou596903906@gmail.com')})</p>
  </div>
</body>
</html>`;

    return { subject, text, html };
}

export async function sendApprovalNotification(user, env, requestOrigin) {
    const { subject, text, html } = buildApprovalEmail(user, env, requestOrigin);
    const webhookUrl = String(env.GAS_MAIL_WEBHOOK_URL || '').trim();
    const webhookSecret = String(env.GAS_MAIL_SECRET || '').trim();
    const now = new Date().toISOString();
    const logId = 'mail_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

    let status = 'logged_preview';
    let detail = '';

    if (!webhookUrl) {
        status = 'logged_preview';
        detail = 'GAS_MAIL_WEBHOOK_URL 未配置，邮件内容已保存在发信日志中（配置 Google Apps Script 后将通过 Gmail 自动实发）';
    } else {
        try {
            const resp = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                redirect: 'follow',
                body: JSON.stringify({
                    secret: webhookSecret,
                    to: user.email,
                    subject,
                    text,
                    html,
                    senderName: '冥舟 | MingBoat'
                })
            });

            const rawText = await resp.text();
            let parsed = null;
            try {
                parsed = JSON.parse(rawText);
            } catch (_) {
                parsed = null;
            }

            if (resp.ok && parsed && parsed.ok) {
                status = 'sent';
                detail = parsed.remainingDailyQuota !== undefined
                    ? `Sent via Gmail (remaining daily quota: ${parsed.remainingDailyQuota})`
                    : 'Sent via Gmail Apps Script';
            } else {
                status = 'failed';
                detail = (parsed && parsed.error)
                    ? `GAS error: ${parsed.error}`
                    : `HTTP ${resp.status}: ${rawText.slice(0, 180)}`;
            }
        } catch (err) {
            status = 'failed';
            detail = err && err.message ? err.message : String(err);
        }
    }

    await env.DB.prepare(
        `INSERT INTO mail_logs (id, user_id, to_email, subject, body_text, status, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
        .bind(logId, user.id, user.email, subject, text, status, detail, now)
        .run();

    await env.DB.prepare('UPDATE users SET welcome_mail_status = ? WHERE id = ?')
        .bind(status, user.id)
        .run();

    return { id: logId, status, detail, to: user.email, subject };
}
