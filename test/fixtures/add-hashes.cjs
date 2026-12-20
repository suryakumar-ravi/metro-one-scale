// An asset plugin that runs before metro-one-scale in the tests: it adds one
// hash per file, the way hashing plugins do.
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');

module.exports = function addHashes(asset) {
  return {
    ...asset,
    fileHashes: asset.files.map((file) => createHash('md5').update(readFileSync(file)).digest('hex')),
  };
};
