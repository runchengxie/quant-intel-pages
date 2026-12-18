import { test } from 'node:test';
import assert from 'node:assert/strict';

function fakeSvg(height = '600') {
  return {
    getAttribute: (key: 'width' | 'height') => ({ width: '960', height })[key],
    cloneNode: () => ({ style: { setProperty() {} } }),
  } as unknown as SVGSVGElement;
}

test('PNG export rasterizes the displayed SVG at 2x and releases object URLs', async () => {
  const { downloadMarketChartPng } = await import('../../src/lib/market-chart-download.ts');
  const previous = {
    Image: globalThis.Image,
    XMLSerializer: globalThis.XMLSerializer,
    document: globalThis.document,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
    setTimeout: globalThis.setTimeout,
    getComputedStyle: globalThis.getComputedStyle,
  };
  const revoked: string[] = [];
  const clicked: unknown[][] = [];
  let pngBytes: BlobPart = 'png';
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      scale: (...args: unknown[]) => clicked.push(['scale', ...args]),
      drawImage: (...args: unknown[]) => clicked.push(['draw', ...args]),
    }),
    toBlob: (callback: (blob: Blob) => void, type: string) => callback(new Blob([pngBytes], { type })),
  };
  try {
    Object.assign(globalThis, {
      XMLSerializer: class {
        serializeToString() {
          return '<svg width="960" height="600"/>';
        }
      },
    });
    Object.assign(globalThis, { getComputedStyle: () => ({ getPropertyValue: () => '' }) });
    Object.assign(globalThis, {
      Image: class {
        currentSrc = '';
        onload!: () => void;
        onerror!: () => void;
        set src(value: string) {
          this.currentSrc = value;
          queueMicrotask(() => this.onload());
        }
      },
    });
    Object.assign(globalThis, {
      document: {
        body: { append: (node: unknown) => clicked.push(['append', node]) },
        createElement: (tag: string) =>
          tag === 'canvas'
            ? canvas
            : {
                download: '',
                click(this: { download: string }) {
                  clicked.push(['click', this.download]);
                },
                remove() {},
              },
      },
    });
    Object.assign(URL, { createObjectURL: (blob: Blob) => `blob:test-${blob.type}` });
    URL.revokeObjectURL = (url) => revoked.push(url);
    Object.assign(globalThis, { setTimeout: (callback: () => void) => callback() });
    await downloadMarketChartPng(fakeSvg(), '2026-09-25');
    assert.equal(canvas.width, 1920);
    assert.equal(canvas.height, 1200);
    assert.ok(clicked.some((row) => row[0] === 'draw'));
    assert.ok(clicked.some((row) => row[0] === 'scale' && row[1] === 2 && row[2] === 2));
    assert.ok(clicked.some((row) => row[0] === 'click' && row[1] === '2026-09-25-market-daily-report.png'));
    await downloadMarketChartPng(fakeSvg('6000'), '2026-09-25', 'asia-daily');
    assert.ok(clicked.some((row) => row[0] === 'click' && row[1] === '2026-09-25-asia-daily-report.png'));
    assert.ok(canvas.height <= 8192);
    assert.ok(canvas.width * canvas.height <= 12_000_000);
    await downloadMarketChartPng(fakeSvg(), '2026-09-25', 'asia-daily', 'money-flow');
    assert.ok(
      clicked.some((row) => row[0] === 'click' && row[1] === '2026-09-25-asia-daily-money-flow-report.png'),
    );
    pngBytes = new Uint8Array(10_000_000 + 1);
    await assert.rejects(downloadMarketChartPng(fakeSvg(), '2026-09-25', 'asia-daily'), /PNG.*budget/);
    assert.deepEqual(revoked, [
      'blob:test-image/png',
      'blob:test-image/svg+xml;charset=utf-8',
      'blob:test-image/png',
      'blob:test-image/svg+xml;charset=utf-8',
      'blob:test-image/png',
      'blob:test-image/svg+xml;charset=utf-8',
      'blob:test-image/svg+xml;charset=utf-8',
    ]);
  } finally {
    globalThis.Image = previous.Image;
    globalThis.XMLSerializer = previous.XMLSerializer;
    globalThis.document = previous.document;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
    globalThis.setTimeout = previous.setTimeout;
    globalThis.getComputedStyle = previous.getComputedStyle;
  }
});

