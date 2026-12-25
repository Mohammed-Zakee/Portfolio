// Vercel build step: shows a public email on the site only if CONTACT_EMAIL is set in the project settings.
import { writeFileSync } from 'node:fs';
const e = (process.env.CONTACT_EMAIL || '').trim();
writeFileSync('contact.js', 'window.CONTACT=' + JSON.stringify(/^[^\s@<>"]+@[^\s@<>"]+$/.test(e) ? e : '') + ';');
