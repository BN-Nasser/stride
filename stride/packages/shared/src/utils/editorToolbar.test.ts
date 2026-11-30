// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './editorToolbar';
test('sizes clamp and step', () => {
  assert.equal(T.clampFontSize(3), 8); assert.equal(T.clampFontSize(99), 50); assert.equal(T.clampFontSize('abc'), 16); assert.equal(T.clampFontSize(15.6), 16);
  assert.equal(T.stepFontSize(16, 1), 18); assert.equal(T.stepFontSize(16, -1), 14); assert.equal(T.stepFontSize(50, 1), 50); assert.equal(T.stepFontSize(8, -1), 8);
  assert.ok(T.FONT_SIZES.every((s) => s >= 8 && s <= 50));
});
test('rows, rtl mirror, hide, no duplicates', () => {
  assert.equal(new Set(T.TOOLBAR_FLAT).size, T.TOOLBAR_FLAT.length);
  const ltr = T.toolbarRows(false), rtl = T.toolbarRows(true);
  assert.deepEqual(rtl[0], [...ltr[0]].reverse());
  assert.ok(!T.toolbarRows(false, { hide: ['image'] }).flat().includes('image'));
  for (const t of ['undo', 'redo', 'font', 'size', 'todo', 'indent', 'outdent', 'clean', 'heading']) assert.ok(T.TOOLBAR_FLAT.includes(t));
});
test('formats and active state', () => {
  assert.deepEqual(T.formatFor('size', 99), { format: 'size', value: '50px' });
  assert.deepEqual(T.formatFor('heading', 3), { format: 'header', value: 3 });
  assert.deepEqual(T.formatFor('heading', 4), { format: 'header', value: false });
  assert.deepEqual(T.formatFor('align', 'left'), { format: 'align', value: false });
  assert.equal(T.formatFor('undo'), null);
  assert.equal(T.isToolActive('todo', { list: 'checked' }), true);
  assert.equal(T.listToggleValue('bullet', { list: 'bullet' }), false);
  assert.equal(T.listToggleValue('todo', {}), 'check');
  assert.equal(T.nextIndent(8, 1), 8); assert.equal(T.nextIndent(0, -1), 0); assert.equal(T.nextIndent(undefined, 1), 1);
  assert.equal(T.fontCss('nope'), T.FONT_FAMILIES[0].css);
  assert.ok(T.QUILL_SIZE_WHITELIST.includes('16px'));
});
