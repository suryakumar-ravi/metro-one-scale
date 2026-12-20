/// <reference types="node" />
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { getAssetData } from 'metro/private/Assets';
import ts from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Runs the plugin the way Metro does: Metro reads each image's densities from
// disk, then loads every asset plugin by path with require() and passes the
// asset record through them in order.

const here = __dirname;
const images = resolve(here, '../test/fixtures/images');
const addHashes = resolve(here, '../test/fixtures/add-hashes.cjs');

let dir: string;
let plugin: string;
let capped: string;

beforeAll(() => {
  // Metro needs a CommonJS file to require(), so compile the source to one.
  dir = mkdtempSync(join(tmpdir(), 'metro-one-scale-'));
  const source = readFileSync(resolve(here, 'index.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  plugin = join(dir, 'one-scale.js');
  writeFileSync(plugin, outputText);
  capped = join(dir, 'capped.js');
  writeFileSync(capped, `module.exports = require(${JSON.stringify(plugin)}).withOptions({ maxScale: 3 });\n`);
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function md5(file: string): string {
  return createHash('md5').update(readFileSync(file)).digest('hex');
}

function load(name: string, plugins: string[]) {
  return getAssetData(join(images, name), `images/${name}`, plugins, null, '/assets');
}

describe('through Metro', () => {
  it('finds four densities without the plugin', async () => {
    const asset = await load('dot.png', []);
    expect(asset.scales).toEqual([1, 2, 3, 4]);
    expect(asset.files).toHaveLength(4);
  });

  it('bundles only the @4x file of an image at @1x to @4x', async () => {
    const before = await load('dot.png', []);
    const asset = await load('dot.png', [plugin]);
    expect(asset.scales).toEqual([4]);
    expect(asset.files).toEqual([join(images, 'dot@4x.png')]);
    // Size in points, the hash and the URL path are Metro's own and unchanged.
    expect(asset.width).toBe(8);
    expect(asset.height).toBe(8);
    expect(asset.hash).toBe(before.hash);
    expect(asset.httpServerLocation).toBe('/assets/images');
    expect(asset.name).toBe('dot');
    expect(asset.type).toBe('png');
  });

  it('cuts hashes added by an earlier plugin down to the kept file', async () => {
    const asset = (await load('dot.png', [addHashes, plugin])) as { fileHashes?: string[]; files: string[] };
    expect(asset.files).toEqual([join(images, 'dot@4x.png')]);
    expect(asset.fileHashes).toEqual([md5(join(images, 'dot@4x.png'))]);
  });

  it('keeps @3x with maxScale 3', async () => {
    const asset = await load('dot.png', [capped]);
    expect(asset.scales).toEqual([3]);
    expect(asset.files).toEqual([join(images, 'dot@3x.png')]);
  });

  it('keeps the sharpest of an image that has no @1x file', async () => {
    const asset = await load('pair.png', [plugin]);
    expect(asset.scales).toEqual([3]);
    expect(asset.files).toEqual([join(images, 'pair@3x.png')]);
  });

  it('leaves an image in one size as Metro made it', async () => {
    const before = await load('flat.png', []);
    const asset = await load('flat.png', [plugin]);
    expect(asset).toEqual(before);
    expect(asset.scales).toEqual([1]);
  });
});
