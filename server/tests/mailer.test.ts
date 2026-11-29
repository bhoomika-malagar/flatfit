import { describe, expect, it } from 'vitest';
import { buildMimeMessage, codeEmail } from '../src/lib/mailer.js';

const base = {
  from: 'flatfit.app@gmail.com',
  fromName: 'FlatFit',
  to: 'riya@example.com',
  toName: 'Riya',
  ...codeEmail('Riya', 'VERIFY_EMAIL', '482913'),
};

const decodeParts = (raw: string) =>
  [...raw.matchAll(/base64\r\n\r\n([\s\S]*?)\r\n--/g)].map((m) =>
    Buffer.from(m[1]!.replace(/\r\n/g, ''), 'base64').toString('utf8'),
  );

describe('Gmail message format', () => {
  it('has the sender, recipient and subject headers', () => {
    const raw = buildMimeMessage(base);
    expect(raw).toContain('From: "FlatFit" <flatfit.app@gmail.com>');
    expect(raw).toContain('To: "Riya" <riya@example.com>');
    expect(raw).toContain('Subject: 482913 is your FlatFit code');
  });

  it('includes a plain-text and an HTML version, both with the code', () => {
    const [text, html] = decodeParts(buildMimeMessage(base));
    expect(text).toContain('482913');
    expect(html).toContain('<div');
    expect(html).toContain('482913');
  });

  it('encodes names that aren’t plain English', () => {
    const raw = buildMimeMessage({ ...base, toName: 'प्रिया' });
    expect(raw).toMatch(/To: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?= <riya@example.com>/);
    const encoded = /To: =\?UTF-8\?B\?(.+?)\?=/.exec(raw)![1]!;
    expect(Buffer.from(encoded, 'base64').toString('utf8')).toBe('प्रिया');
  });

  it('strips line breaks from names, so no one can add their own headers', () => {
    const raw = buildMimeMessage({ ...base, toName: 'Riya\r\nBcc: everyone@example.com' });
    expect(raw).not.toMatch(/^Bcc:/m);
  });
});
