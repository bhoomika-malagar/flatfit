import { OAuth2Client } from 'google-auth-library';
import { env, isTest } from '../config/env.js';

/**
 * Sends FlatFit's emails. Picks the first option that's configured:
 *
 *  1. Gmail API: sends from FlatFit's own Gmail (GMAIL_* in .env).
 *  2. Brevo: an email service, kept as a backup (BREVO_API_KEY).
 *  3. Neither (local development): prints the email in the terminal.
 *  In tests, emails are kept in `sentEmails` so tests can read the codes.
 *
 * Both real options use HTTPS, not SMTP: free hosts like Render block the SMTP ports
 * (25, 465, 587) to stop spam, so "Gmail + app password" would break once deployed.
 */
export type Email = { to: string; toName?: string; subject: string; text: string; html: string };

export const sentEmails: Email[] = [];

export async function sendEmail(email: Email) {
  if (isTest) {
    sentEmails.push(email);
    return;
  }
  if (gmailConfigured()) return sendWithGmail(email);
  if (env.BREVO_API_KEY && env.MAIL_FROM_EMAIL) return sendWithBrevo(email);
  printToTerminal(email);
}

/* ─────────────── Gmail API ─────────────── */

export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

function gmailConfigured() {
  return !!(
    env.GMAIL_CLIENT_ID &&
    env.GMAIL_CLIENT_SECRET &&
    env.GMAIL_REFRESH_TOKEN &&
    env.MAIL_FROM_EMAIL
  );
}

// One client for the whole app. It swaps the long-lived refresh token for a
// short-lived access token, and quietly gets a new one when that expires.
let gmailClient: OAuth2Client | null = null;
function gmail() {
  if (!gmailClient) {
    gmailClient = new OAuth2Client({
      clientId: env.GMAIL_CLIENT_ID,
      clientSecret: env.GMAIL_CLIENT_SECRET,
    });
    gmailClient.setCredentials({ refresh_token: env.GMAIL_REFRESH_TOKEN });
  }
  return gmailClient;
}

async function sendWithGmail(email: Email) {
  const { token } = await gmail().getAccessToken();
  const raw = Buffer.from(
    buildMimeMessage({ ...email, from: env.MAIL_FROM_EMAIL!, fromName: env.MAIL_FROM_NAME }),
  ).toString('base64url');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    console.error('Gmail API error', res.status, await res.text().catch(() => ''));
    throw new Error('EMAIL_FAILED');
  }
}

/**
 * The Gmail API takes a whole email in the standard text format (MIME):
 * headers, a blank line, then a plain-text and an HTML version of the body.
 * Non-English names and subjects are encoded so every mail app reads them correctly.
 */
export function buildMimeMessage(m: Email & { from: string; fromName: string }) {
  const boundary = `ff_${Math.random().toString(36).slice(2)}`;
  const lines = [
    `From: ${address(m.fromName, m.from)}`,
    `To: ${address(m.toName, m.to)}`,
    `Subject: ${encodeWord(m.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(Buffer.from(m.text).toString('base64')),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(Buffer.from(m.html).toString('base64')),
    `--${boundary}--`,
    '',
  ];
  return lines.join('\r\n');
}

/** "Riya Sharma" <riya@example.com>, with line breaks stripped so no one can inject headers */
function address(name: string | undefined, email: string) {
  const clean = (s: string) => s.replace(/[\r\n]/g, '');
  if (!name) return clean(email);
  const encoded = encodeWord(clean(name));
  // Plain names go in quotes, so a comma in "Sharma, Riya" isn't read as two addresses
  const display = encoded.startsWith('=?') ? encoded : `"${encoded.replace(/["\\]/g, '')}"`;
  return `${display} <${clean(email)}>`;
}

/** Plain ASCII stays as it is; anything else becomes =?UTF-8?B?...?= */
function encodeWord(s: string) {
  const clean = s.replace(/[\r\n]/g, ' ');
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean).toString('base64')}?=`;
}

const wrap = (b64: string) => b64.replace(/.{1,76}/g, (l) => `${l}\r\n`).trimEnd();

/* ─────────────── Brevo (backup) ─────────────── */

async function sendWithBrevo(email: Email) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY!,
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

/* ─────────────── Local development ─────────────── */

function printToTerminal(email: Email) {
  console.log(
    `\n┌─ EMAIL (not sent: set up GMAIL_* in server/.env to send for real) ─\n` +
      `│ To:      ${email.to}\n│ Subject: ${email.subject}\n│\n` +
      email.text
        .split('\n')
        .map((l) => `│ ${l}`)
        .join('\n') +
      `\n└────────────────────────────────────────────────────────────────\n`,
  );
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
