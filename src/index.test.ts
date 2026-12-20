import { describe, expect, it } from 'vitest';
import oneScale from './index.js';

function asset(scales: number[], withHashes = true) {
  return {
    __packager_asset: true,
    name: 'icon',
    type: 'png',
    hash: 'whole',
    httpServerLocation: '/assets/images',
    fileSystemLocation: '/project/images',
    width: 24,
    height: 24,
    scales,
    files: scales.map((s) => `/project/images/icon${s === 1 ? '' : `@${s}x`}.png`),
    ...(withHashes ? { fileHashes: scales.map((s) => `hash${s}`) } : {}),
  };
}

describe('metro-one-scale', () => {
  it('leaves an image with one scale alone', () => {
    const a = asset([1]);
    expect(oneScale(a)).toBe(a);
  });

  it('keeps only the largest of several scales, with its file and hash', () => {
    const out = oneScale(asset([1, 2, 3, 4]));
    expect(out.scales).toEqual([4]);
    expect(out.files).toEqual(['/project/images/icon@4x.png']);
    expect(out.fileHashes).toEqual(['hash4']);
  });

  it('keeps every other field as it was', () => {
    const a = asset([1, 2]);
    const out = oneScale(a);
    expect({ ...out, scales: a.scales, files: a.files, fileHashes: a.fileHashes }).toEqual(a);
  });

  it('does not change the asset it was given', () => {
    const a = asset([1, 2, 3]);
    const copy = JSON.parse(JSON.stringify(a));
    oneScale(a);
    expect(a).toEqual(copy);
  });

  it('finds the largest scale whatever the order', () => {
    const out = oneScale(asset([3, 1, 2]));
    expect(out.scales).toEqual([3]);
    expect(out.files).toEqual(['/project/images/icon@3x.png']);
    expect(out.fileHashes).toEqual(['hash3']);
  });

  it('adds no file hashes when the asset has none', () => {
    const out = oneScale(asset([1, 2], false));
    expect(out.files).toEqual(['/project/images/icon@2x.png']);
    expect('fileHashes' in out).toBe(false);
  });

  it('leaves a record without scales alone', () => {
    const a = { files: ['/project/data.bin'] } as unknown as Parameters<typeof oneScale>[0];
    expect(oneScale(a)).toBe(a);
  });
});

describe('withOptions', () => {
  it('keeps the largest scale up to maxScale', () => {
    const plugin = oneScale.withOptions({ maxScale: 3 });
    const out = plugin(asset([1, 2, 3, 4]));
    expect(out.scales).toEqual([3]);
    expect(out.files).toEqual(['/project/images/icon@3x.png']);
    expect(out.fileHashes).toEqual(['hash3']);
  });

  it('keeps a scale between the given ones', () => {
    const out = oneScale.withOptions({ maxScale: 2.5 })(asset([1, 1.5, 2, 3]));
    expect(out.scales).toEqual([2]);
  });

  it('keeps the smallest scale when every one is above maxScale', () => {
    const out = oneScale.withOptions({ maxScale: 1 })(asset([2, 3]));
    expect(out.scales).toEqual([2]);
    expect(out.fileHashes).toEqual(['hash2']);
  });

  it('leaves assets that include rejects alone', () => {
    const plugin = oneScale.withOptions({ include: (a) => a.httpServerLocation !== '/assets/images' });
    const a = asset([1, 2, 3]);
    expect(plugin(a)).toBe(a);
    const other = { ...asset([1, 2]), httpServerLocation: '/assets/icons' };
    expect(plugin(other).scales).toEqual([2]);
  });

  it('works as the default plugin with no options', () => {
    expect(oneScale.withOptions()(asset([1, 2, 3])).scales).toEqual([3]);
  });

  it('refuses a maxScale that is not positive', () => {
    expect(() => oneScale.withOptions({ maxScale: 0 })).toThrow(RangeError);
    expect(() => oneScale.withOptions({ maxScale: Number.NaN })).toThrow(RangeError);
  });
});