test('PNG export removes the download link and releases URLs if the browser blocks the click', async () => {
  const { downloadMarketChartPng } = await import('../../src/lib/market-chart-download.ts');
  const previous = {
    Image: globalThis.Image,
    XMLSerializer: globalThis.XMLSerializer,
    document: globalThis.document,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
    setTimeout: globalThis.setTimeout,
    getComputedStyle: globalThis.getComputedStyle,
  };
  const revoked: string[] = [];
  let removed = false;
  try {
    Object.assign(globalThis, {
      XMLSerializer: class {
        serializeToString() {
          return '<svg width="960" height="600"/>';
        }
      },
    });
    Object.assign(globalThis, { getComputedStyle: () => ({ getPropertyValue: () => '' }) });
    Object.assign(globalThis, {
      Image: class {
        currentSrc = '';
        onload!: () => void;
        onerror!: () => void;
        set src(value: string) {
          this.currentSrc = value;
          queueMicrotask(() => this.onload());
        }
      },
    });
    Object.assign(globalThis, {
      document: {
        body: { append() {} },
        createElement: (tag: string) =>
          tag === 'canvas'
            ? {
                getContext: () => ({ scale() {}, drawImage() {} }),
                toBlob: (callback: (blob: Blob) => void) =>
                  callback(new Blob(['png'], { type: 'image/png' })),
              }
            : {
                click() {
                  throw new Error('download blocked');
                },
                remove() {
                  removed = true;
                },
              },
      },
    });
    Object.assign(URL, { createObjectURL: (blob: Blob) => `blob:test-${blob.type}` });
    URL.revokeObjectURL = (url) => revoked.push(url);
    Object.assign(globalThis, { setTimeout: (callback: () => void) => callback() });
    await assert.rejects(downloadMarketChartPng(fakeSvg(), '2026-09-25'), /download blocked/);
    assert.equal(removed, true);
    assert.deepEqual(revoked, ['blob:test-image/png', 'blob:test-image/svg+xml;charset=utf-8']);
  } finally {
    globalThis.Image = previous.Image;
    globalThis.XMLSerializer = previous.XMLSerializer;
    globalThis.document = previous.document;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
    globalThis.setTimeout = previous.setTimeout;
    globalThis.getComputedStyle = previous.getComputedStyle;
  }
});

