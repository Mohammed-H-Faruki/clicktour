export const RELEASES_API =
  'https://api.github.com/repos/Mohammed-H-Faruki/clicktour/releases/latest';

/** -1, 0 or 1. Accepts "v0.2.0" or "0.2.0"; missing parts count as 0. */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) =>
    v
      .replace(/^v/i, '')
      .split(/[.-]/)
      .slice(0, 3)
      .map((n) => Number.parseInt(n, 10) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

export interface UpdateInfo {
  version: string;
  pageUrl: string;
  zipUrl: string | null;
}

/** Reads GitHub's "latest release" JSON. Only github.com links are trusted. */
export function parseRelease(json: unknown): UpdateInfo | null {
  if (typeof json !== 'object' || json === null) return null;
  const r = json as Record<string, unknown>;
  const fromGitHub = (u: unknown) =>
    typeof u === 'string' && u.startsWith('https://github.com/') ? u : null;
  const version = typeof r.tag_name === 'string' ? r.tag_name.replace(/^v/i, '') : '';
  const pageUrl = fromGitHub(r.html_url);
  if (!version || !pageUrl) return null;
  const assets = Array.isArray(r.assets) ? (r.assets as Record<string, unknown>[]) : [];
  const zip = assets.find((a) => typeof a.name === 'string' && a.name.endsWith('.zip'));
  return { version, pageUrl, zipUrl: fromGitHub(zip?.browser_download_url) };
}
