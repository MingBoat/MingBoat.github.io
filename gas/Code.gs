/**
 * MingBoat Sketchbook — Google Apps Script Gmail Approval Mailer
 *
 * Deployment steps (under mingzhou596903906@gmail.com):
 * 1. Visit https://script.google.com/ and create a New Project named "MingBoat Mailer".
 * 2. Paste this entire file into Code.gs.
 * 3. Go to Project Settings -> Script Properties -> Add script property:
 *      Property: MAIL_SECRET
 *      Value:    <same value as GAS_MAIL_SECRET in Cloudflare Secrets / .dev.vars>
 * 4. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me (mingzhou596903906@gmail.com)
 *      - Who has access: Anyone
 * 5. Authorize Gmail sending permission when prompted, and copy the Web app URL
 *    (https://script.google.com/macros/s/.../exec) into Cloudflare Secret `GAS_MAIL_WEBHOOK_URL`.
 */

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);

    var expectedSecret = PropertiesService.getScriptProperties().getProperty('MAIL_SECRET') || '';
    if (!expectedSecret || !payload.secret || payload.secret !== expectedSecret) {
      return jsonOutput({ ok: false, error: 'Unauthorized' });
    }

    var to = String(payload.to || '').trim();
    var subject = String(payload.subject || 'MingBoat Sketchbook — Registration Approved').trim();
    var textBody = String(payload.text || '').trim();
    var htmlBody = String(payload.html || '').trim();
    var senderName = String(payload.senderName || '冥舟 | MingBoat').trim();

    if (!to || to.indexOf('@') === -1) {
      return jsonOutput({ ok: false, error: 'Invalid recipient email' });
    }

    var options = {
      name: senderName
    };
    if (htmlBody) {
      options.htmlBody = htmlBody;
    }

    MailApp.sendEmail(to, subject, textBody || 'Your account has been approved.', options);

    return jsonOutput({
      ok: true,
      sentAt: new Date().toISOString(),
      remainingDailyQuota: MailApp.getRemainingDailyQuota()
    });
  } catch (err) {
    return jsonOutput({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

function doGet() {
  return jsonOutput({
    ok: true,
    service: 'MingBoat Gmail Mailer (POST required)'
  });
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
