/** The person who runs the site, shown in the legal pages. CONTACT_EMAIL / SITE_OWNER override the defaults. Server-side only. */
export const SITE_OWNER_DEFAULT = 'Tanishk Naik';
export const CONTACT_EMAIL_DEFAULT = 'you@example.com';

export function contactEmail(): string {
  return process.env.CONTACT_EMAIL?.trim() || CONTACT_EMAIL_DEFAULT;
}

export function siteOwner(): string {
  return process.env.SITE_OWNER?.trim() || SITE_OWNER_DEFAULT;
}
