# Changelog

## 1.0.0 (unreleased)

The API is now stable: from here on, breaking changes only come with a new major version.

- `AssetData` names the fields Metro always sets (`name`, `type`, `hash`, `httpServerLocation`, `fileSystemLocation`, `width`, `height`), so `include` callbacks can read them without casts.
- Every exported type has documentation.
- Tested through Metro 0.84's real asset pipeline on images at @1x to @4x.
- `package.json` links to the repository and issue tracker.

### Breaking changes from 0.1

- Needs Node 20 or later (Node 18 is past its end of life). Tested on Node 20, 22 and 24.
- Types only: `AssetData` now requires Metro's fields. TypeScript code that calls the plugin with hand-made records must add them (or cast). Runtime behaviour is unchanged, and Metro configs need no change.

## 0.1.0 (2026-12-20)

First release.

- The module is a Metro asset plugin: an image with several scales keeps only its largest, with `files` and `fileHashes` cut to match.
- `withOptions({ maxScale, include })` makes a plugin that keeps the largest scale up to `maxScale`, or leaves assets alone that `include` rejects.
- TypeScript types for the plugin, its options and the asset fields it uses.