test('PNG export serializes the active dark theme on a clone and keeps blank values on SVG fallbacks', async () => {
  const { downloadMarketChartPng } = await import('../../src/lib/market-chart-download.ts');
  const previous = {
    Image: globalThis.Image,
    XMLSerializer: globalThis.XMLSerializer,
    document: globalThis.document,
    getComputedStyle: globalThis.getComputedStyle,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
    setTimeout: globalThis.setTimeout,
  };
  const originalStyle = new Map([['--report-bg', '#original']]);
  const cloneStyle = new Map();
  let cloned = false;
  const svg = {
    getAttribute: (key: 'width' | 'height') => ({ width: '960', height: '600' })[key],
    style: { getPropertyValue: (name: string) => originalStyle.get(name) ?? '' },
    cloneNode(deep: boolean) {
      assert.equal(deep, true);
      cloned = true;
      return { style: { setProperty: (name: string, value: string) => cloneStyle.set(name, value) } };
    },
  };
  const blobs: Blob[] = [];
  try {
    Object.assign(globalThis, {
      getComputedStyle: (target: unknown) => {
        assert.equal(target, svg);
        return {
          getPropertyValue: (name: string) =>
            (
              ({
                '--report-bg': ' #1b2128 ',
                '--report-ink': ' #e8edf2 ',
                '--report-muted': ' #9aa4ae ',
                '--report-track': '  ',
                '--report-line': '',
              }) as Record<string, string>
            )[name] ?? '',
        };
      },
    });
    Object.assign(globalThis, {
      XMLSerializer: class {
        serializeToString(target: unknown) {
          const style = target === svg ? originalStyle : cloneStyle;
          const inline = [...style].map(([name, value]) => `${name}:${value}`).join(';');
          return `<svg style="${inline}"><rect fill="var(--report-bg, #fff9f2)"/><text fill="var(--report-ink, #29251f)"/></svg>`;
        }
      },
    });
    Object.assign(globalThis, {
      Image: class {
        currentSrc = '';
        onload!: () => void;
        onerror!: () => void;
        set src(value: string) {
          queueMicrotask(() => this.onload());
        }
      },
    });
    Object.assign(globalThis, {
      document: {
        body: { append() {} },
        createElement: (tag: string) =>
          tag === 'canvas'
            ? {
                getContext: () => ({ scale() {}, drawImage() {} }),
                toBlob: (callback: (blob: Blob) => void) =>
                  callback(new Blob(['png'], { type: 'image/png' })),
              }
            : { click() {}, remove() {} },
      },
    });
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob);
        return `blob:test-${blobs.length}`;
      },
    });
    URL.revokeObjectURL = () => {};
    Object.assign(globalThis, { setTimeout: (callback: () => void) => callback() });
    await downloadMarketChartPng(svg as unknown as SVGSVGElement, '2026-09-25');
    const markup = await blobs[0].text();
    assert.match(markup, /--report-bg:#1b2128/);
    assert.match(markup, /--report-ink:#e8edf2/);
    assert.match(markup, /--report-muted:#9aa4ae/);
    assert.doesNotMatch(markup, /--report-track:/);
    assert.doesNotMatch(markup, /--report-line:/);
    assert.match(markup, /var\(--report-bg, #fff9f2\)/);
    assert.equal(svg.style.getPropertyValue('--report-bg'), '#original');
    assert.equal(originalStyle.size, 1);
    assert.equal(cloned, true);
    cloneStyle.clear();
    originalStyle.clear();
    Object.assign(globalThis, { getComputedStyle: undefined });
    await downloadMarketChartPng(svg as unknown as SVGSVGElement, '2026-09-25');
    const fallbackMarkup = await blobs[2].text();
    assert.doesNotMatch(fallbackMarkup, /--report-bg:/);
    assert.match(fallbackMarkup, /var\(--report-bg, #fff9f2\)/);
    assert.match(fallbackMarkup, /var\(--report-ink, #29251f\)/);
  } finally {
    globalThis.Image = previous.Image;
    globalThis.XMLSerializer = previous.XMLSerializer;
    globalThis.document = previous.document;
    globalThis.getComputedStyle = previous.getComputedStyle;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
    globalThis.setTimeout = previous.setTimeout;
  }
});

test('PNG export releases its source URL when the cloned image fails to load', async () => {
  const { downloadMarketChartPng } = await import('../../src/lib/market-chart-download.ts');
  const previous = {
    Image: globalThis.Image,
    XMLSerializer: globalThis.XMLSerializer,
    getComputedStyle: globalThis.getComputedStyle,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
  };
  const revoked: string[] = [];
  try {
    Object.assign(globalThis, { getComputedStyle: () => ({ getPropertyValue: () => '#1b2128' }) });
    Object.assign(globalThis, {
      XMLSerializer: class {
        serializeToString() {
          return '<svg/>';
        }
      },
    });
    Object.assign(globalThis, {
      Image: class {
        currentSrc = '';
        onload!: () => void;
        onerror!: () => void;
        set src(value: string) {
          queueMicrotask(() => this.onerror());
        }
      },
    });
    Object.assign(URL, { createObjectURL: () => 'blob:source' });
    URL.revokeObjectURL = (url) => revoked.push(url);
    await assert.rejects(downloadMarketChartPng(fakeSvg(), '2026-09-25'), /图表图片加载失败/);
    assert.deepEqual(revoked, ['blob:source']);
  } finally {
    globalThis.Image = previous.Image;
    globalThis.XMLSerializer = previous.XMLSerializer;
    globalThis.getComputedStyle = previous.getComputedStyle;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
  }
});
