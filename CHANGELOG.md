# Changelog

## 0.1.0 (2026-12-20)

First release.

- The module is a Metro asset plugin: an image with several scales keeps only its largest, with `files` and `fileHashes` cut to match.
- `withOptions({ maxScale, include })` makes a plugin that keeps the largest scale up to `maxScale`, or leaves assets alone that `include` rejects.
- TypeScript types for the plugin, its options and the asset fields it uses.
