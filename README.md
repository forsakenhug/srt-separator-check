# SRT Separator Check

A dependency-free Node.js preflight for UTF-8 SubRip files. Some importers mistake runs of space/tab-only separator lines for extra cues, causing valid subtitles to fail or shifting reported block numbers. The tool finds and removes the invisible ASCII whitespace from those lines without rewriting timestamps, numbering, nonblank cue text, the BOM, or line endings.

## Use

Requires Node.js 18+.

```sh
node srt-separator-check.cjs --check input.srt
node srt-separator-check.cjs input.srt > normalized.srt
node --test srt-separator-check.test.cjs
```

Use a different output path, never redirect to the input file. The check prints a JSON count of whitespace-only lines and exits 0 if none exist, 1 if any were found, or 2 on invalid arguments, invalid UTF-8, or read failure. Normalization sends UTF-8 bytes to stdout. The input is never modified by the tool.

### What this does not do

This is not an SRT validator, renderer, timestamp repairer, or general encoding converter. It only treats ASCII spaces and tabs on otherwise empty lines as separators; nonblank text and Unicode whitespace are not touched. UTF-16 and legacy encodings must be converted separately before use.

### Regression case

In [JianpuFlow #18](https://github.com/RightLoop/JianpuFlow/issues/18), repeated whitespace-only separators cause a valid second cue to fail parsing. An original synthetic fixture used a music-symbol-only first cue and a valid second cue with two text lines. On Windows / Node 24.20.0, the actual upstream parser at [ceec332c](https://github.com/RightLoop/JianpuFlow/blob/ceec332c48c51b935de71faeb5f5774fdefec275dbbaf5ec09f41002ee9292f6/web/subtitles.js) reported block 2 for each of six combinations (LF/CRLF × spaces/tabs/mixed). After normalization all six produced the same 1–2 second cue as the ordinary blank-line positive control; a malformed appended third cue still reported block 3. This is a preprocessing workaround, not an upstream patch.

The included 15 tests check newline styles, whitespace types, nonblank/multiline text, BOM, mixed line endings, idempotence, invalid input and source preservation. No external recordings, lyrics or files are required.

MIT.
