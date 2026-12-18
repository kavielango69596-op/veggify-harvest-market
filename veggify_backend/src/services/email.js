import { resolveMx } from 'node:dns/promises';
import { env } from '../config/env.js';

/** True unless DNS proves the email's domain cannot receive mail (network errors are given the benefit of the doubt). */
export async function canReceiveMail(email) {
  try {
    return (await resolveMx(email.split('@')[1])).length > 0;
  } catch (err) {
    return !['ENOTFOUND', 'ENODATA'].includes(err.code);
  }
}

/** Sends a transactional email through Brevo. Never throws — email must not break the main flow. */
export async function sendEmail(to, { subject, html }) {
  const { apiKey, senderEmail, senderName } = env.brevo;
  if (!apiKey || !senderEmail || !to?.email) {
    if (!env.isProd) console.warn(`✉ Email skipped (Brevo not configured): ${subject}`);
    return;
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: senderName, email: senderEmail }, to: [{ email: to.email, name: to.name }], subject, htmlContent: html }),
    });
    if (!res.ok) console.error('✉ Brevo error:', res.status, await res.text());
  } catch (err) {
    console.error('✉ Email failed:', err.message);
  }
}
