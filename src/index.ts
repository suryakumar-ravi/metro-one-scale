/**
 * A Metro asset plugin that bundles one density of each image.
 *
 * An image that comes at several densities (`icon.png`, `icon@2x.png`,
 * `icon@3x.png`, ...) is normally bundled at every one of them. This plugin
 * keeps only the sharpest, so each such image ships as a single file. React
 * Native draws it scaled down on screens with fewer pixels.
 *
 * Metro loads an asset plugin with `require()` and calls what it returns, so
 * the module itself is the plugin. Its `withOptions` makes a plugin with other
 * settings.
 */

/** Picks the index of the scale to keep. */
function pickIndex(scales: readonly number[], maxScale: number): number {
  let best = -1;
  for (let i = 0; i < scales.length; i++) {
    const s = scales[i];
    if (s <= maxScale && (best < 0 || s > scales[best])) best = i;
  }
  if (best >= 0) return best;
  // Every scale is above the limit: keep the smallest.
  let smallest = 0;
  for (let i = 1; i < scales.length; i++) if (scales[i] < scales[smallest]) smallest = i;
  return smallest;
}

function reduce<T extends oneScale.AssetData>(asset: T, maxScale: number, include?: (asset: oneScale.AssetData) => boolean): T {
  if (!Array.isArray(asset.scales) || asset.scales.length < 2) return asset;
  if (include && !include(asset)) return asset;
  const i = pickIndex(asset.scales, maxScale);
  const out: T = { ...asset, scales: [asset.scales[i]], files: [asset.files[i]] };
  if (Array.isArray(asset.fileHashes)) out.fileHashes = [asset.fileHashes[i]];
  return out;
}

/** The plugin with default options: keeps the sharpest scale of every image. */
function oneScale<T extends oneScale.AssetData>(asset: T): T {
  return reduce(asset, Infinity);
}

namespace oneScale {
  /** The part of Metro's asset record that the plugin reads and changes. */
  export interface AssetData {
    /** Densities found for the image, e.g. `[1, 2, 3]`. */
    scales: number[];
    /** One absolute file path per scale, in the same order. */
    files: string[];
    /** One hash per file, in the same order, when an earlier plugin added them. */
    fileHashes?: string[];
    [key: string]: unknown;
  }

  export interface Options {
    /**
     * The largest scale to keep. The plugin keeps the largest scale that is
     * not above it, or the smallest scale when every one is above it.
     * Default: no limit, so the sharpest scale is kept.
     */
    maxScale?: number;
    /** Return false for an asset that should keep all of its scales. Default: every asset is reduced. */
    include?: (asset: AssetData) => boolean;
  }

  /** A Metro asset plugin. */
  export type AssetPlugin = <T extends AssetData>(asset: T) => T;

  /** Makes an asset plugin with the given options. */
  export function withOptions(options: Options = {}): AssetPlugin {
    const maxScale = options.maxScale ?? Infinity;
    if (!(maxScale > 0)) throw new RangeError('maxScale must be a positive number');
    const include = options.include;
    return (asset) => reduce(asset, maxScale, include);
  }
}

export = oneScale;
