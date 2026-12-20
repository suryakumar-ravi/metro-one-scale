# metro-one-scale

[![npm](https://img.shields.io/npm/v/metro-one-scale.svg)](https://www.npmjs.com/package/metro-one-scale) [![CI](https://github.com/suryakumar-ravi/metro-one-scale/actions/workflows/ci.yml/badge.svg)](https://github.com/suryakumar-ravi/metro-one-scale/actions/workflows/ci.yml)

On npm: **[metro-one-scale](https://www.npmjs.com/package/metro-one-scale)**

A [Metro](https://metrobundler.dev) asset plugin that bundles **one density of each image**.

An image that comes in several densities (`icon.png`, `icon@2x.png`, `icon@3x.png`, `icon@4x.png`) is normally bundled at every density. With this plugin only the sharpest one is bundled, so each image ships as one file instead of up to four. React Native draws it scaled down on screens with fewer pixels.

Fewer files means smaller app bundles and fewer assets in each over-the-air update. Images that come in one size are left alone.

## Use this when

- An over-the-air update or export has **too many asset files**, or is near a file-count limit, and many of them are the same icon at `@1x`, `@2x`, `@3x` and `@4x`.
- You want a **smaller bundle or app download** and can live with every phone getting the sharpest copy of each icon.
- Libraries you depend on ship icons at four densities and you can't change their files.

## When not to use it

- Large photos or backgrounds in several densities: low-density phones would download the big one. Use `maxScale`, or leave those images out with `include`.
- Pixel art hand-tuned for each density.
- Images outside Metro (native resources, images loaded from the network): the plugin never sees them.

## Install

```sh
npm install --save-dev metro-one-scale
```

## Use

Add it to `transformer.assetPlugins` in `metro.config.js`. Put it **after** the plugins already there, so it sees their output. If an earlier plugin added `fileHashes`, they are cut down to match; if hashes are added later, they are made from the one file left.

```js
// metro.config.js (Expo)
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.transformer.assetPlugins = [
  ...(config.transformer.assetPlugins ?? []),
  require.resolve('metro-one-scale'),
];

module.exports = config;
```

Plain React Native projects do the same with the config from `@react-native/metro-config`.

Restart Metro with a clear cache (`npx expo start --clear` or `npx react-native start --reset-cache`) after adding it.

## Options

Metro loads an asset plugin from a file path, so options go in a small file of your own:

```js
// scripts/one-scale.js
module.exports = require('metro-one-scale').withOptions({
  maxScale: 3,
  include: (asset) => !asset.httpServerLocation.includes('/splash'),
});
```

```js
// metro.config.js
config.transformer.assetPlugins = [
  ...(config.transformer.assetPlugins ?? []),
  require.resolve('./scripts/one-scale.js'),
];
```

| Option | Default | What it does |
|---|---|---|
| `maxScale` | none | Keep the largest scale that is not above this. If every scale is above it, the smallest is kept. Use `3` to skip big `@4x` files. |
| `include` | every asset | `(asset) => boolean`. Return `false` to keep all of an asset's scales. |

The asset object has Metro's fields: `name`, `type`, `hash`, `httpServerLocation`, `fileSystemLocation`, `width`, `height`, `scales` and `files` (plus `fileHashes` when a hashing plugin ran first).

Types come with the package, so an editor can check the options file:

```js
// scripts/one-scale.js
/** @type {import('metro-one-scale').Options} */
const options = {
  maxScale: 3,
  include: (asset) => asset.type !== 'gif',
};

module.exports = require('metro-one-scale').withOptions(options);
```

## What it changes

For an asset with two or more scales, the plugin returns a copy with `scales`, `files` and (when present) `fileHashes` cut down to the one chosen scale. Every other field is kept, and the asset it was given is not changed. TypeScript types are included.

## Compatibility

Tested with Metro 0.84 (React Native 0.86, Expo SDK 57) through Metro's own asset pipeline. The plugin only uses the asset record that Metro has passed to asset plugins for many versions, and has no dependencies. Node 20 or later.

## Limits

- **Screens with fewer pixels download more than they need.** Every device gets the sharpest file, and the image is scaled down when it is drawn. For small icons this costs little; for large photos, use `maxScale` or `include`.
- **Scaling down can soften fine detail.** An image drawn for one density and scaled to another is usually fine, but hand-tuned 1x pixel art may lose crispness. Leave such images out with `include`.
- It only works on images Metro bundles with density suffixes (`@2x`, `@3x`, ...). Images loaded from the network, and native resources outside Metro, are not touched.

## License

MIT
