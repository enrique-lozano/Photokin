import { defineLoader } from 'vitepress';

export interface ReleaseData {
  version: string | null;
  windows: string | null;
  macos: string | null;
}

// Resolved at build time so the download buttons are direct links from the first paint.
// The deploy workflow rebuilds the site whenever a release is published.
export default defineLoader({
  async load(): Promise<ReleaseData> {
    const empty = { version: null, windows: null, macos: null };
    try {
      const token = process.env.GITHUB_TOKEN;
      const res = await fetch('https://api.github.com/repos/enrique-lozano/Photokin/releases/latest', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return empty;
      const release = await res.json();
      const find = (re: RegExp): string | null =>
        release.assets?.find((a: { name: string }) => re.test(a.name))?.browser_download_url ?? null;
      return {
        version: release.tag_name ?? null,
        windows: find(/\.exe$/i),
        macos: find(/\.dmg$/i),
      };
    } catch {
      return empty;
    }
  },
});
