// MingBoat Sketchbook — Localized (Pure ZH / Pure EN) Sketchbook Approval Mailer

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function buildApprovalEmail(user, env, requestOrigin) {
    const lang = user.preferred_lang === 'en' ? 'en' : 'zh';
    const siteUrl = (env.SITE_URL && env.SITE_URL !== 'http://127.0.0.1:8787')
        ? env.SITE_URL
        : (requestOrigin || 'https://mingboat.com');
    const recipientName = user.real_name || user.username;
    const adminEmail = env.ADMIN_EMAIL || 'mingzhou596903906@gmail.com';

    if (lang === 'en') {
        const senderName = 'MingBoat Sketchbook';
        const subject = '[MingBoat Sketchbook] Your account has been approved';
        const fontStack = "'Kalam', 'Patrick Hand', 'Bradley Hand', 'Segoe Print', 'Chalkboard SE', 'Comic Sans MS', Georgia, serif";
        const monoStack = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

        const text = [
            `Hello ${recipientName},`,
            '',
            'Your registration request for MingBoat Sketchbook has been approved by MingBoat, and your account is now active.',
            '',
            `Username: ${user.username}`,
            `Email: ${user.email}`,
            `Sign in at: ${siteUrl}`,
            '',
            'With your approved account, you can now:',
            '  1. Read online and download all study notes (Markdown & PDF);',
            '  2. Leave comments on Thoughts and Life Sharing;',
            '  3. Submit study-note errata whenever you spot a typo or slip.',
            '',
            'See you in the sketchbook,',
            '— MingBoat'
        ].join('\n');

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&family=Patrick+Hand&display=swap" rel="stylesheet">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&family=Patrick+Hand&display=swap');
</style>
</head>
<body style="margin:0;padding:28px 14px;background-color:#FCF7EE;color:#2B2520;font-family:${fontStack};line-height:1.78;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;margin:0 auto;background-color:#FFFDF8;border:1px solid #C8BEB2;border-radius:4px;box-shadow:6px 6px 0 #F2DFD1;">
    <tr>
      <td style="padding:10px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px dashed #DFD4C6;border-radius:3px;">
          <tr>
            <td style="padding:26px 28px 24px;">
              <div style="font-family:${monoStack};font-size:11px;letter-spacing:0.14em;color:#938679;text-transform:uppercase;margin-bottom:8px;">FOLIO NOTE &middot; ACCOUNT APPROVED</div>
              <h1 style="margin:0 0 14px;font-family:${fontStack};font-size:24px;font-weight:700;color:#2B2520;line-height:1.3;">Welcome to MingBoat Sketchbook</h1>
              <div style="height:2px;width:54px;background-color:#D4654A;margin-bottom:18px;"></div>

              <p style="margin:0 0 12px;font-family:${fontStack};font-size:16px;color:#2B2520;">Hello <strong>${escapeHtml(recipientName)}</strong>,</p>
              <p style="margin:0 0 16px;font-family:${fontStack};font-size:16px;color:#5D534A;">Your registration request has been approved by <strong>MingBoat</strong>. Your sketchbook account is now active and ready to sign in.</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4ECDD;border-left:3px solid #D4654A;border-radius:2px;margin:16px 0 18px;">
                <tr>
                  <td style="padding:13px 16px;font-family:${fontStack};font-size:15px;color:#2B2520;">
                    <div style="margin-bottom:4px;"><strong>Username:</strong> <span style="font-family:${monoStack};font-size:14px;color:#D4654A;">@${escapeHtml(user.username)}</span></div>
                    <div><strong>Email:</strong> <span style="font-family:${monoStack};font-size:13px;color:#5D534A;">${escapeHtml(user.email)}</span></div>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-family:${fontStack};font-size:15px;color:#2B2520;font-weight:700;">What you can do after signing in:</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;font-family:${fontStack};font-size:15px;color:#5D534A;">
                <tr><td style="padding:3px 0;"><span style="color:#5B8C68;font-weight:700;">&#10003;</span>&nbsp;&nbsp;Read online and <strong>download</strong> all study notes (Markdown &amp; PDF)</td></tr>
                <tr><td style="padding:3px 0;"><span style="color:#E09A36;font-weight:700;">&#10003;</span>&nbsp;&nbsp;Leave comments on <strong>Thoughts</strong> and <strong>Life Sharing</strong></td></tr>
                <tr><td style="padding:3px 0;"><span style="color:#D4654A;font-weight:700;">&#10003;</span>&nbsp;&nbsp;Submit errata whenever you spot a typo or derivation slip</td></tr>
              </table>

              <div style="margin:22px 0 20px;">
                <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background-color:#2B2520;color:#FCF7EE;text-decoration:none;padding:11px 22px;border-radius:3px;font-family:${fontStack};font-size:15px;font-weight:700;letter-spacing:0.03em;border:1px solid #2B2520;">Open MingBoat Sketchbook &rarr;</a>
              </div>

              <div style="border-top:1px dashed #D6CBC0;padding-top:14px;margin-top:8px;font-family:${fontStack};font-size:14px;color:#938679;">
                See you in the margins,<br>
                <strong style="color:#5D534A;">&mdash; MingBoat</strong> <span style="font-family:${monoStack};font-size:12px;">(${escapeHtml(adminEmail)})</span>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

        return { lang, senderName, subject, text, html };
    }

    // Pure Chinese ('zh')
    const senderName = '冥舟';
    const subject = '【冥舟】你的账号已通过审批';
    const fontStack = "'Yozai', 'Kalam', 'KaiTi', 'STKaiti', 'Kaiti SC', 'BiauKai', 'DFKai-SB', 'FangSong', 'STFangsong', Georgia, serif";
    const monoStack = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

    const text = [
        `你好，${recipientName}：`,
        '',
        '你在「冥舟」线上草稿本提交的注册申请已由管理员审批通过，账号现已自动生效。',
        '',
        `用户名：${user.username}`,
        `注册邮箱：${user.email}`,
        `主页地址：${siteUrl}`,
        '',
        '现在你可以随时登录主页，使用以下全部功能：',
        '  1. 在线阅读并下载学习笔记（Markdown 与 PDF 原文件）；',
        '  2. 在「随想记录」与「生活分享」下发表评论交流；',
        '  3. 在学习笔记页面随时提交公式或文字勘误。',
        '',
        '欢迎常来看看，',
        '—— 冥舟'
    ].join('\n');

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@chinese-fonts/yozai@3.0.0/dist/Yozai-Regular/result.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@chinese-fonts/yozai@3.0.0/dist/Yozai-Medium/result.css">
<style>
  @import url('https://cdn.jsdelivr.net/npm/@chinese-fonts/yozai@3.0.0/dist/Yozai-Regular/result.css');
  @import url('https://cdn.jsdelivr.net/npm/@chinese-fonts/yozai@3.0.0/dist/Yozai-Medium/result.css');
</style>
</head>
<body style="margin:0;padding:28px 14px;background-color:#FCF7EE;color:#2B2520;font-family:${fontStack};line-height:1.85;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;margin:0 auto;background-color:#FFFDF8;border:1px solid #C8BEB2;border-radius:4px;box-shadow:6px 6px 0 #F2DFD1;">
    <tr>
      <td style="padding:10px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px dashed #DFD4C6;border-radius:3px;">
          <tr>
            <td style="padding:26px 28px 24px;">
              <div style="font-family:${fontStack};font-size:13px;letter-spacing:0.12em;color:#938679;margin-bottom:8px;">冥舟线上草稿本 &middot; 账号通知</div>
              <h1 style="margin:0 0 14px;font-family:${fontStack};font-size:24px;font-weight:700;color:#2B2520;line-height:1.35;">你的账号已审批通过</h1>
              <div style="height:2px;width:54px;background-color:#D4654A;margin-bottom:18px;"></div>

              <p style="margin:0 0 12px;font-family:${fontStack};font-size:17px;color:#2B2520;">你好，<strong>${escapeHtml(recipientName)}</strong>：</p>
              <p style="margin:0 0 16px;font-family:${fontStack};font-size:16px;color:#5D534A;">你在「<strong>冥舟</strong>」线上草稿本提交的注册申请已由管理员审核通过，你的账号现已自动激活，可以随时登录使用。</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4ECDD;border-left:3px solid #D4654A;border-radius:2px;margin:16px 0 18px;">
                <tr>
                  <td style="padding:13px 16px;font-family:${fontStack};font-size:15px;color:#2B2520;">
                    <div style="margin-bottom:4px;"><strong>用户名：</strong><span style="font-family:${monoStack};font-size:14px;color:#D4654A;">@${escapeHtml(user.username)}</span></div>
                    <div><strong>注册邮箱：</strong><span style="font-family:${monoStack};font-size:13px;color:#5D534A;">${escapeHtml(user.email)}</span></div>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-family:${fontStack};font-size:16px;color:#2B2520;font-weight:700;">登录后即可使用：</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;font-family:${fontStack};font-size:15px;color:#5D534A;">
                <tr><td style="padding:3px 0;"><span style="color:#5B8C68;font-weight:700;">&#10003;</span>&nbsp;&nbsp;在线阅读并<strong>下载</strong>全部学习笔记（Markdown 与 PDF 原文件）</td></tr>
                <tr><td style="padding:3px 0;"><span style="color:#E09A36;font-weight:700;">&#10003;</span>&nbsp;&nbsp;在「<strong>随想记录</strong>」与「<strong>生活分享</strong>」下发表评论交流</td></tr>
                <tr><td style="padding:3px 0;"><span style="color:#D4654A;font-weight:700;">&#10003;</span>&nbsp;&nbsp;在学习笔记页面随时提交公式或文字勘误</td></tr>
              </table>

              <div style="margin:22px 0 20px;">
                <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background-color:#2B2520;color:#FCF7EE;text-decoration:none;padding:11px 22px;border-radius:3px;font-family:${fontStack};font-size:16px;font-weight:700;letter-spacing:0.05em;border:1px solid #2B2520;">前往冥舟主页登录 &rarr;</a>
              </div>

              <div style="border-top:1px dashed #D6CBC0;padding-top:14px;margin-top:8px;font-family:${fontStack};font-size:14px;color:#938679;">
                欢迎常来草稿本里坐坐，<br>
                <strong style="color:#5D534A;">&mdash;&mdash; 冥舟</strong> <span style="font-family:${monoStack};font-size:12px;">(${escapeHtml(adminEmail)})</span>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    return { lang, senderName, subject, text, html };
}

export async function sendApprovalNotification(user, env, requestOrigin) {
    const { lang, senderName, subject, text, html } = buildApprovalEmail(user, env, requestOrigin);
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
                    senderName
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
                    ? `Sent via Gmail [${lang}] (remaining daily quota: ${parsed.remainingDailyQuota})`
                    : `Sent via Gmail Apps Script [${lang}]`;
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

    return { id: logId, lang, status, detail, to: user.email, subject };
}
