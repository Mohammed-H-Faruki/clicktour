import { describe, expect, it } from 'vitest';
import { compareVersions, parseRelease } from '../src/core/updates';

describe('compareVersions', () => {
  it('compares semantic versions numerically', () => {
    expect(compareVersions('0.2.0', '0.1.1')).toBe(1);
    expect(compareVersions('v0.1.10', '0.1.9')).toBe(1);
    expect(compareVersions('0.1.1', 'v0.1.1')).toBe(0);
    expect(compareVersions('1.0', '1.0.1')).toBe(-1);
  });
});

describe('parseRelease', () => {
  const release = {
    tag_name: 'v0.2.0',
    html_url: 'https://github.com/Mohammed-H-Faruki/clicktour/releases/tag/v0.2.0',
    assets: [
      { name: 'notes.txt', browser_download_url: 'https://github.com/x/notes.txt' },
      {
        name: 'clicktour-v0.2.0.zip',
        browser_download_url: 'https://github.com/x/clicktour-v0.2.0.zip',
      },
    ],
  };

  it('reads the version, page and zip', () => {
    expect(parseRelease(release)).toEqual({
      version: '0.2.0',
      pageUrl: release.html_url,
      zipUrl: 'https://github.com/x/clicktour-v0.2.0.zip',
    });
  });

  it('ignores links outside github.com and broken responses', () => {
    expect(parseRelease({ ...release, html_url: 'https://evil.test/x' })).toBeNull();
    const evilZip = {
      ...release,
      assets: [{ name: 'a.zip', browser_download_url: 'https://evil.test/a.zip' }],
    };
    expect(parseRelease(evilZip)?.zipUrl).toBeNull();
    expect(parseRelease({ message: 'API rate limit exceeded' })).toBeNull();
    expect(parseRelease(null)).toBeNull();
  });
});
