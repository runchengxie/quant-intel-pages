import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as vm from 'node:vm';
import * as ts from 'typescript';
const header = readFileSync('src/components/SiteHeader.astro', 'utf8');
const bootstrap = readFileSync('src/components/ThemeInit.astro', 'utf8').match(
  /<script is:inline>([\s\S]*?)<\/script>/,
)![1];
const initial = header.match(/<script is:inline>([\s\S]*?)<\/script>/)![1];
const controller = header.match(/<script>([\s\S]*?)<\/script>/)![1];
for (const denied of [false, true])
  for (const systemDark of [false, true]) {
    test(`shared theme restores, toggles and follows system (storage denied=${denied}, system dark=${systemDark})`, () => {
      let stored: string | null = null;
      const root = { dataset: {} as { theme?: string } };
      const attrs: Record<string, string> = {};
      const events: Record<string, () => void> = {};
      const mediaEvents: Record<string, () => void> = {};
      const button = {
        dataset: { lightLabel: 'Switch to light mode', darkLabel: 'Switch to dark mode' },
        setAttribute: (k: string, v: string) => (attrs[k] = v),
        addEventListener: (k: string, v: () => void) => (events[k] = v),
      };
      const media = {
        matches: systemDark,
        addEventListener: (k: string, v: () => void) => (mediaEvents[k] = v),
      };
      const context = {
        document: {
          documentElement: root,
          querySelector: (q: string) => (q === '#theme-toggle' ? button : null),
        },
        localStorage: {
          getItem: () => {
            if (denied) throw Error('denied');
            return stored;
          },
          setItem: (_: string, v: string) => {
            if (denied) throw Error('denied');
            stored = v;
          },
        },
        matchMedia: () => media,
        window: { matchMedia: () => media, addEventListener: () => {} },
        location: { hash: '' },
      };
      const run = (code: string) =>
        vm.runInNewContext(ts.transpileModule(`(() => {${code}})()`, {}).outputText, context);
      run(bootstrap);
      assert.equal(root.dataset.theme, systemDark ? 'dark' : 'light');
      run(initial);
      assert.equal(attrs['aria-pressed'], String(systemDark));
      run(controller);
      events.click();
      assert.equal(root.dataset.theme, systemDark ? 'light' : 'dark');
      assert.equal(attrs['aria-label'], systemDark ? 'Switch to dark mode' : 'Switch to light mode');
      events.click();
      assert.equal(root.dataset.theme, systemDark ? 'dark' : 'light');
      media.matches = !systemDark;
      mediaEvents.change();
      assert.equal(root.dataset.theme, (denied ? !systemDark : systemDark) ? 'dark' : 'light');
      if (!denied) {
        stored = 'invalid';
        mediaEvents.change();
        assert.equal(root.dataset.theme, !systemDark ? 'dark' : 'light');
        stored = 'dark';
        run(bootstrap);
        run(initial);
        run(controller);
        assert.equal(root.dataset.theme, 'dark');
        assert.equal(attrs['aria-pressed'], 'true');
        events.click();
        assert.equal(stored, 'light');
      }
    });
  }
