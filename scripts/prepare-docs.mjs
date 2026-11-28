import pathUtil from 'node:path';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { build } from '@turbowarp/docs/builder/builder.js';

const mode = 'production';
const files = build(mode);
console.log(`Built docs (mode: ${mode})`);

const outputDirectory = pathUtil.join(import.meta.dirname, '../dist-docs/');
fs.rmSync(outputDirectory, {
  recursive: true,
  force: true,
});

const brotliCompress = promisify(zlib.brotliCompress);

const exportFile = async (relativePath, contents) => {
  const compressed = await brotliCompress(contents);

  const outputPath = pathUtil.join(outputDirectory, `${relativePath}.br`);
  await fsPromises.mkdir(pathUtil.dirname(outputPath), {
    recursive: true
  });
  await fsPromises.writeFile(outputPath, compressed);
};

Promise.all(Object.entries(files).map(([relativePath, contents]) => exportFile(relativePath, contents)))
  .then(() => {
    console.log(`Exported ${Object.keys(files).length} files to ${outputDirectory}`);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
