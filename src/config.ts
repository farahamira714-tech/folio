/**
 * Site settings — change them here, in one place.
 * Everything else (share images, share texts, page tags, sitemap.xml, robots.txt) reads from this file.
 */

/** The site's public address: https://…, with no slash at the end. */
export const SITE_URL = 'https://folio-mu-mauve.vercel.app';

/**
 * Google Search Console verification code.
 * Search Console gives you a tag like <meta name="google-site-verification" content="AbC123…" />.
 * Paste only the part inside content="…" between the quotes below, then commit and push.
 */
export const GOOGLE_SITE_VERIFICATION = '1N11u2Wr840PZFqaAi3kSqvNYXCYkmwCxRdqUQdkyEg';

export const SITE_NAME = 'Folio';

/** The address without https://, for small printed credits */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Shared by the Year Issue Share button */
export const YEAR_SHARE_TEXT = `My study year on Folio ✦ ${SITE_URL}`;

/** Shared by every "Share Folio with a friend" button */
export const INVITE_TEXT = 'A calm, editorial study planner. Free, no account needed.';
