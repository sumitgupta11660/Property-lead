'use strict';

const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '../..');
const sourceDir = path.join(rootDir, 'src', 'frontend', 'public');
const outputDir = path.join(rootDir, 'dist');
fs.rmSync(outputDir, { recursive: true, force: true });
fs.cpSync(sourceDir, outputDir, { recursive: true });
console.log(`Copied static frontend files to ${outputDir}`);
