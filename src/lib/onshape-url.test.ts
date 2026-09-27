import { describe, expect, it } from 'vitest';
import { isHttpsUrl, isOnshapeDocumentUrl, parseOnshapeUrl } from './onshape-url';

const ID = '0123456789abcdef01234567';

describe('parseOnshapeUrl', () => {
  it('reads document, workspace and element ids', () => {
    expect(parseOnshapeUrl(`https://cad.onshape.com/documents/${ID}/w/${ID}/e/${ID}`)).toEqual({
      host: 'cad.onshape.com',
      documentId: ID,
      workspaceType: 'w',
      workspaceId: ID,
      elementId: ID,
    });
  });

  it('accepts versions, enterprise hosts and upper-case ids', () => {
    expect(parseOnshapeUrl(`https://acme.onshape.com/documents/${ID.toUpperCase()}/v/${ID}`)).toMatchObject({ host: 'acme.onshape.com', documentId: ID, workspaceType: 'v' });
    expect(isOnshapeDocumentUrl(`https://cad.onshape.com/documents/${ID}`)).toBe(true);
  });

  it('rejects look-alike hosts, plain http and malformed ids', () => {
    expect(isOnshapeDocumentUrl(`https://onshape.com.evil.io/documents/${ID}`)).toBe(false);
    expect(isOnshapeDocumentUrl(`https://evilonshape.com/documents/${ID}`)).toBe(false);
    expect(isOnshapeDocumentUrl(`http://cad.onshape.com/documents/${ID}`)).toBe(false);
    expect(isOnshapeDocumentUrl('https://cad.onshape.com/documents/abc')).toBe(false);
  });
});

describe('isHttpsUrl', () => {
  it('accepts only https URLs', () => {
    expect(isHttpsUrl('https://example.com')).toBe(true);
    expect(isHttpsUrl('ftp://example.com')).toBe(false);
    expect(isHttpsUrl('not a url')).toBe(false);
  });
});
