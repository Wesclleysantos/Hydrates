const path = require('node:path');
const Module = require('node:module');

const mobileRoot = path.resolve(__dirname, '..');
const mobileNodeModules = path.join(mobileRoot, 'node_modules');
const existingNodePath = process.env.NODE_PATH;

process.env.NODE_PATH = [mobileNodeModules, existingNodePath]
  .filter(Boolean)
  .join(path.delimiter);
Module._initPaths();

const expoCliPath = require.resolve('expo/bin/cli', { paths: [mobileRoot] });
process.argv = [process.execPath, expoCliPath, ...process.argv.slice(2)];
require(expoCliPath);
