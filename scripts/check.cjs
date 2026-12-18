const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'docs/knowledge-base.md'), 'utf8');
const output = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
assert.ok(output.startsWith('<!doctype html>'));
const chapters = [...source.matchAll(/<a id="(\d+)"><\/a>/g)].map(m=>m[1]);
assert.ok(chapters.length > 0);
for (const id of chapters) {
  assert.ok(output.includes('id="view-'+id+'"'), 'Missing chapter '+id);
  assert.ok(output.includes('data-nav="'+id+'"'), 'Missing navigation '+id);
}
assert.equal((output.match(/class="view chapter-view"/g)||[]).length, chapters.length);
assert.ok(output.includes('Professional-F') && output.includes('BrainCo Revo 2 Tactile'));
for (const script of output.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  new vm.Script(script[1], {filename:'index.html'});
}
assert.ok(output.includes('id="catalogSearch"'));
console.log('Validated '+chapters.length+' chapters, navigation and JavaScript syntax.');
