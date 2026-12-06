/**
 * The person who runs the site, shown in the legal pages. Set CONTACT_EMAIL and SITE_OWNER in the
 * environment; the address is not kept in the source. Without CONTACT_EMAIL the pages point to
 * "Report a problem" instead. Server-side only.
 */
export const SITE_OWNER_DEFAULT = 'the CADEMY team';

export function contactEmail(): string | null {
  return process.env.CONTACT_EMAIL?.trim() || null;
}

export function siteOwner(): string {
  return process.env.SITE_OWNER?.trim() || SITE_OWNER_DEFAULT;
}
