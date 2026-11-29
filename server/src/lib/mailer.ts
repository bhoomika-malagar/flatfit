import { env, isTest } from '../config/env.js';

/**
 * Sends email through Brevo's HTTP API (https://developers.brevo.com).
 * HTTP instead of SMTP because many free hosts block outgoing SMTP ports.
 *
 *  - With BREVO_API_KEY + MAIL_FROM_EMAIL: really sends.
 *  - Without them (local development): prints the email in the terminal.
 *  - In tests: keeps it in `sentEmails` so tests can read the code.
 */
export type Email = { to: string; toName?: string; subject: string; text: string; html: string };

export const sentEmails: Email[] = [];

export async function sendEmail(email: Email) {
  if (isTest) {
    sentEmails.push(email);
    return;
  }

  if (!env.BREVO_API_KEY || !env.MAIL_FROM_EMAIL) {
    console.log(
      `\n┌─ EMAIL (not sent: add BREVO_API_KEY to server/.env) ─────────\n` +
        `│ To:      ${email.to}\n│ Subject: ${email.subject}\n│\n` +
        email.text
          .split('\n')
          .map((l) => `│ ${l}`)
          .join('\n') +
        `\n└──────────────────────────────────────────────────────────────\n`,
    );
    return;
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: env.MAIL_FROM_EMAIL, name: env.MAIL_FROM_NAME },
      to: [{ email: email.to, name: email.toName }],
      subject: email.subject,
      textContent: email.text,
      htmlContent: email.html,
    }),
  });
  if (!res.ok) {
    // Log the details for us, but don't leak them to the user
    console.error('Brevo error', res.status, await res.text().catch(() => ''));
    throw new Error('EMAIL_FAILED');
  }
}

/** The one email template FlatFit sends: a short message with a big code. */
export function codeEmail(name: string, purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD', code: string) {
  const intro =
    purpose === 'VERIFY_EMAIL'
      ? 'Use this code to confirm your email and finish signing up:'
      : 'Use this code to set a new password:';
  const subject =
    purpose === 'VERIFY_EMAIL'
      ? `${code} is your FlatFit code`
      : `${code} is your FlatFit password reset code`;
  const text = `Hi ${name},\n\n${intro}\n\n${code}\n\nIt expires in 10 minutes. If you didn't ask for this, ignore this email.\n\nFlatFit`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;background:#f1ece1;border:2px solid #22201c;border-radius:20px;color:#22201c">
    <p style="font-size:22px;font-family:Georgia,serif;margin:0 0 16px">FlatFit</p>
    <p>Hi ${escapeHtml(name)},</p>
    <p>${intro}</p>
    <p style="font-size:36px;letter-spacing:8px;font-weight:bold;background:#fff;border:2px solid #22201c;border-radius:12px;padding:12px;text-align:center">${code}</p>
    <p style="color:#5b554c;font-size:14px">It expires in 10 minutes. If you didn't ask for this, ignore this email. FlatFit will never ask you for this code.</p>
  </div>`;
  return { subject, text, html };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
