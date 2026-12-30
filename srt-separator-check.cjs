#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

function normalize(text) {
  // Split with capturing group to preserve the original line endings exactly.
  const parts = text.split(/(\r\n|\r|\n)/);
  let changed = 0;
  for (let i = 0; i < parts.length; i += 2) {
    if (/^[ \t]+$/.test(parts[i])) {
      parts[i] = '';
      changed++;
    }
  }
  return { text: parts.join(''), changed };
}

function main(args) {
  const check = args[0] === '--check';
  const paths = check ? args.slice(1) : args;
  if (paths.length !== 1 || paths[0].startsWith('--')) {
    console.error('Usage: node srt-separator-check.cjs [--check] FILE.srt');
    return 2;
  }
  try {
    const input = fs.readFileSync(paths[0]);
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(input);
    const result = normalize(text);
    if (check) {
      console.log(JSON.stringify({ whitespaceOnlyLines: result.changed }));
      return result.changed ? 1 : 0;
    }
    process.stdout.write(result.text, 'utf8');
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

module.exports = { normalize };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
