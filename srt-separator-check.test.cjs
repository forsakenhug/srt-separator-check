'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {normalize} = require('./srt-separator-check.cjs');

const cueA = ['1','00:00:00,000 --> 00:00:01,000','♪'];
const cueB = ['2','00:00:01,000 --> 00:00:02,000','示例','  indented lyric  '];

for (const [name, nl] of [['LF','\n'],['CRLF','\r\n'],['CR','\r']]) {
  for (const [kind, blank] of [['spaces','  '],['tabs','\t'],['mixed',' \t ']]) {
    test(name + ' ' + kind + ' runs', () => {
      const source = [...cueA,blank,blank,blank,...cueB].join(nl);
      const result = normalize(source);
      assert.equal(result.changed, 3);
      assert.equal(result.text, [...cueA,'','','',...cueB].join(nl));
      assert.deepEqual(normalize(result.text), {text:result.text,changed:0});
    });
  }
}
test('keeps existing empty lines and cue text intact', () => {
  const source = [...cueA,'',...cueB].join('\r\n') + '\r\n';
  assert.deepEqual(normalize(source),{text:source,changed:0});
});
test('preserves mixed newline style and BOM', () => {
  assert.deepEqual(normalize('\ufeff1\r\n  \n\t\rhello'),{text:'\ufeff1\r\n\n\rhello',changed:2});
});
test('only ASCII space and tab are blank', () => {
  const text='\u00a0\n\u3000\n  visible\n\tvisible\t';
  assert.deepEqual(normalize(text),{text,changed:0});
});
test('empty input stays empty', () => assert.deepEqual(normalize(''),{text:'',changed:0}));
test('malformed timecode is not repaired', () => {
  assert.equal(normalize('1\nbad\nabc\n \n2\nwrong\ndef').text,'1\nbad\nabc\n\n2\nwrong\ndef');
});
test('CLI check, output and invalid encoding; source unchanged', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'srt-sep-'));
  const file=path.join(dir,'demo.srt');
  const cli=path.join(__dirname,'srt-separator-check.cjs');
  const source=Buffer.from('\ufeff1\nabc\n \n\t\n2\ndef','utf8');
  try {
    fs.writeFileSync(file,source);
    const run=(...args)=>spawnSync(process.execPath,[cli,...args]);
    const check=run('--check',file);
    assert.equal(check.status,1);
    assert.equal(JSON.parse(check.stdout).whitespaceOnlyLines,2);
    const fixed=run(file);
    assert.equal(fixed.status,0);
    assert.equal(fixed.stdout.toString('utf8'),'\ufeff1\nabc\n\n\n2\ndef');
    assert.deepEqual(fs.readFileSync(file),source);
    fs.writeFileSync(file,fixed.stdout);
    assert.equal(run('--check',file).status,0);
    fs.writeFileSync(file,Buffer.from([0xff]));
    assert.equal(run(file).status,2);
    assert.equal(run(file+'.missing').status,2);
    assert.equal(run().status,2);
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
});
