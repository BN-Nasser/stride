// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTagName, isValidTagName, tagAncestors, isDescendant, extractTags, normalizeTagDef, sortTags } from './tags';

test('names and nesting', () => {
  assert.equal(normalizeTagName('#Home Stuff'), 'home-stuff');
  assert.ok(isValidTagName('home/kids'));
  assert.ok(!isValidTagName('a//b')); assert.ok(!isValidTagName('a/'));
  assert.deepEqual(tagAncestors('a/b/c'), ['a', 'a/b']);
  assert.ok(isDescendant('a/b', 'a')); assert.ok(!isDescendant('ab', 'a'));
});
test('extract tags with ancestor chain', () => {
  const r = extractTags('buy milk #home/kids');
  assert.equal(r.text, 'buy milk');
  assert.deepEqual(r.tags, ['home', 'home/kids']);
});
test('defs normalize and sort pinned first', () => {
  assert.equal(normalizeTagDef({ name: 'Home', color: 'blue', pinned: true })!.name, 'home');
  assert.equal(normalizeTagDef({ name: '' }), null);
  const sorted = sortTags([{ id: 'b', name: 'b', color: null, pinned: false }, { id: 'a', name: 'a', color: null, pinned: true }]);
  assert.equal(sorted[0].id, 'a');
});
