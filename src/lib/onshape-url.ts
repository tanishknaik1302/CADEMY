/**
 * Onshape document links. The academy stores links the learner pastes; it does
 * not call the Onshape API and never claims to inspect document contents.
 * A document URL looks like:
 *   https://cad.onshape.com/documents/<documentId>/w/<workspaceId>/e/<elementId>
 * (w = workspace, v = version, m = microversion; enterprise hosts use <company>.onshape.com)
 */
const ONSHAPE_DOC =
  /^https:\/\/((?:[a-z0-9-]+\.)*onshape\.com)\/documents\/([0-9a-f]{24})(?:\/([wvm])\/([0-9a-f]{24}))?(?:\/e\/([0-9a-f]{24}))?(?:[/?#].*)?$/i;

export interface OnshapeLink {
  host: string;
  documentId: string;
  workspaceType?: 'w' | 'v' | 'm';
  workspaceId?: string;
  elementId?: string;
}

export function parseOnshapeUrl(url: string): OnshapeLink | null {
  const m = url.trim().match(ONSHAPE_DOC);
  if (!m) return null;
  return {
    host: m[1]!.toLowerCase(),
    documentId: m[2]!.toLowerCase(),
    workspaceType: m[3] ? (m[3].toLowerCase() as 'w' | 'v' | 'm') : undefined,
    workspaceId: m[4]?.toLowerCase(),
    elementId: m[5]?.toLowerCase(),
  };
}

export function isOnshapeDocumentUrl(url: string): boolean {
  return parseOnshapeUrl(url) !== null;
}

export function isHttpsUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export const ONSHAPE_DOCUMENTS_URL = 'https://cad.onshape.com/documents';
