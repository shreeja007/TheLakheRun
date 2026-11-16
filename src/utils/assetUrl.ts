/**
 * Resolves a public asset path (models, textures, etc.) relative to the current document's base URL.
 * Works seamlessly whether hosted at root ('/') or under an arbitrary subpath ('/some/sub/path/').
 */
export function assetUrl(path: string): string {
  const relative = path.replace(/^\//, '');
  return typeof document !== 'undefined' ? new URL(relative, document.baseURI).href : relative;
}
